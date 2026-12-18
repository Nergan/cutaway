"""Локальный выход только на разрешённые хосты.

Пустой список хостов по-прежнему глушится в супервизоре. Если список задан и
включена проверка, процесс проекта ходит наружу только через этот выход:
остальные адреса обрываются здесь, а не политикой внутри приложения.
"""

from __future__ import annotations

import asyncio
import sys
import time
from collections import deque
from urllib.parse import urlsplit

from shared.network import (
    NetworkPolicyError,
    fallback_public_ips,
    public_outbound_ips,
    validate_outbound_url,
)


class AllowlistProxy:
    def __init__(
        self,
        allowed_hosts: tuple[str, ...],
        *,
        allow_private: bool = False,
        requests_per_minute: int = 0,
    ):
        self.allowed_hosts = tuple(host.lower().rstrip(".") for host in allowed_hosts)
        self.allow_private = allow_private
        self.requests_per_minute = requests_per_minute
        self.url = ""
        self._server: asyncio.AbstractServer | None = None
        self._times: deque[float] = deque()
        self._ips: dict[tuple[str, int], list[str]] = {}
        self._cursor: dict[str, int] = {}
        self._good: dict[str, str] = {}

    async def start(self) -> None:
        self._server = await asyncio.start_server(self._handle, "127.0.0.1", 0)
        sockets = getattr(self._server, "sockets", None) or []
        port = sockets[0].getsockname()[1]
        self.url = f"http://127.0.0.1:{port}"

    async def close(self) -> None:
        server = self._server
        self._server = None
        if server is None:
            return
        server.close()
        await server.wait_closed()

    def _admit(self, host: str, port: int) -> str:
        if self.requests_per_minute > 0:
            now = time.monotonic()
            while self._times and self._times[0] < now - 60:
                self._times.popleft()
            if len(self._times) >= self.requests_per_minute:
                raise NetworkPolicyError("Outbound request budget exceeded.")
            self._times.append(now)
        scheme = "https" if port == 443 else "http"
        validate_outbound_url(
            f"{scheme}://{host}:{port}/",
            allowed_hosts=self.allowed_hosts,
            allow_private=self.allow_private,
        )
        if self.allow_private:
            return host
        return host

    async def _open(self, host: str, port: int):
        if self.allow_private:
            return await asyncio.open_connection(host, port)
        key = (host.lower().rstrip("."), port)
        ips = self._ips.get(key)
        if not ips:
            try:
                ips = await asyncio.wait_for(
                    asyncio.to_thread(public_outbound_ips, host, port),
                    timeout=3,
                )
            except (OSError, TimeoutError, NetworkPolicyError) as exc:
                sys.stderr.write(f"egress resolve {host} {type(exc).__name__}\n")
                sys.stderr.flush()
                ips = await asyncio.to_thread(fallback_public_ips, host)
            self._ips[key] = ips
        # This platform cannot complete a v6 handshake to the queue host.
        # A failed v6 dial also corrupts the next TLS attempt, so it is skipped.
        ips = [ip for ip in ips if ":" not in ip]
        if not ips:
            raise OSError("no ipv4")
        self._ips[key] = ips
        destination = self._good.get(key[0])
        if destination not in ips:
            destination = ips[self._cursor.get(key[0], 0) % len(ips)]
        # One address gets the whole wait. The address that connects is kept
        # for the next dial; a failure moves to the other v4 address.
        try:
            pair = await asyncio.wait_for(asyncio.open_connection(destination, port), timeout=12)
        except (OSError, TimeoutError) as exc:
            index = ips.index(destination)
            nxt = ips[(index + 1) % len(ips)]
            self._good[key[0]] = nxt
            self._cursor[key[0]] = (index + 1) % len(ips)
            sys.stderr.write(f"egress {destination}:{port} {type(exc).__name__}\n")
            sys.stderr.flush()
            raise exc if isinstance(exc, OSError) else OSError("unreachable")
        self._good[key[0]] = destination
        sys.stderr.write(f"egress connected {destination}:{port}\n")
        sys.stderr.flush()
        return pair

    async def _handle(self, reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        try:
            header = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=10)
        except (asyncio.TimeoutError, asyncio.IncompleteReadError, asyncio.LimitOverrunError):
            writer.close()
            return
        line = header.split(b"\r\n", 1)[0].decode("latin-1", errors="replace")
        parts = line.split(" ")
        if len(parts) < 2:
            await self._reject(writer, 400)
            return
        method, target = parts[0].upper(), parts[1]
        try:
            if method == "CONNECT":
                host, port = _split_host_port(target, 443)
                self._admit(host, port)
                # Announce the tunnel only after the socket exists. A refusal
                # written after "200 Connection Established" is read as TLS.
                remote_reader, remote_writer = await self._open(host, port)
                writer.write(b"HTTP/1.1 200 Connection Established\r\n\r\n")
                await writer.drain()
            else:
                parsed = urlsplit(target)
                host = parsed.hostname or ""
                port = parsed.port or (443 if parsed.scheme == "https" else 80)
                self._admit(host, port)
                path = parsed.path or "/"
                if parsed.query:
                    path = f"{path}?{parsed.query}"
                rewritten = f"{method} {path} HTTP/1.1\r\n".encode("ascii")
                remote_reader, remote_writer = await self._open(host, port)
                remote_writer.write(rewritten + _forward_headers(header))
                await remote_writer.drain()
        except (NetworkPolicyError, OSError, ValueError):
            await self._reject(writer, 403)
            return
        await _relay(reader, writer, remote_reader, remote_writer)

    @staticmethod
    async def _reject(writer: asyncio.StreamWriter, status: int) -> None:
        writer.write(f"HTTP/1.1 {status} Denied\r\nContent-Length: 0\r\nConnection: close\r\n\r\n".encode())
        await writer.drain()
        writer.close()


def _split_host_port(target: str, default_port: int) -> tuple[str, int]:
    if target.startswith("["):
        host, _, port_text = target[1:].partition("]")
        port = int(port_text[1:]) if port_text.startswith(":") else default_port
        return host, port
    host, separator, port_text = target.rpartition(":")
    if not separator:
        return target, default_port
    return host, int(port_text)


def _forward_headers(header: bytes) -> bytes:
    lines = header.split(b"\r\n")[1:]
    kept = [
        line
        for line in lines
        if line and not line.lower().startswith((b"proxy-connection:", b"proxy-authorization:"))
    ]
    return b"\r\n".join(kept) + b"\r\n\r\n"


async def _copy(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
    try:
        while True:
            chunk = await reader.read(65536)
            if not chunk:
                return
            writer.write(chunk)
            await writer.drain()
    except (ConnectionError, OSError, asyncio.CancelledError):
        return


async def _relay(
    client_reader: asyncio.StreamReader,
    client_writer: asyncio.StreamWriter,
    remote_reader: asyncio.StreamReader,
    remote_writer: asyncio.StreamWriter,
) -> None:
    """Copy both ways until one side finishes, then close both sockets.

    Closing the writers from inside a copy deadlocks: one task is still
    reading that socket, so the close never finishes and the tunnel stays up.
    The next connection from this platform then times out.
    """
    client_task = asyncio.create_task(_copy(client_reader, remote_writer))
    remote_task = asyncio.create_task(_copy(remote_reader, client_writer))
    try:
        _done, pending = await asyncio.wait(
            {client_task, remote_task},
            return_when=asyncio.FIRST_COMPLETED,
        )
        for task in pending:
            task.cancel()
        await asyncio.gather(client_task, remote_task, return_exceptions=True)
    finally:
        for side in (client_writer, remote_writer):
            side.close()
