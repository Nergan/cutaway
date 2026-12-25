from pathlib import Path

from fastapi.testclient import TestClient

from orchestrator.app import app

ROOT = Path(__file__).resolve().parents[1]


def test_luar_landing_is_served_with_the_six_languages_and_the_release_fallback():
    page = (ROOT / "luar" / "page.html").read_text(encoding="utf-8")
    script = (ROOT / "luar" / "scripts" / "app.js").read_text(encoding="utf-8")
    style = (ROOT / "luar" / "static" / "style.css").read_text(encoding="utf-8")
    assert 'lang="en"' in page
    assert "https://github.com/Nergan/luar/releases/latest" in page
    assert "favicon-round.png" in page
    assert "Messages only the other phone can read" in page
    assert 'const LANGS = ["en", "ru", "pt", "zh", "ja", "ko"]' in script
    assert "releases/latest" in script
    assert "Messages only the other phone can read" in script
    assert "Questions before you install" in page
    assert "faq_q1" in script
    assert "#1e1e1e" in style
    assert "#defbac" in style
    assert "scrollbar-color" in style
    assert ".lime ::selection" in style

    client = TestClient(app)
    home = client.get("/luar/", follow_redirects=False)
    assert home.status_code == 200
    assert "luar" in home.text
    assert "/luar/scripts/app.js" in home.text
    css = client.get("/luar/static/style.css")
    assert css.status_code == 200
    js = client.get("/luar/scripts/app.js")
    assert js.status_code == 200
