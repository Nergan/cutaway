"""Publish the MiteDJ worker on this site at /mitedj.

One request in, one request out. The worker keeps the queue and the MongoDB
rooms. This process only forwards the public prefix so links stay under /mitedj.
"""

from __future__ import annotations

import asyncio
import sys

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
_served = False
_gate: asyncio.Lock | None = None
_gate_loop: asyncio.AbstractEventLoop | None = None


def _note(exc: BaseException) -> None:
    sys.stderr.write(f"mitedj upstream {type(exc).__name__}: {exc}\n")
    sys.stderr.flush()


def _lock() -> asyncio.Lock:
    global _gate, _gate_loop
    loop = asyncio.get_running_loop()
    if _gate is None or _gate_loop is not loop:
        _gate = asyncio.Lock()
        _gate_loop = loop
    return _gate


def client() -> httpx.AsyncClient:
    global _client
    # A second socket to this host times out on the site. The host keeps the
    # first one open when we ask it to, so every request reuses that socket.
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(
            timeout=httpx.Timeout(25.0, connect=14.0),
            follow_redirects=False,
            # The pool drops an idle socket after five seconds by default.
            # The next dial then hangs on the site, so this socket stays put.
            limits=httpx.Limits(
                max_keepalive_connections=1,
                max_connections=1,
                keepalive_expiry=None,
            ),
        )
    return _client


async def _keep_open() -> None:
    # One health check on the socket we already have. A second socket to this
    # host times out, so the check never opens its own connection.
    try:
        while True:
            await asyncio.sleep(20)
            http = _client
            if http is None or getattr(http, "is_closed", True) or not _served:
                return
            try:
                async with _lock():
                    if _client is not http or not _served:
                        return
                    response = await http.get(
                        UPSTREAM + "/healthz",
                        headers={"connection": "keep-alive"},
                    )
                    response.content
            except httpx.HTTPError as exc:
                # Leave the process in place. A replacement in this same
                # container does not get a new socket.
                _note(exc)
                await _release(http)
                return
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
    # The browser asks for brotli. This process reads the body itself and does
    # not decode brotli, so it asks the queue for plain bytes.
    headers["accept-encoding"] = "identity"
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


async def _release(http) -> None:
    global _client, _served
    _served = False
    close = getattr(http, "aclose", None)
    if close is not None:
        await close()
    if _client is http:
        _client = None


async def fetch_upstream(scope, body: bytes) -> httpx.Response:
    global _client, _served
    last: httpx.HTTPError | None = None
    # The first connect from a fresh process often dies. One more dial still
    # counts as the single socket this host allows. After a request has
    # succeeded, another dial in the same call often hangs, so that call
    # tries once. The process stays up either way.
    attempts = 1 if _served else 2
    async with _lock():
        for _ in range(attempts):
            http = client()
            try:
                upstream = await http.request(
                    scope.get("method", "GET"),
                    target_url(scope.get("path") or "/", scope.get("query_string") or b""),
                    headers=forward_headers(scope, scope.get("headers") or []),
                    content=body,
                )
                upstream.content
                opened = not _served
                _served = True
                if opened and isinstance(http, httpx.AsyncClient):
                    _ensure_ping()
                return upstream
            except httpx.HTTPError as exc:
                last = exc
                _note(exc)
                await _release(http)
    assert last is not None
    raise last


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
