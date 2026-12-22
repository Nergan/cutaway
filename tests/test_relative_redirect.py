from fastapi import FastAPI
from fastapi.responses import RedirectResponse
from fastapi.testclient import TestClient

from orchestrator.app import CredentialedCorsMiddleware, RelativeRedirectMiddleware


def test_slash_redirect_stays_on_the_mirror_host():
    app = FastAPI()
    app.add_middleware(RelativeRedirectMiddleware)

    @app.get("/mitedj")
    def home():
        return RedirectResponse("https://nargan-projects.hf.space/mitedj/", status_code=307)

    with TestClient(app) as client:
        response = client.get("/mitedj", follow_redirects=False, headers={"host": "nargan.vercel.app"})
        assert response.status_code == 307
        assert response.headers["location"] == "/mitedj/"


def test_credentialed_preflight_allows_mirror_cookies():
    app = FastAPI()
    app.add_middleware(CredentialedCorsMiddleware)

    @app.options("/mitedj/api/enter")
    def preflight():
        from fastapi.responses import Response
        return Response(status_code=200, headers={"Access-Control-Allow-Origin": "https://nargan.tngl.sh"})

    with TestClient(app) as client:
        response = client.options("/mitedj/api/enter", headers={"origin": "https://nargan.tngl.sh"})
        assert response.headers["access-control-allow-credentials"] == "true"
