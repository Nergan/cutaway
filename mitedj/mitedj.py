"""Publish the MiteDJ worker on this site at /mitedj.

One request in, one request out. The worker keeps the queue and the MongoDB
rooms. This process only forwards the public prefix so links stay under /mitedj.
"""

from __future__ import annotations

import asyncio
import os

import httpx

UPSTREAM = "https://mitedj.makarka7923.workers.dev"
PREFIX = "/mitedj"
BODY_LIMIT = 16_384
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
_ping: asyncio.Task | None = None


def client() -> httpx.AsyncClient:
    global _client
    # A second socket to this host times out on the site. The host keeps the
    # first one open when we ask it to, so every request reuses that socket.
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(
            timeout=httpx.Timeout(20.0, connect=10.0),
            follow_redirects=False,
            limits=httpx.Limits(max_keepalive_connections=1, max_connections=1),
        )
    return _client


async def _keep_open() -> None:
    try:
        while True:
            await asyncio.sleep(20)
            http = _client
            if http is None or http.is_closed:
                return
            try:
                response = await http.get(UPSTREAM + "/healthz", headers={"connection": "keep-alive"})
                response.content
            except httpx.HTTPError:
                # A fresh process can open the one socket again. This one cannot.
                os._exit(1)
    except asyncio.CancelledError:
        return


def _ensure_ping() -> None:
    global _ping
    if _ping is not None and not _ping.done():
        return
    _ping = asyncio.get_running_loop().create_task(_keep_open())


def target_url(path: str, query: bytes) -> str:
    # The site mount leaves the public prefix in scope["path"].
    if path == PREFIX or path.startswith(PREFIX + "/"):
        path = path[len(PREFIX):] or "/"
    if not path.startswith("/"):
        path = "/" + path
    if len(path) > 1 and path.endswith("/"):
        path = path[:-1]
    url = UPSTREAM + path
    if query:
        url += "?" + query.decode("ascii", "ignore")
    return url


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
    headers["connection"] = "keep-alive"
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


def response_headers(upstream: httpx.Response) -> list[tuple[bytes, bytes]]:
    blocked = HOP | {"x-frame-options"}
    headers: list[tuple[bytes, bytes]] = []
    for name in upstream.headers.keys():
        if name.lower() in blocked:
            continue
        for value in upstream.headers.get_list(name):
            headers.append((name.encode("latin-1"), value.encode("latin-1")))
    return headers


async def fetch_upstream(scope, body: bytes) -> httpx.Response:
    global _client
    http = client()
    if isinstance(http, httpx.AsyncClient):
        _ensure_ping()
    try:
        upstream = await http.request(
            scope.get("method", "GET"),
            target_url(scope.get("path") or "/", scope.get("query_string") or b""),
            headers=forward_headers(scope, scope.get("headers") or []),
            content=body,
        )
        upstream.content
        return upstream
    except httpx.HTTPError:
        close = getattr(http, "aclose", None)
        if close is not None:
            await close()
        if _client is http:
            _client = None
        if isinstance(http, httpx.AsyncClient):
            os._exit(1)
        raise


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
            "headers": [(b"content-type", b"application/json; charset=utf-8"), (b"content-length", str(len(payload)).encode())],
        })
        await send({"type": "http.response.body", "body": payload})
        return
    try:
        upstream = await fetch_upstream(scope, body)
    except httpx.HTTPError:
        payload = b'{"error":"down"}'
        await send({
            "type": "http.response.start",
            "status": 502,
            "headers": [(b"content-type", b"application/json; charset=utf-8"), (b"content-length", str(len(payload)).encode())],
        })
        await send({"type": "http.response.body", "body": payload})
        return
    payload = upstream.content
    headers = response_headers(upstream)
    headers.append((b"content-length", str(len(payload)).encode()))
    await send({"type": "http.response.start", "status": upstream.status_code, "headers": headers})
    await send({"type": "http.response.body", "body": payload})
