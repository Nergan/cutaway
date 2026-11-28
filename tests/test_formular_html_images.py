"""HTML hops keep package pictures as data URIs for the PDF step."""

from __future__ import annotations

import asyncio
import zipfile
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]


def _tiny_png() -> bytes:
    return bytes.fromhex(
        "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4"
        "890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082"
    )


def _epub_with_picture(folder: Path) -> Path:
    png = _tiny_png()
    target = folder / "picture.epub"
    with zipfile.ZipFile(target, "w") as archive:
        archive.writestr(
            zipfile.ZipInfo("mimetype"),
            "application/epub+zip",
            compress_type=zipfile.ZIP_STORED,
        )
        archive.writestr(
            "META-INF/container.xml",
            (
                '<?xml version="1.0"?>'
                '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">'
                "<rootfiles>"
                '<rootfile full-path="OEBPS/content.opf" '
                'media-type="application/oebps-package+xml"/>'
                "</rootfiles></container>"
            ),
        )
        archive.writestr(
            "OEBPS/content.opf",
            (
                '<?xml version="1.0"?>'
                '<package version="3.0" unique-identifier="uid" '
                'xmlns="http://www.idpf.org/2007/opf">'
                "<metadata xmlns:dc=\"http://purl.org/dc/elements/1.1/\">"
                "<dc:identifier id=\"uid\">urn:formular:picture</dc:identifier>"
                "<dc:title>Picture</dc:title>"
                "<dc:language>en</dc:language>"
                "</metadata>"
                "<manifest>"
                '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'
                '<item id="page" href="page.xhtml" media-type="application/xhtml+xml"/>'
                '<item id="img" href="img.png" media-type="image/png"/>'
                "</manifest>"
                '<spine><itemref idref="page"/></spine>'
                "</package>"
            ),
        )
        archive.writestr(
            "OEBPS/nav.xhtml",
            (
                '<?xml version="1.0" encoding="utf-8"?>'
                '<html xmlns="http://www.w3.org/1999/xhtml" '
                'xmlns:epub="http://www.idpf.org/2007/ops">'
                "<head><title>nav</title></head><body>"
                '<nav epub:type="toc"><ol><li><a href="page.xhtml">Page</a></li></ol></nav>'
                "</body></html>"
            ),
        )
        archive.writestr(
            "OEBPS/page.xhtml",
            (
                '<?xml version="1.0" encoding="utf-8"?>'
                '<html xmlns="http://www.w3.org/1999/xhtml">'
                "<head><title>Page</title></head><body>"
                "<p>Before</p>"
                '<p><img alt="marker" src="img.png" width="1" height="1"/></p>'
                "<p>After</p>"
                "</body></html>"
            ),
        )
        archive.writestr("OEBPS/img.png", png)
    return target


def test_pandoc_html_output_requests_embedded_resources():
    text = (ROOT / "formular" / "core" / "converter.py").read_text(encoding="utf-8")
    assert "--embed-resources" in text
    assert "pagetitle=Document" in text


def test_epub_to_html_embeds_package_pictures(tmp_path: Path):
    pytest.importorskip("pypandoc")
    try:
        import pypandoc

        pypandoc.get_pandoc_version()
    except OSError:
        pytest.skip("pandoc binary is not installed")

    from formular.core import converter

    source = _epub_with_picture(tmp_path)
    output = tmp_path / "out.html"
    asyncio.run(converter.convert_document(str(source), str(output), "epub", "html"))
    html = output.read_text(encoding="utf-8")
    assert "data:image/png;base64," in html
    assert 'src="img.png"' not in html
    assert "src='img.png'" not in html
