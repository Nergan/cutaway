import httpx

from mitedj.mitedj import asgi_app, app_path, client, forward_headers, target_url


def test_the_local_client_does_not_follow_the_proxy_environment(monkeypatch):
    import asyncio

    import mitedj.mitedj as mod

    monkeypatch.setenv("HTTPS_PROXY", "http://127.0.0.1:9")
    monkeypatch.setattr(mod, "_client", None)
    first = client()
    try:
        assert first.trust_env is False
        assert client() is first
    finally:
        asyncio.run(first.aclose())
        monkeypatch.setattr(mod, "_client", None)


def test_room_paths_drop_the_public_prefix():
    assert app_path("/mitedj") == "/"
    assert app_path("/mitedj/") == "/"
    assert app_path("/mitedj/shlapa") == "/shlapa"
    assert app_path("/mitedj/shlapa/state.json") == "/shlapa/state.json"


def test_the_local_server_receives_the_room_path(monkeypatch):
    import mitedj.mitedj as mod

    monkeypatch.setattr(mod, "_base", "http://127.0.0.1:9")
    assert target_url("/mitedj/shlapa", b"") == "http://127.0.0.1:9/shlapa"
    assert target_url("/mitedj/healthz", b"x=1") == "http://127.0.0.1:9/healthz?x=1"


def test_the_server_is_told_the_public_prefix():
    headers = forward_headers(
        {"scheme": "https", "headers": [(b"host", b"nargan-projects.hf.space")]},
        [(b"host", b"nargan-projects.hf.space"), (b"accept-encoding", b"gzip, deflate, br")],
    )
    assert headers["x-mitedj-prefix"] == "/mitedj"
    assert headers["accept-encoding"] == "identity"
    assert headers["x-forwarded-host"] == "nargan-projects.hf.space"
    assert "host" not in headers


def test_a_room_page_is_forwarded_to_the_local_server(monkeypatch):
    import asyncio

    import mitedj.mitedj as mod

    monkeypatch.setattr(mod, "_base", "http://127.0.0.1:9")

    async def ready():
        return mod._base

    seen = {}

    class HeaderMap(dict):
        def get_list(self, name):
            value = self.get(name)
            return [] if value is None else [value]

    class Page:
        status_code = 200
        headers = HeaderMap({"content-type": "text/html; charset=utf-8"})
        content = b"<p>shlapa</p>"

    class Local:
        async def request(self, method, url, headers, content):
            seen["url"] = url
            seen["prefix"] = headers["x-mitedj-prefix"]
            return Page()

    monkeypatch.setattr(mod, "ensure_server", ready)
    monkeypatch.setattr(mod, "client", lambda: Local())

    async def receive():
        return {"type": "http.request", "body": b"", "more_body": False}

    sent = []

    async def send(message):
        sent.append(message)

    asyncio.run(asgi_app({
        "type": "http",
        "method": "GET",
        "path": "/mitedj/shlapa",
        "query_string": b"",
        "scheme": "https",
        "headers": [(b"host", b"nargan-projects.hf.space")],
    }, receive, send))
    assert seen["url"] == "http://127.0.0.1:9/shlapa"
    assert seen["prefix"] == "/mitedj"
    assert sent[0]["status"] == 200
    assert sent[1]["body"] == b"<p>shlapa</p>"
