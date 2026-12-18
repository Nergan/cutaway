import httpx

from mitedj.mitedj import asgi_app, client, forward_headers, target_url


def test_the_queue_client_reuses_one_socket(monkeypatch):
    import asyncio

    import mitedj.mitedj as mod

    monkeypatch.setenv("HTTPS_PROXY", "http://127.0.0.1:9")
    monkeypatch.setattr(mod, "_client", None)
    first = client()
    second = client()
    try:
        assert first is second
        assert first.trust_env is True
        pools = []
        transport = getattr(first, "_transport", None)
        if transport is not None and hasattr(transport, "_pool"):
            pools.append(transport._pool)
        for mounted in (getattr(first, "_mounts", {}) or {}).values():
            if hasattr(mounted, "_pool"):
                pools.append(mounted._pool)
        assert pools
        assert all(pool._keepalive_expiry is None for pool in pools)
    finally:
        asyncio.run(first.aclose())
        monkeypatch.setattr(mod, "_client", None)


def test_the_upstream_url_keeps_the_worker_path():
    assert target_url("/api/rooms", b"") == "https://mitedj.makarka7923.workers.dev/api/rooms"
    assert target_url("healthz", b"x=1") == "https://mitedj.makarka7923.workers.dev/healthz?x=1"
    assert target_url("/mitedj", b"") == "https://mitedj.makarka7923.workers.dev/"
    assert target_url("/mitedj/", b"") == "https://mitedj.makarka7923.workers.dev/"
    assert target_url("/mitedj/healthz", b"") == "https://mitedj.makarka7923.workers.dev/healthz"


def test_the_proxy_tells_the_worker_which_public_prefix_to_use():
    headers = forward_headers(
        {"scheme": "https", "headers": [(b"host", b"nargan-projects.hf.space"), (b"origin", b"https://nargan-projects.hf.space")]},
        [(b"origin", b"https://nargan-projects.hf.space"), (b"host", b"nargan-projects.hf.space"), (b"accept-encoding", b"gzip, deflate, br")],
    )
    assert headers["x-mitedj-prefix"] == "/mitedj"
    assert headers["connection"] == "keep-alive"
    assert headers["accept-encoding"] == "identity"
    assert headers["x-forwarded-host"] == "nargan-projects.hf.space"
    assert headers["x-forwarded-proto"] == "https"
    assert "host" not in headers


def test_the_proxy_forwards_one_request_and_keeps_the_worker_page(monkeypatch):
    import mitedj.mitedj as mod

    monkeypatch.setattr(mod, "_served", False)
    seen = {}

    class FakeHeaders(dict):
        def keys(self):
            return super().keys()

        def get_list(self, name):
            value = self.get(name)
            return [] if value is None else [value]

    class FakeResponse:
        status_code = 200
        headers = FakeHeaders({"content-type": "text/html; charset=utf-8", "x-frame-options": "DENY"})
        content = b"<p>queue</p>"

    class FakeClient:
        async def request(self, method, url, headers, content):
            seen["method"] = method
            seen["url"] = url
            seen["headers"] = headers
            seen["content"] = content
            return FakeResponse()

    monkeypatch.setattr("mitedj.mitedj.client", lambda: FakeClient())

    async def receive():
        return {"type": "http.request", "body": b"{}", "more_body": False}

    sent = []

    async def send(message):
        sent.append(message)

    import asyncio

    asyncio.run(asgi_app({
        "type": "http",
        "method": "POST",
        "path": "/api/rooms",
        "query_string": b"",
        "scheme": "https",
        "headers": [(b"host", b"nargan-projects.hf.space"), (b"content-type", b"application/json")],
    }, receive, send))
    assert seen["url"] == "https://mitedj.makarka7923.workers.dev/api/rooms"
    assert seen["headers"]["x-mitedj-prefix"] == "/mitedj"
    assert seen["content"] == b"{}"
    assert sent[0]["status"] == 200
    flat = {key.decode(): value.decode() for key, value in sent[0]["headers"]}
    assert flat["content-type"].startswith("text/html")
    assert "x-frame-options" not in flat
    assert sent[1]["body"] == b"<p>queue</p>"


def test_a_cold_upstream_failure_is_tried_twice(monkeypatch):
    import mitedj.mitedj as mod

    monkeypatch.setattr(mod, "_served", False)
    calls = {"n": 0}

    class Boom:
        async def request(self, method, url, headers, content):
            calls["n"] += 1
            raise httpx.ConnectTimeout("timed out")

    monkeypatch.setattr("mitedj.mitedj.client", lambda: Boom())

    async def receive():
        return {"type": "http.request", "body": b"", "more_body": False}

    sent = []

    async def send(message):
        sent.append(message)

    import asyncio

    asyncio.run(asgi_app({
        "type": "http",
        "method": "GET",
        "path": "/mitedj/healthz",
        "query_string": b"",
        "scheme": "https",
        "headers": [(b"host", b"nargan-projects.hf.space")],
    }, receive, send))
    assert calls["n"] == 2
    assert sent[0]["status"] == 502
    assert sent[1]["body"] == b'{"error":"down"}'


def test_the_second_cold_attempt_can_serve_the_page(monkeypatch):
    import mitedj.mitedj as mod

    monkeypatch.setattr(mod, "_served", False)
    calls = {"n": 0}

    class HeaderMap(dict):
        def get_list(self, name):
            value = self.get(name)
            return [] if value is None else [value]

    class Page:
        status_code = 200
        headers = HeaderMap({"content-type": "text/plain"})
        content = b"ok"

    class Flaky:
        async def request(self, method, url, headers, content):
            calls["n"] += 1
            if calls["n"] == 1:
                raise httpx.ConnectTimeout("timed out")
            return Page()

    monkeypatch.setattr("mitedj.mitedj.client", lambda: Flaky())

    async def receive():
        return {"type": "http.request", "body": b"", "more_body": False}

    sent = []

    async def send(message):
        sent.append(message)

    import asyncio

    asyncio.run(asgi_app({
        "type": "http",
        "method": "GET",
        "path": "/mitedj/healthz",
        "query_string": b"",
        "scheme": "https",
        "headers": [(b"host", b"nargan-projects.hf.space")],
    }, receive, send))
    assert calls["n"] == 2
    assert mod._served is True
    assert sent[0]["status"] == 200
    assert sent[1]["body"] == b"ok"


def test_a_failure_after_a_served_request_does_not_dial_again(monkeypatch):
    import mitedj.mitedj as mod

    monkeypatch.setattr(mod, "_served", True)
    calls = {"n": 0}

    class Boom:
        async def request(self, method, url, headers, content):
            calls["n"] += 1
            raise httpx.ConnectTimeout("timed out")

    monkeypatch.setattr("mitedj.mitedj.client", lambda: Boom())

    async def receive():
        return {"type": "http.request", "body": b"", "more_body": False}

    sent = []

    async def send(message):
        sent.append(message)

    import asyncio

    scope = {
        "type": "http",
        "method": "GET",
        "path": "/mitedj/healthz",
        "query_string": b"",
        "scheme": "https",
        "headers": [(b"host", b"nargan-projects.hf.space")],
    }
    asyncio.run(asgi_app(scope, receive, send))
    assert calls["n"] == 1
    assert mod._served is False
    assert sent[0]["status"] == 502
    assert sent[1]["body"] == b'{"error":"down"}'

    sent.clear()
    asyncio.run(asgi_app(scope, receive, send))
    assert calls["n"] == 3
    assert sent[0]["status"] == 502
