from pathlib import Path

from fastapi.testclient import TestClient

from orchestrator.app import app

ROOT = Path(__file__).resolve().parents[1]


def test_luar_landing_is_served_with_the_six_languages_and_the_release_fallback():
    page = (ROOT / "luar" / "page.html").read_text(encoding="utf-8")
    script = (ROOT / "luar" / "scripts" / "app.js").read_text(encoding="utf-8")
    style = (ROOT / "luar" / "static" / "style.css").read_text(encoding="utf-8")
    assert 'lang="en"' in page
    assert page.count("https://github.com/Nergan/luar/releases/latest") == 2
    assert page.count('href="https://github.com/Nergan/luar"') == 2
    assert page.count('class="btn download"') == 2
    assert "favicon-round.png" in page
    assert "luar — an anonymous messenger" in page
    assert 'const LANGS = ["en", "ru", "pt", "zh", "ja", "ko"]' in script
    assert "releases/latest" in script
    assert "browser_download_url" in script
    assert "luar — an anonymous messenger" in script
    assert "luar — анонимный мессенджер" in script
    assert "luar — um mensageiro anônimo" in script
    assert "luar — 匿名信使" in script
    assert "luar — 匿名のメッセンジャー" in script
    assert "luar — 익명 메신저" in script
    assert "How do I sign up?" in script
    assert "GitHub" in page
    assert "Repository" not in page
    assert page.count('class="ribbon"') == 2
    assert "<canvas></canvas>" not in page
    assert "paintRibbon" not in script
    assert "background: var(--lime)" in style
    assert 'id="lens"' not in page
    assert "#1e1e1e" in style
    assert "#defbac" in style
    assert "scrollbar-color" in style

    client = TestClient(app)
    home = client.get("/luar/", follow_redirects=False)
    assert home.status_code == 200
    assert "luar" in home.text
    assert "/luar/scripts/app.js" in home.text
    css = client.get("/luar/static/style.css")
    assert css.status_code == 200
    js = client.get("/luar/scripts/app.js")
    assert js.status_code == 200
