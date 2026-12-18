"""The project egress forwarder allows listed hosts and refuses the rest."""

from __future__ import annotations

import asyncio

from orchestrator.egress import AllowlistProxy


def test_only_public_addresses_are_offered_for_the_next_tunnel(monkeypatch):
    import ipaddress

    from shared.network import public_outbound_ips

    monkeypatch.setattr(
        "shared.network._resolved_ips",
        lambda host, port: [
            ipaddress.ip_address("172.67.132.43"),
            ipaddress.ip_address("127.0.0.1"),
            ipaddress.ip_address("104.21.12.152"),
        ],
    )
    assert public_outbound_ips("example.com", 443) == ["104.21.12.152", "172.67.132.43"]


def test_the_next_tunnel_uses_the_other_address():
    asyncio.run(_rotate_addresses())


async def _rotate_addresses() -> None:
    order = []

    async def fake_open(destination, port):
        order.append(destination)
        return None, None

    proxy = AllowlistProxy(("example.com",))
    proxy._ips[("example.com", 443)] = ["104.21.12.152", "172.67.132.43"]
    original = asyncio.open_connection
    asyncio.open_connection = fake_open
    try:
        await proxy._open("example.com", 443)
        await proxy._open("example.com", 443)
    finally:
        asyncio.open_connection = original
    assert order == ["104.21.12.152", "172.67.132.43"]


def test_a_failed_dial_moves_to_the_other_address():
    asyncio.run(_failed_then_the_other_address())


async def _failed_then_the_other_address() -> None:
    order = []

    async def fake_open(destination, port):
        order.append(destination)
        if len(order) == 1:
            raise OSError("unreachable")
        return None, None

    proxy = AllowlistProxy(("example.com",))
    proxy._ips[("example.com", 443)] = ["104.21.12.152", "172.67.132.43"]
    original = asyncio.open_connection
    asyncio.open_connection = fake_open
    try:
        try:
            await proxy._open("example.com", 443)
        except OSError:
            pass
        await proxy._open("example.com", 443)
    finally:
        asyncio.open_connection = original
    assert order == ["104.21.12.152", "172.67.132.43"]


def test_a_client_close_releases_the_tunnel_for_the_next_request():
    asyncio.run(_second_request_after_the_client_closes())


async def _second_request_after_the_client_closes() -> None:
    released = asyncio.Event()

    async def origin(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        await reader.readuntil(b"\r\n\r\n")
        writer.write(b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nhello")
        await writer.drain()
        try:
            await reader.read()
        finally:
            released.set()
            writer.close()

    server = await asyncio.start_server(origin, "127.0.0.1", 8080)
    proxy = AllowlistProxy(("127.0.0.1",), allow_private=True)
    await proxy.start()

    async def once() -> bytes:
        reader, writer = await asyncio.open_connection("127.0.0.1", int(proxy.url.rsplit(":", 1)[1]))
        request = b"GET http://127.0.0.1:8080/ HTTP/1.1\r\nHost: 127.0.0.1:8080\r\n\r\n"
        writer.write(request)
        await writer.drain()
        body = await asyncio.wait_for(reader.readexactly(len(b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\n\r\nhello")), timeout=5)
        writer.close()
        await writer.wait_closed()
        return body

    try:
        first = await once()
        await asyncio.wait_for(released.wait(), timeout=2)
        released.clear()
        second = await once()
        await asyncio.wait_for(released.wait(), timeout=2)
        assert b"hello" in first and b"hello" in second
    finally:
        await proxy.close()
        server.close()
        await server.wait_closed()


def test_allowlist_proxy_forwards_a_listed_host_and_rejects_others():
    asyncio.run(_exercise_proxy())


async def _exercise_proxy() -> None:
    async def origin(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
        await reader.readuntil(b"\r\n\r\n")
        writer.write(b"HTTP/1.1 200 OK\r\nContent-Length: 5\r\nConnection: close\r\n\r\nhello")
        await writer.drain()
        writer.close()

    server = await asyncio.start_server(origin, "127.0.0.1", 8080)
    proxy = AllowlistProxy(("127.0.0.1",), allow_private=True)
    await proxy.start()
    try:
        port = int(proxy.url.rsplit(":", 1)[1])
        reader, writer = await asyncio.open_connection("127.0.0.1", port)
        writer.write(
            b"GET http://127.0.0.1:8080/ HTTP/1.1\r\nHost: 127.0.0.1:8080\r\n\r\n"
        )
        await writer.drain()
        allowed = await asyncio.wait_for(reader.read(), timeout=5)
        assert b"hello" in allowed
        writer.close()

        reader, writer = await asyncio.open_connection("127.0.0.1", port)
        writer.write(b"CONNECT example.com:443 HTTP/1.1\r\nHost: example.com:443\r\n\r\n")
        await writer.drain()
        denied = await asyncio.wait_for(reader.read(), timeout=5)
        assert b"403" in denied
        writer.close()
    finally:
        await proxy.close()
        server.close()
        await server.wait_closed()
