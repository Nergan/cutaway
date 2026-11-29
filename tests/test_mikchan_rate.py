from fastapi import FastAPI
from fastapi.testclient import TestClient

from mikchan.main import router as mikchan_router
from mikchan_rate.mikchan_rate import EMBED_URL, FAVICON, router
from orchestrator.home import home_payload


def _client() -> TestClient:
    app = FastAPI()
    app.include_router(router, prefix="/mikchan/rate")
    return TestClient(app)


def test_the_page_embeds_the_dashboard_and_uses_its_icon():
    page = _client().get("/mikchan/rate")
    assert page.status_code == 200
    assert "text/html" in page.headers["content-type"]
    assert f'src="{EMBED_URL}"' in page.text
    assert f'rel="icon" href="{FAVICON}"' in page.text
    assert 'class="open-cover"' in page.text
    assert 'title="Курс макарок"' in page.text
    assert 'data.source !== "mikchan-rate"' in page.text
    assert "<main hidden>" in page.text
    assert "Не удалось показать курс" in page.text
    assert "открыть график" not in page.text
    assert 'href="/mikchan"' in page.text
    assert 'href="https://mikchan.net"' in page.text
    assert "Pixelify Sans" in page.text
    assert "donate-widget.js" in page.text
    assert "#5f6d58" in page.text
    assert "scrollbar-color: #6f7a68 #141916" in page.text


def test_the_rate_page_stays_off_the_home_cards():
    projects = home_payload(0)["projects"]
    assert "mikchan" not in [project["id"] for project in projects]
    assert "mikchan_rate" not in [project["id"] for project in projects]
    assert "/mikchan" not in [project["href"] for project in projects]
    assert "/mikchan-rate" not in [project["href"] for project in projects]


def test_mikchan_menu_links_to_map_and_rate():
    app = FastAPI()
    app.include_router(mikchan_router, prefix="/mikchan")
    page = TestClient(app).get("/mikchan/")
    assert page.status_code == 200
    assert 'href="/mikchan/map"' in page.text
    assert 'href="/mikchan/rate"' in page.text
    assert "MikChan" in page.text
