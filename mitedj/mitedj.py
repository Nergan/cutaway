"""Serve MiteDJ from the program in this directory.

The site mounts this process at /mitedj. `server.js` keeps the rooms and the
queue. This module starts that program once and hands it each request on
localhost, telling it the public prefix so room links stay under /mitedj.
"""

from __future__ import annotations

import asyncio
import os
import shutil
import socket
import subprocess
import sys
import time
from pathlib import Path

import httpx

PREFIX = "/mitedj"
BODY_LIMIT = 16_384
ROOT = Path(__file__).resolve().parent
HOP = {
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailers",
    "transfer-encoding",
    "upgrade",
    "host",
    "content-length",
    "content-encoding",
}

_client: httpx.AsyncClient | None = None
_process: subprocess.Popen | None = None
_base = ""
_gate: asyncio.Lock | None = None
_gate_loop: asyncio.AbstractEventLoop | None = None


def _note(text: str) -> None:
    sys.stderr.write(text.rstrip() + "\n")
    sys.stderr.flush()


def _lock() -> asyncio.Lock:
    global _gate, _gate_loop
    loop = asyncio.get_running_loop()
    if _gate is None or _gate_loop is not loop:
        _gate = asyncio.Lock()
        _gate_loop = loop
    return _gate


def app_path(path: str) -> str:
    # The site mount leaves the public prefix in scope["path"].
    if path == PREFIX or path.startswith(PREFIX + "/"):
        path = path[len(PREFIX):] or "/"
    if not path.startswith("/"):
        path = "/" + path
    if len(path) > 1 and path.endswith("/"):
        path = path[:-1]
    return path


def target_url(path: str, query: bytes) -> str:
    url = _base + app_path(path)
    if query:
        url += "?" + query.decode("ascii", "ignore")
    return url


def client() -> httpx.AsyncClient:
    global _client
    # Local only. A proxy variable would send this loopback request outside.
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(
            timeout=httpx.Timeout(20.0, connect=2.0),
            follow_redirects=False,
            trust_env=False,
        )
    return _client


def forward_headers(scope: dict, raw: list[tuple[bytes, bytes]]) -> dict[str, str]:
    headers: dict[str, str] = {}
    for key, value in raw:
        name = key.decode("latin-1").lower()
        if name in HOP:
            continue
        headers[name] = value.decode("latin-1")
    host = ""
    for key, value in scope.get("headers", []):
        if key.lower() == b"host":
            host = value.decode("latin-1")
            break
    if host:
        headers["x-forwarded-host"] = host.split(",")[0].strip()
    scheme = scope.get("scheme") or "https"
    headers["x-forwarded-proto"] = scheme.split(",")[0].strip() or "https"
    headers["x-mitedj-prefix"] = PREFIX
    headers["accept-encoding"] = "identity"
    return headers


def _free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def _server_env(port: int) -> dict[str, str]:
    env = dict(os.environ)
    for key in (
        "RENDER",
        "HTTP_PROXY",
        "HTTPS_PROXY",
        "ALL_PROXY",
        "http_proxy",
        "https_proxy",
        "all_proxy",
    ):
        env.pop(key, None)
    env["PORT"] = str(port)
    env["NO_PROXY"] = "*"
    return env


async def _ready(base: str) -> bool:
    deadline = time.monotonic() + 20
    http = client()
    while time.monotonic() < deadline:
        try:
            response = await http.get(base + "/healthz")
            if response.status_code == 200:
                return True
        except httpx.HTTPError:
            pass
        await asyncio.sleep(0.2)
    return False


async def ensure_server() -> str:
    global _process, _base
    if _process is not None and _process.poll() is None and _base:
        return _base
    node = shutil.which("node")
    if not node:
        raise RuntimeError("node is not installed")
    port = _free_port()
    _process = subprocess.Popen(
        [node, "server.js"],
        cwd=ROOT,
        env=_server_env(port),
    )
    base = f"http://127.0.0.1:{port}"
    if not await _ready(base):
        _stop()
        raise RuntimeError("mitedj server did not answer")
    _base = base
    return _base


def _stop() -> None:
    global _process, _base
    process = _process
    _process = None
    _base = ""
    if process is not None and process.poll() is None:
        process.terminate()


def response_headers(upstream: httpx.Response) -> list[tuple[bytes, bytes]]:
    blocked = HOP | {"x-frame-options"}
    headers: list[tuple[bytes, bytes]] = []
    for name in upstream.headers.keys():
        if name.lower() in blocked:
            continue
        for value in upstream.headers.get_list(name):
            headers.append((name.encode("latin-1"), value.encode("latin-1")))
    return headers


async def read_body(receive) -> bytes:
    chunks = []
    size = 0
    while True:
        message = await receive()
        if message["type"] != "http.request":
            continue
        piece = message.get("body", b"")
        size += len(piece)
        if size > BODY_LIMIT:
            raise ValueError("large")
        if piece:
            chunks.append(piece)
        if not message.get("more_body", False):
            return b"".join(chunks)


async def asgi_app(scope, receive, send) -> None:
    if scope["type"] != "http":
        await send({"type": "http.response.start", "status": 404, "headers": []})
        await send({"type": "http.response.body", "body": b""})
        return
    try:
        body = await read_body(receive)
    except ValueError:
        payload = b'{"error":"large"}'
        await send({
            "type": "http.response.start",
            "status": 413,
            "headers": [
                (b"content-type", b"application/json; charset=utf-8"),
                (b"content-length", str(len(payload)).encode()),
            ],
        })
        await send({"type": "http.response.body", "body": payload})
        return
    try:
        async with _lock():
            await ensure_server()
        upstream = await client().request(
            scope.get("method", "GET"),
            target_url(scope.get("path") or "/", scope.get("query_string") or b""),
            headers=forward_headers(scope, scope.get("headers") or []),
            content=body,
        )
    except (httpx.HTTPError, OSError, RuntimeError) as exc:
        _note(f"mitedj server {type(exc).__name__}")
        payload = b'{"error":"down"}'
        await send({
            "type": "http.response.start",
            "status": 502,
            "headers": [
                (b"content-type", b"application/json; charset=utf-8"),
                (b"content-length", str(len(payload)).encode()),
            ],
        })
        await send({"type": "http.response.body", "body": payload})
        return
    payload = upstream.content
    headers = response_headers(upstream)
    headers.append((b"content-length", str(len(payload)).encode()))
    await send({"type": "http.response.start", "status": upstream.status_code, "headers": headers})
    await send({"type": "http.response.body", "body": payload})
