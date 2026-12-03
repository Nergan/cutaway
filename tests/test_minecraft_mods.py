from minecraft_mods.catalog import (
    JarLink,
    ModEntry,
    Catalog,
    ReleaseCut,
    _build_mod,
    fetch_catalog,
    classify_jars,
    classify_modrinth,
    modrinth_website,
    github_repo_of,
    is_mod_repo_name,
    minecraft_and_loaders,
    parse_readme,
)
from minecraft_mods.render import render_inline, render_page
from orchestrator.config import load_runtime_config

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]

TAMED_BODY = """
Minecraft **1.21.1** / NeoForge. Put the jars you need into the `mods` folder.

| File | Required | Source |
| --- | --- | --- |
| `tamedphantoms-1.0.0.jar` | Yes | this mod |
| `kotlinforforge-5.8.0-all.jar` | Yes | [Kotlin for Forge](https://modrinth.com/mod/kotlin-for-forge) (LGPL-2.1) |
| `Patchouli-*-NEOFORGE.jar` | No, only for the guidebook | [Patchouli](https://modrinth.com/mod/patchouli) (CC-BY-NC-SA-3.0) |
"""

HAMSTERS_BODY = """
Minecraft **1.20.1** / Forge 47 or NeoForge 20.1. Put the jars you need into the `mods` folder.

| File | Required | Source |
| --- | --- | --- |
| `hamsterscreatecompat-1.20.1-1.0.0.jar` | Yes | this compat |
| `create-1.20.1-6.0.8.jar` | Yes | [Create](https://modrinth.com/mod/create) |
| `hamsters-forge-1.0.3-1.20.1.jar` | Yes | [Hamsters](https://modrinth.com/mod/hamsters) |
"""

TAMED_README = """# Tamed Phantoms

**[English](README.md)** · **[Русский](README.ru.md)**

A **Minecraft 1.21.1** NeoForge mod: tame phantoms. Written with [Kotlin for Forge](https://modrinth.com/mod/kotlin-for-forge).

The UI is available in English and Russian.
"""

HAMSTERS_README = """# Create: Hamsters Compat

<img src="ico.jpg" alt="Create: Hamsters Compat" width="128">

[English version](README.md)

Компат-мод для [Create](https://modrinth.com/mod/create) и [Hamsters](https://modrinth.com/mod/hamsters) на **Minecraft 1.20.1**.

К ступице колеса можно подключить вал.
"""


def _asset(name: str) -> dict:
    return {
        "name": name,
        "browser_download_url": f"https://github.com/Nergan/example/releases/download/v1.0.0/{name}",
    }


def test_only_repository_names_ending_in_mod_are_collected():
    assert is_mod_repo_name("tamedphantoms-mod")
    assert is_mod_repo_name("more-critters-port-mod")
    assert not is_mod_repo_name("cull-less-leaves-for-neoforge")
    assert not is_mod_repo_name("more-critters-port")
    assert github_repo_of("https://github.com/Nergan/tamedphantoms-mod/issues") == "tamedphantoms-mod"
    assert github_repo_of("https://github.com/Nergan/placed-sticks-mod.git") == "placed-sticks-mod"


def test_readme_summary_keeps_links_and_skips_the_language_switch():
    title, paragraph = parse_readme(TAMED_README)
    assert title == "Tamed Phantoms"
    assert paragraph.startswith("A **Minecraft 1.21.1**")
    assert "Kotlin for Forge" in paragraph
    assert "English" not in paragraph

    title, paragraph = parse_readme(HAMSTERS_README)
    assert title == "Create: Hamsters Compat"
    assert paragraph.startswith("Компат-мод")
    assert "Hamsters" in paragraph
    assert "вал" not in paragraph


def test_release_table_splits_the_mod_jar_from_companion_jars():
    assets = [
        _asset("kotlinforforge-5.8.0-all.jar"),
        _asset("Patchouli-1.21.1-93-NEOFORGE.jar"),
        _asset("tamedphantoms-1.0.0.jar"),
        _asset("tamedphantoms-1.0.0-sources.jar"),
    ]
    mod_jars, deps, classified = classify_jars(assets, TAMED_BODY)
    assert classified
    assert [jar.name for jar in mod_jars] == ["tamedphantoms-1.0.0.jar"]
    assert [jar.name for jar in deps] == [
        "kotlinforforge-5.8.0-all.jar",
        "Patchouli-1.21.1-93-NEOFORGE.jar",
    ]
    assert mod_jars[0].loaders == ["NeoForge"]
    assert [jar.loaders for jar in deps] == [["NeoForge"], ["NeoForge"]]
    minecraft, loaders = minecraft_and_loaders(TAMED_BODY)
    assert minecraft == "1.21.1"
    assert loaders == ["NeoForge"]


def test_compat_release_keeps_both_loaders_and_does_not_treat_hamsters_as_the_mod():
    assets = [
        _asset("create-1.20.1-6.0.8.jar"),
        _asset("hamsters-forge-1.0.3-1.20.1.jar"),
        _asset("hamsterscreatecompat-1.20.1-1.0.0.jar"),
    ]
    mod_jars, deps, classified = classify_jars(assets, HAMSTERS_BODY)
    assert classified
    assert [jar.name for jar in mod_jars] == ["hamsterscreatecompat-1.20.1-1.0.0.jar"]
    assert {jar.name for jar in deps} == {
        "create-1.20.1-6.0.8.jar",
        "hamsters-forge-1.0.3-1.20.1.jar",
    }
    by_name = {jar.name: jar.loaders for jar in [*mod_jars, *deps]}
    assert by_name["hamsterscreatecompat-1.20.1-1.0.0.jar"] == ["NeoForge", "Forge"]
    assert by_name["create-1.20.1-6.0.8.jar"] == ["NeoForge", "Forge"]
    assert by_name["hamsters-forge-1.0.3-1.20.1.jar"] == ["Forge"]
    minecraft, loaders = minecraft_and_loaders(HAMSTERS_BODY)
    assert minecraft == "1.20.1"
    assert loaders == ["NeoForge", "Forge"]


def test_modrinth_review_is_reported_separately_from_a_missing_page():
    state, url, status = classify_modrinth(
        {"slug": "tamed-phantoms", "project_type": "mod", "status": "processing"},
        declared_slug="tamed-phantoms",
        authenticated=True,
    )
    assert state == "moderation"
    assert url == "https://modrinth.com/mod/tamed-phantoms"
    assert status == "processing"

    hidden, hidden_url, _status = classify_modrinth(
        None,
        declared_slug="tamed-phantoms",
        authenticated=False,
    )
    assert hidden == "unavailable"
    assert hidden_url.endswith("/tamed-phantoms")

    missing, missing_url, _status = classify_modrinth(None, declared_slug="", authenticated=True)
    assert missing == "missing"
    assert missing_url == ""


def test_description_links_are_kept_and_markup_is_escaped():
    rendered = render_inline(
        'Port of [PatchouliButton](https://modrinth.com/mod/patchoulibutton). <script>alert(1)</script>',
        "https://github.com/Nergan/patchouli-button-rework-mod",
    )
    assert 'href="https://modrinth.com/mod/patchoulibutton"' in rendered
    assert "<script>" not in rendered
    assert "&lt;script&gt;" in rendered


def test_page_shows_a_mod_compactly_with_the_design_controls():
    mod = ModEntry(
        repo="tamedphantoms-mod",
        name="Tamed Phantoms",
        description_en="Tame phantoms with [cookies](https://modrinth.com/mod/kotlin-for-forge).",
        description_ru="Приручение фантомов через [Kotlin for Forge](https://modrinth.com/mod/kotlin-for-forge).",
        github_url="https://github.com/Nergan/tamedphantoms-mod",
        license_id="MPL-2.0",
        license_name="Mozilla Public License 2.0",
        license_url="https://github.com/Nergan/tamedphantoms-mod/blob/main/LICENSE",
        version="1.0.0",
        minecraft="1.21.1",
        loaders=["NeoForge"],
        mod_jars=[JarLink("tamedphantoms-1.0.0.jar", "https://github.com/Nergan/tamedphantoms-mod/releases/download/v1.0.0/tamedphantoms-1.0.0.jar")],
        dependency_jars=[JarLink("kotlinforforge-5.8.0-all.jar", "https://github.com/Nergan/tamedphantoms-mod/releases/download/v1.0.0/kotlinforforge-5.8.0-all.jar")],
        jars_classified=True,
        has_release=True,
        modrinth_state="moderation",
        modrinth_url="https://modrinth.com/mod/tamed-phantoms",
        modrinth_status="processing",
        nexus_url="https://www.nexusmods.com/minecraft/mods/1562",
        license_text="Mozilla Public License Version 2.0\nThis is the license body.",
        readme_ru="# Приручение\n\nПодробности тут.",
        releases=[
            ReleaseCut(
                tag="minecraft-1.21.1-neoforge",
                minecraft="1.21.1",
                loader="NeoForge",
                mod_jars=[JarLink("tamedphantoms-1.0.0.jar", "https://github.com/Nergan/tamedphantoms-mod/releases/download/minecraft-1.21.1-neoforge/tamedphantoms-1.0.0.jar", ["NeoForge"])],
                dependency_jars=[JarLink("kotlinforforge-5.8.0-all.jar", "https://github.com/Nergan/tamedphantoms-mod/releases/download/minecraft-1.21.1-neoforge/kotlinforforge-5.8.0-all.jar", ["NeoForge"])],
                jars_classified=True,
                archive_url="https://github.com/Nergan/tamedphantoms-mod/releases/download/minecraft-1.21.1-neoforge/all-jars.zip",
                archive_name="all-jars.zip",
            )
        ],
    )
    page = render_page(Catalog(mods=[mod], fetched_at=1_700_000_000), "ru", "name")
    assert "Приручение фантомов" in page
    assert 'href="https://www.nexusmods.com/minecraft/mods/1562"' in page
    assert "ещё проходит модерацию" not in page
    assert ">Modrinth<" not in page
    assert "tamedphantoms-1.0.0.jar" in page
    assert "kotlinforforge-5.8.0-all.jar" in page
    assert "MPL-2.0" in page
    assert "This is the license body." in page
    assert "Подробности тут." in page
    assert "blob/main/LICENSE" not in page
    assert 'class="btn ext"' in page
    assert 'class="btn jar"' in page
    assert "<dialog" in page
    assert "<details" not in page
    assert "donate-widget.js" in page
    assert "column-width: 300px" in page
    assert "function placeMods" in page
    assert "--radius: 6px" in page
    assert 'class="custom-select"' not in page
    assert "на главную" not in page
    assert "Minecraft mods by" in page
    assert "<em>Nargan</em>" in page
    assert "::selection" in page
    assert "::-webkit-scrollbar" in page
    assert 'href="/mods?lang=en"' in page
    assert 'href="https://github.com/Nergan/tamedphantoms-mod/releases/download/minecraft-1.21.1-neoforge/all-jars.zip"' in page
    assert "/mods/?download=" not in page
    assert "Minecraft 1.21.1" not in page
    assert page.count('role="tab"') == 1
    assert "1.21.1 · NeoForge" in page
    assert 'class="loader-tab is-active"' in page
    assert 'class="btn zip"' in page
    assert 'download="' not in page
    assert "data-external" not in page
    assert 'class="file-list"' in page
    assert "скачать всё" in page
    assert ">мод<" in page
    assert ".readme a" in page


def test_addon_release_treats_this_addon_as_the_mod_jar():
    body = """
Minecraft **1.21.1** / NeoForge

| File | Required | Source |
| --- | --- | --- |
| `reallyusefulribbits-*.jar` | Yes | this addon |
| `kotlinforforge-5.8.0-all.jar` | Yes | [Kotlin for Forge](https://modrinth.com/mod/kotlin-for-forge) |
| `Ribbits-1.21.1-NeoForge-4.1.6.jar` | Yes | [Ribbits](https://modrinth.com/mod/ribbits) |
"""
    assets = [
        _asset("reallyusefulribbits-1.0.0.jar"),
        _asset("kotlinforforge-5.8.0-all.jar"),
        _asset("Ribbits-1.21.1-NeoForge-4.1.6.jar"),
        _asset("geckolib-neoforge-1.21.1-4.7.6.jar"),
    ]
    mod_jars, deps, classified = classify_jars(assets, body)
    assert classified
    assert [jar.name for jar in mod_jars] == ["reallyusefulribbits-1.0.0.jar"]
    assert "kotlinforforge-5.8.0-all.jar" in [jar.name for jar in deps]
    assert "geckolib-neoforge-1.21.1-4.7.6.jar" in [jar.name for jar in deps]
    assert mod_jars[0].loaders == ["NeoForge"]
    assert all(jar.loaders == ["NeoForge"] for jar in deps)


MULTI_BODY = """
Minecraft **1.21.1** / Fabric, NeoForge or Forge

| File | Required | Source |
| --- | --- | --- |
| `critters-fabric-1.0.0.jar` | Yes | this mod |
| `critters-neoforge-1.0.0.jar` | Yes | this mod |
| `critters-forge-1.0.0.jar` | Yes | this mod |
| `fabric-language-kotlin-1.13.2.jar` | Yes | [Fabric Language Kotlin](https://modrinth.com/mod/fabric-language-kotlin) |
| `kotlinforforge-5.8.0-all.jar` | Yes | [Kotlin for Forge](https://modrinth.com/mod/kotlin-for-forge) |
| `geckolib-forge-1.21.1.jar` | No | [GeckoLib](https://modrinth.com/mod/geckolib) |
| `architectury-9.2.14.jar` | Yes | [Architectury](https://modrinth.com/mod/architectury) |
"""


def _catalog_mod(repo: str, body: str, assets: list[dict]) -> ModEntry:
    mod_jars, deps, classified = classify_jars(assets, body)
    minecraft, loaders = minecraft_and_loaders(body)
    return ModEntry(
        repo=repo,
        name=repo,
        description_en="",
        description_ru="",
        github_url=f"https://github.com/Nergan/{repo}",
        license_id="MPL-2.0",
        license_name="MPL",
        license_url="",
        version="1.0.0",
        minecraft=minecraft,
        loaders=loaders,
        mod_jars=mod_jars,
        dependency_jars=deps,
        jars_classified=classified,
        has_release=True,
        modrinth_state="linked",
        modrinth_url="https://modrinth.com/mod/example",
        modrinth_status="",
    )


def _panel(page: str, slug: str) -> str:
    marker = f'data-loader-panel="{slug}"'
    start = page.index(marker) + len(marker)
    next_panel = page.find('data-loader-panel="', start)
    article = page.find("</article>", start)
    end = next_panel if next_panel != -1 else article
    return page[start:end]


def test_each_loader_tab_lists_only_its_jars():
    assets = [
        _asset("critters-forge-1.0.0.jar"),
        _asset("critters-fabric-1.0.0.jar"),
        _asset("critters-neoforge-1.0.0.jar"),
        _asset("fabric-language-kotlin-1.13.2.jar"),
        _asset("kotlinforforge-5.8.0-all.jar"),
        _asset("geckolib-forge-1.21.1.jar"),
        _asset("architectury-9.2.14.jar"),
    ]
    mod = _catalog_mod("critters-mod", MULTI_BODY, assets)
    by_name = {jar.name: jar.loaders for jar in [*mod.mod_jars, *mod.dependency_jars]}
    assert by_name["critters-fabric-1.0.0.jar"] == ["Fabric"]
    assert by_name["critters-neoforge-1.0.0.jar"] == ["NeoForge"]
    assert by_name["critters-forge-1.0.0.jar"] == ["Forge"]
    assert by_name["fabric-language-kotlin-1.13.2.jar"] == ["Fabric"]
    assert by_name["kotlinforforge-5.8.0-all.jar"] == ["NeoForge", "Forge"]
    assert by_name["geckolib-forge-1.21.1.jar"] == ["Forge"]
    assert by_name["architectury-9.2.14.jar"] == ["Fabric", "NeoForge", "Forge"]

    page = render_page(Catalog(mods=[mod]), "ru", "name")
    assert page.count('role="tab"') == 3
    assert 'class="loader-tab is-active"' in page
    assert 'aria-selected="true"' in page
    assert "скачать всё" not in page
    assert "v1.0.0" in page
    assert "Minecraft 1.21.1" not in page
    fabric = _panel(page, "fabric")
    neoforge = _panel(page, "neoforge")
    forge = _panel(page, "forge")
    assert "critters-fabric-1.0.0.jar" in fabric
    assert "fabric-language-kotlin-1.13.2.jar" in fabric
    assert "architectury-9.2.14.jar" in fabric
    assert "kotlinforforge" not in fabric
    assert "geckolib-forge" not in fabric
    assert "critters-neoforge" not in fabric
    assert "/mods/?download=" not in fabric
    assert "critters-neoforge-1.0.0.jar" in neoforge
    assert "kotlinforforge-5.8.0-all.jar" in neoforge
    assert "fabric-language-kotlin" not in neoforge
    assert "geckolib-forge" not in neoforge
    assert " hidden" in neoforge
    assert "critters-forge-1.0.0.jar" in forge
    assert "kotlinforforge-5.8.0-all.jar" in forge
    assert "geckolib-forge-1.21.1.jar" in forge
    assert "fabric-language-kotlin" not in forge


def test_an_untagged_mod_jar_stays_with_the_other_loader_when_fabric_is_named():
    body = """
Minecraft **1.21.1** / NeoForge, Fabric

| File | Required | Source |
| --- | --- | --- |
| `tamedphantoms-1.0.0.jar` | Yes | this mod |
| `tamedphantoms-fabric-1.0.0.jar` | Yes | this mod |
| `kotlinforforge-5.8.0-all.jar` | Yes | [Kotlin for Forge](https://modrinth.com/mod/kotlin-for-forge) |
"""
    mod_jars, deps, _classified = classify_jars(
        [
            _asset("tamedphantoms-1.0.0.jar"),
            _asset("tamedphantoms-fabric-1.0.0.jar"),
            _asset("kotlinforforge-5.8.0-all.jar"),
        ],
        body,
    )
    by_name = {jar.name: jar.loaders for jar in [*mod_jars, *deps]}
    assert by_name["tamedphantoms-1.0.0.jar"] == ["NeoForge"]
    assert by_name["tamedphantoms-fabric-1.0.0.jar"] == ["Fabric"]
    assert by_name["kotlinforforge-5.8.0-all.jar"] == ["NeoForge"]


def test_a_loader_column_or_heading_tags_a_jar_whose_name_does_not():
    column = """
Minecraft **1.21.1** / Fabric, NeoForge

| File | Loader | Required | Source |
| --- | --- | --- | --- |
| `critters-1.0.0.jar` | Fabric | Yes | this mod |
| `critters-neoforge-1.0.0.jar` | NeoForge | Yes | this mod |
"""
    mod_jars, _deps, classified = classify_jars(
        [_asset("critters-1.0.0.jar"), _asset("critters-neoforge-1.0.0.jar")],
        column,
    )
    assert classified
    assert {jar.name: jar.loaders for jar in mod_jars} == {
        "critters-1.0.0.jar": ["Fabric"],
        "critters-neoforge-1.0.0.jar": ["NeoForge"],
    }

    headed = """
Minecraft **1.21.1** / Fabric, NeoForge

## Fabric
| File | Required | Source |
| `critters-1.0.0.jar` | Yes | this mod |

## NeoForge
| File | Required | Source |
| `critters-1.0.1.jar` | Yes | this mod |
"""
    mod_jars, _deps, _classified = classify_jars(
        [_asset("critters-1.0.0.jar"), _asset("critters-1.0.1.jar")],
        headed,
    )
    assert {jar.name: jar.loaders for jar in mod_jars} == {
        "critters-1.0.0.jar": ["Fabric"],
        "critters-1.0.1.jar": ["NeoForge"],
    }


def test_identical_loader_sets_stay_one_download():
    body = """
Minecraft **1.21.1** / Fabric, NeoForge

| File | Required | Source |
| --- | --- | --- |
| `critters-1.0.0.jar` | Yes | this mod |
| `library-1.0.0.jar` | Yes | [Library](https://example.test/library) |
"""
    mod = _catalog_mod(
        "critters-mod",
        body,
        [_asset("critters-1.0.0.jar"), _asset("library-1.0.0.jar")],
    )
    assert mod.mod_jars[0].loaders == []
    page = render_page(Catalog(mods=[mod]), "en", "name")
    assert 'class="loader-tab' not in page
    assert 'class="btn zip"' not in page
    assert "/mods/?download=" not in page


def test_html_release_notes_keep_a_loader_column():
    from minecraft_mods.catalog import _html_release_notes

    page = """
    <div class="markdown-body">
      <p>Minecraft <strong>1.21.1</strong> / Fabric, NeoForge</p>
      <table>
        <tr><td><code>critters-1.0.0.jar</code></td><td>Fabric</td><td>Yes</td><td>this mod</td></tr>
      </table>
    </div>
    """
    mod_jars, _deps, classified = classify_jars([_asset("critters-1.0.0.jar")], _html_release_notes(page))
    assert classified
    assert mod_jars[0].loaders == ["Fabric"]


def test_cached_jar_keeps_its_loaders():
    from minecraft_mods.catalog import _mod_from_dict

    mod = _mod_from_dict(
        {
            "repo": "critters-mod",
            "name": "Critters",
            "mod_jars": [{"name": "critters-fabric-1.0.0.jar", "url": "https://example.test/a.jar", "loaders": ["Fabric"]}],
            "dependency_jars": [{"name": "old.jar", "url": "https://example.test/b.jar"}],
        }
    )
    assert mod.mod_jars[0].loaders == ["Fabric"]
    assert mod.dependency_jars[0].loaders == []


def test_readme_markdown_renders_tables_and_drops_raw_html():
    from minecraft_mods.render import render_markdown

    rendered = render_markdown(
        "\n".join([
            "| File | Required |",
            "| --- | --- |",
            "| `mod.jar` | Yes |",
            "",
            "See [the guide](README.md).",
            "",
            "<script>alert(1)</script>",
        ]),
        "https://github.com/Nergan/tamedphantoms-mod",
    )
    assert "<table>" in rendered
    assert "<td>mod.jar</td>" in rendered or "mod.jar" in rendered
    assert 'href="https://github.com/Nergan/tamedphantoms-mod/blob/main/README.md"' in rendered
    assert 'src="https://raw.githubusercontent.com/Nergan/tamedphantoms-mod/main/ico.png"' in render_markdown(
        "![logo](ico.png)",
        "https://github.com/Nergan/tamedphantoms-mod",
    )
    assert 'src="https://raw.githubusercontent.com/Nergan/placed-sticks-mod/main/logo.png"' in render_markdown(
        '<img src="https://github.com/Nergan/placed-sticks-mod/blob/main/logo.png" alt="logo">',
        "https://github.com/Nergan/placed-sticks-mod",
    )
    assert "<script>" not in rendered
    assert "alert(1)" not in rendered


def test_about_website_is_the_only_modrinth_page(monkeypatch):
    def fake_get(url, headers, max_bytes=1_000_000):
        if url.endswith("/README.md"):
            return 200, b"# Placed Sticks\n\nPlace sticks.\n", {}
        if "raw.githubusercontent.com" in url:
            return 404, b"", {}
        if "/releases" in url:
            return 404, b"", {}
        raise AssertionError(url)

    monkeypatch.setattr("minecraft_mods.catalog._http_get", fake_get)
    repo = {
        "name": "placed-sticks-mod",
        "html_url": "https://github.com/Nergan/placed-sticks-mod",
        "default_branch": "main",
        "license": {"spdx_id": "MPL-2.0", "name": "MPL"},
    }
    hidden = _build_mod(repo, {}, False, "")
    assert hidden.modrinth_state == "unavailable"
    assert hidden.modrinth_url == ""
    assert hidden.nexus_url == "https://www.nexusmods.com/minecraft/mods/1558"
    listed = _build_mod({**repo, "homepage": "https://modrinth.com/mod/placed-sticks/"}, {}, False, "")
    assert listed.modrinth_url == "https://modrinth.com/mod/placed-sticks"
    assert listed.modrinth_state == "linked"
    assert listed.nexus_url == hidden.nexus_url
    other = _build_mod(
        {
            "name": "not-on-nexus-mod",
            "html_url": "https://github.com/Nergan/not-on-nexus-mod",
            "default_branch": "main",
            "license": {"spdx_id": "MIT", "name": "MIT"},
            "homepage": "https://modrinth.com/mod/example",
        },
        {},
        False,
        "",
    )
    assert other.nexus_url == ""
    assert other.modrinth_url == "https://modrinth.com/mod/example"
    assert modrinth_website("https://github.com/Nergan/placed-sticks-mod") == ""
    assert modrinth_website("") == ""
    page = render_page(Catalog(mods=[listed, hidden, other]), "en", "name")
    assert page.count('href="https://www.nexusmods.com/minecraft/mods/1558"') == 2
    assert page.count('href="https://modrinth.com/mod/placed-sticks"') == 0
    assert page.count('href="https://modrinth.com/mod/example"') == 0
    assert page.count('class="btn ext is-disabled"') == 1
    assert page.count("This mod was not found on Nexus.") == 1
    assert ">Nexus<" in page
    assert ">Modrinth<" not in page
    assert '<p class="note">No public Modrinth page' not in page


def test_unavailable_modrinth_is_a_hover_note_instead_of_a_paragraph():
    mod = ModEntry(
        repo="placed-sticks-mod",
        name="Placed Sticks",
        description_en="Place sticks.",
        description_ru="",
        github_url="https://github.com/Nergan/placed-sticks-mod",
        license_id="MPL-2.0",
        license_name="MPL",
        license_url="",
        version="1.0.0",
        minecraft="1.20.1",
        loaders=["Forge"],
        mod_jars=[],
        dependency_jars=[],
        jars_classified=False,
        has_release=False,
        modrinth_state="unavailable",
        modrinth_url="https://modrinth.com/mod/placed-sticks",
        modrinth_status="",
    )
    page = render_page(Catalog(mods=[mod]), "en", "name")
    assert 'class="btn ext is-disabled"' in page
    assert page.count("This mod was not found on Nexus.") == 1
    assert ">Nexus<" in page
    assert ">Modrinth<" not in page
    assert 'title="No public Modrinth page' not in page
    assert '<p class="note">No public Modrinth page' not in page


def test_public_pages_cover_a_rate_limited_github_api(monkeypatch):
    profile = """
    <span itemprop="name codeRepository"> cutaway </span>
    <span itemprop="name codeRepository"> tamedphantoms-mod </span>
    """
    repo_page = """
    "defaultBranch":"main"
    "homepageUrl":"https:\\u002F\\u002Fmodrinth.com\\u002Fmod\\u002Ftamed-phantoms"
    "license":{"spdxId":"MPL-2.0","name":"Mozilla Public License 2.0"}
    """
    release_page = """
    <a href="/Nergan/tamedphantoms-mod/releases/tag/v1.0.0">v1.0.0</a>
    <div class="markdown-body my-3">
      <p>Minecraft <strong>1.21.1</strong> / NeoForge</p>
      <table>
        <tr><td><code>tamedphantoms-1.0.0.jar</code></td><td>Yes</td><td>this mod</td></tr>
        <tr><td><code>kotlinforforge-5.8.0-all.jar</code></td><td>Yes</td><td>Kotlin</td></tr>
      </table>
    </div>
    <a href="/Nergan/tamedphantoms-mod/releases/download/v1.0.0/tamedphantoms-1.0.0.jar">jar</a>
    <a href="/Nergan/tamedphantoms-mod/releases/download/v1.0.0/kotlinforforge-5.8.0-all.jar">dep</a>
    """

    def fake_get(url, headers, max_bytes=1_000_000):
        if url.startswith("https://api.github.com/users/Nergan/repos"):
            return 403, b'{"message":"rate limit"}', {"Retry-After": "0"}
        if "tab=repositories" in url:
            return 200, profile.encode(), {}
        if url == "https://github.com/Nergan/tamedphantoms-mod":
            return 200, repo_page.encode(), {}
        if url.startswith("https://raw.githubusercontent.com/") and url.endswith("/README.md"):
            return 200, b"# Tamed Phantoms\n\nTame them.\n", {}
        if url.startswith("https://raw.githubusercontent.com/"):
            return 404, b"", {}
        if "api.github.com" in url and "/releases" in url:
            return 403, b'{"message":"rate limit"}', {"Retry-After": "0"}
        if url.rstrip("/").endswith("/releases"):
            return 200, release_page.encode(), {}
        if url.endswith("/releases/latest"):
            return 200, release_page.encode(), {}
        raise AssertionError(url)

    monkeypatch.setattr("minecraft_mods.catalog._http_get", fake_get)
    catalog = __import__("minecraft_mods.catalog", fromlist=["fetch_catalog"]).fetch_catalog()
    assert [mod.repo for mod in catalog.mods] == ["tamedphantoms-mod"]
    mod = catalog.mods[0]
    assert mod.modrinth_url == "https://modrinth.com/mod/tamed-phantoms"
    assert mod.license_id == "MPL-2.0"
    assert mod.minecraft == "1.21.1"
    assert [jar.name for jar in mod.mod_jars] == ["tamedphantoms-1.0.0.jar"]
    assert [jar.name for jar in mod.dependency_jars] == ["kotlinforforge-5.8.0-all.jar"]
    assert not mod.release_limited


def test_rejected_github_token_is_retried_without_it(monkeypatch):
    monkeypatch.setenv("GITHUB_TOKEN", "revoked")

    def fake_get(url, headers, max_bytes=1_000_000):
        if "Authorization" in headers:
            return 401, b'{"message":"Bad credentials"}', {}
        return 200, b"[]", {}

    monkeypatch.setattr("minecraft_mods.catalog._http_get", fake_get)
    from minecraft_mods.catalog import _api_get

    status, payload, _headers = _api_get("https://api.github.com/users/Nergan/repos")
    assert status == 200
    assert payload == b"[]"


def test_github_rate_limit_keeps_the_mod_and_reads_the_readme_as_a_file(monkeypatch):
    def fake_get(url, headers, max_bytes=1_000_000):
        if url.startswith("https://raw.githubusercontent.com/") and url.endswith("/README.md"):
            return 200, b"# Tamed Phantoms\n\nTame them with cookies.\n", {}
        if url.startswith("https://raw.githubusercontent.com/"):
            return 404, b"not found", {}
        if "/releases" in url:
            return 403, b'{"message":"API rate limit exceeded"}', {"Retry-After": "0"}
        raise AssertionError(url)

    monkeypatch.setattr("minecraft_mods.catalog._http_get", fake_get)
    mod = _build_mod(
        {
            "name": "tamedphantoms-mod",
            "html_url": "https://github.com/Nergan/tamedphantoms-mod",
            "default_branch": "main",
            "license": {"spdx_id": "MPL-2.0", "name": "Mozilla Public License 2.0"},
        },
        {},
        False,
        "",
    )
    assert mod.name == "Tamed Phantoms"
    assert mod.description_en == "Tame them with cookies."
    assert mod.release_limited
    assert not mod.has_release
    page = render_page(Catalog(mods=[mod]), "en", "name")
    assert "rate-limiting" in page


def _release(tag: str, names: list[str], body: str = "", repo: str = "example") -> dict:
    assets = [
        {
            "name": "all-jars.zip",
            "browser_download_url": f"https://github.com/Nergan/{repo}/releases/download/{tag}/all-jars.zip",
        }
    ]
    assets.extend(
        {
            "name": name,
            "browser_download_url": f"https://github.com/Nergan/{repo}/releases/download/{tag}/{name}",
        }
        for name in names
    )
    return {"tag_name": tag, "body": body, "assets": assets, "draft": False, "prerelease": False}


def test_each_version_and_loader_is_its_own_release_with_a_prebuilt_zip():
    from minecraft_mods.catalog import cuts_from_releases
    from minecraft_mods.search import mod_document

    documents = [
        _release("v1.4.2", ["culllessleaves-1.4.2.jar", "kotlinforforge-5.8.0-all.jar"]),
        _release(
            "minecraft-1.21.1-neoforge",
            [
                "culllessleaves-neoforge-1.21.1-1.4.3.jar",
                "kotlinforforge-5.8.0-all.jar",
                "sodium-neoforge-0.6.13+mc1.21.1.jar",
            ],
            "Minecraft **1.21.1** / NeoForge. `all-jars.zip` contains every jar on this page.",
        ),
        _release(
            "minecraft-26.3-fabric",
            ["placedsticks-fabric-26.3-1.0.0.jar", "fabric-api-0.162.0+26.3.jar"],
            repo="placed-sticks-mod",
        ),
        _release(
            "minecraft-26.3-neoforge",
            ["placedsticks-neoforge-26.3-1.0.0.jar", "kotlinforforge-6.4.0-all.jar"],
            repo="placed-sticks-mod",
        ),
        _release(
            "minecraft-1.21.1-fabric",
            ["placedsticks-fabric-1.21.1-1.0.0.jar", "fabric-api-0.116.17+1.21.1.jar"],
            repo="placed-sticks-mod",
        ),
    ]
    cuts = cuts_from_releases("placed-sticks-mod", documents[2:])
    assert [cut.tag for cut in cuts] == [
        "minecraft-26.3-fabric",
        "minecraft-26.3-neoforge",
        "minecraft-1.21.1-fabric",
    ]
    assert cuts[0].archive_name == "all-jars.zip"
    assert cuts[0].archive_url.endswith("/all-jars.zip")
    assert [jar.name for jar in cuts[0].mod_jars] == ["placedsticks-fabric-26.3-1.0.0.jar"]
    assert [jar.name for jar in cuts[0].dependency_jars] == ["fabric-api-0.162.0+26.3.jar"]
    assert cuts[0].mod_jars[0].loaders == ["Fabric"]

    leaves = cuts_from_releases("cull-less-leaves-for-neoforge-mod", documents[:2])
    assert [cut.tag for cut in leaves] == ["minecraft-1.21.1-neoforge"]
    assert [jar.name for jar in leaves[0].mod_jars] == ["culllessleaves-neoforge-1.21.1-1.4.3.jar"]
    assert "all-jars.zip" not in [jar.name for jar in [*leaves[0].mod_jars, *leaves[0].dependency_jars]]

    button = cuts_from_releases(
        "patchouli-button-rework-mod",
        [
            _release(
                "minecraft-1.21.1-neoforge",
                [
                    "Patchouli-1.21.1-93-NEOFORGE.jar",
                    "patchoulibutton-neoforge-1.21.1-1.0.0.jar",
                    "kotlinforforge-5.8.0-all.jar",
                ],
            )
        ],
    )
    assert [jar.name for jar in button[0].mod_jars] == ["patchoulibutton-neoforge-1.21.1-1.0.0.jar"]
    hamsters = cuts_from_releases(
        "hamsters-create-compat-mod",
        [
            _release(
                "minecraft-1.20.1-forge",
                [
                    "create-1.20.1-6.0.8.jar",
                    "hamsters-forge-1.0.3-1.20.1.jar",
                    "hamsterscreatecompat-forge-1.20.1-1.0.0.jar",
                    "kotlinforforge-4.12.0-all.jar",
                ],
            )
        ],
    )
    assert [jar.name for jar in hamsters[0].mod_jars] == ["hamsterscreatecompat-forge-1.20.1-1.0.0.jar"]

    born = cuts_from_releases(
        "ui-born-in-configuration-mod",
        [
            _release(
                "minecraft-1.21.1-neoforge",
                [
                    "borninconfiguration-3.2.2.jar",
                    "born_in_chaos_.Neoforge._1.21.1_1.7.6.jar",
                    "uiborninconfiguration-neoforge-1.21.1-1.0.0.jar",
                ],
            )
        ],
    )
    assert [jar.name for jar in born[0].mod_jars] == ["uiborninconfiguration-neoforge-1.21.1-1.0.0.jar"]

    critters = cuts_from_releases(
        "more-critters-port-mod",
        [_release("minecraft-1.21.1-neoforge", ["more_critters-1.4.5.jar", "geckolib-neoforge-1.21.1-4.9.3.jar"])],
    )
    assert [jar.name for jar in critters[0].mod_jars] == ["more_critters-1.4.5.jar"]

    mod = ModEntry(
        repo="placed-sticks-mod",
        name="Placed Sticks",
        description_en="Place sticks.",
        description_ru="",
        github_url="https://github.com/Nergan/placed-sticks-mod",
        license_id="MPL-2.0",
        license_name="MPL",
        license_url="",
        version="",
        minecraft="26.3, 1.21.1",
        loaders=["Fabric", "NeoForge"],
        mod_jars=cuts[0].mod_jars,
        dependency_jars=cuts[0].dependency_jars,
        jars_classified=True,
        has_release=True,
        modrinth_state="linked",
        modrinth_url="https://modrinth.com/mod/placed-sticks",
        modrinth_status="",
        releases=cuts,
    )
    page = render_page(Catalog(mods=[mod]), "en", "name")
    assert page.count('role="tab"') == 3
    assert "26.3 · Fabric" in page
    assert "26.3 · NeoForge" in page
    assert "1.21.1 · Fabric" in page
    assert "1.21.1 · NeoForge" not in page
    assert 'href="https://github.com/Nergan/placed-sticks-mod/releases/download/minecraft-26.3-fabric/all-jars.zip"' in page
    assert "data-external" not in page
    assert 'download="' not in page
    assert "all-jars.zip</a>" not in page
    assert "Minecraft 26.3, 1.21.1" not in page
    document = mod_document(mod)
    assert document["releases"][0]["archive_url"].endswith("/all-jars.zip")
    assert document["download"].endswith("/minecraft-26.3-fabric/all-jars.zip")


def test_download_redirects_to_the_prebuilt_zip(monkeypatch):
    from fastapi import FastAPI
    from fastapi.testclient import TestClient

    from minecraft_mods.catalog import ReleaseCut
    from minecraft_mods.minecraft_mods import router

    cut = ReleaseCut(
        tag="minecraft-1.21.1-fabric",
        minecraft="1.21.1",
        loader="Fabric",
        mod_jars=[JarLink("tamedphantoms-fabric-1.21.1-1.0.0.jar", "https://github.com/Nergan/tamedphantoms-mod/releases/download/minecraft-1.21.1-fabric/tamedphantoms-fabric-1.21.1-1.0.0.jar", ["Fabric"])],
        dependency_jars=[],
        jars_classified=True,
        archive_url="https://github.com/Nergan/tamedphantoms-mod/releases/download/minecraft-1.21.1-fabric/all-jars.zip",
        archive_name="all-jars.zip",
    )
    mod = ModEntry(
        repo="tamedphantoms-mod",
        name="Tamed Phantoms",
        description_en="",
        description_ru="",
        github_url="https://github.com/Nergan/tamedphantoms-mod",
        license_id="",
        license_name="",
        license_url="",
        version="",
        minecraft="1.21.1",
        loaders=["Fabric"],
        mod_jars=cut.mod_jars,
        dependency_jars=[],
        jars_classified=True,
        has_release=True,
        modrinth_state="missing",
        modrinth_url="",
        modrinth_status="",
        releases=[cut],
    )
    monkeypatch.setattr("minecraft_mods.minecraft_mods.get_catalog", lambda: Catalog(mods=[mod]))
    app = FastAPI()
    app.include_router(router)
    response = TestClient(app).get(
        "/?download=tamedphantoms-mod&minecraft=1.21.1&loader=fabric",
        follow_redirects=False,
    )
    assert response.status_code == 302
    assert response.headers["location"] == cut.archive_url
    missing = TestClient(app).get(
        "/?download=tamedphantoms-mod&minecraft=1.20.1&loader=fabric",
        follow_redirects=False,
    )
    assert missing.status_code == 404
    foreign = TestClient(app).get("/?download=tamedphantoms-mod&minecraft=https://evil.example", follow_redirects=False)
    assert foreign.status_code == 404


def test_minecraft_mods_is_registered_on_the_public_prefix():
    config = load_runtime_config(ROOT, profile="local", isolation="embedded")
    project = config.projects["minecraft_mods"]
    assert project.prefix == "/mods"
    assert project.entrypoint == "minecraft_mods.minecraft_mods"
    assert project.run and project.deploy
    assert "MODRINTH_TOKEN" in project.env_allowlist
    assert "GITHUB_TOKEN" in project.env_allowlist
    assert "api.github.com" in project.network.allowed_hosts
    assert "raw.githubusercontent.com" in project.network.allowed_hosts
    assert "api.modrinth.com" in project.network.allowed_hosts
    assert project.network.requests_per_minute >= 200


def test_refresh_of_many_mod_repositories_stays_inside_the_outbound_budget(monkeypatch):
    rpm = load_runtime_config(ROOT, profile="hf", isolation="isolated").projects[
        "minecraft_mods"
    ].network.requests_per_minute
    names = [f"sample-{index:02d}-mod" for index in range(36)]
    calls: list[str] = []

    def fake_get(url, headers, max_bytes=1_000_000):
        del headers, max_bytes
        calls.append(url)
        if len(calls) > rpm:
            from shared.network import NetworkPolicyError

            raise NetworkPolicyError("Outbound request budget exceeded.")
        if url.startswith("https://api.github.com/users/Nergan/repos"):
            payload = [
                {
                    "name": name,
                    "fork": False,
                    "private": False,
                    "html_url": f"https://github.com/Nergan/{name}",
                    "default_branch": "main",
                    "description": "A sample.",
                    "license": {"spdx_id": "MIT", "name": "MIT"},
                }
                for name in names
            ]
            return 200, json.dumps(payload).encode(), {}
        if url.endswith("/README.md"):
            return 200, b"# Sample\n\nHello.\n", {}
        if "/releases" in url:
            return 200, b"[]", {}
        if url.endswith("/LICENSE"):
            return 200, b"MIT\n", {}
        return 404, b"", {}

    monkeypatch.setattr("minecraft_mods.catalog._http_get", fake_get)
    catalog = fetch_catalog()
    assert not catalog.partial
    assert {mod.repo for mod in catalog.mods} == set(names)
    assert len(calls) <= rpm


def test_outbound_budget_still_keeps_the_repository_card(monkeypatch):
    def fake_get(url, headers, max_bytes=1_000_000):
        del headers, max_bytes
        if url.startswith("https://api.github.com/users/Nergan/repos"):
            payload = [
                {
                    "name": "tamedphantoms-mod",
                    "fork": False,
                    "private": False,
                    "html_url": "https://github.com/Nergan/tamedphantoms-mod",
                    "default_branch": "main",
                    "description": "Tamed phantoms.",
                    "homepage": "https://modrinth.com/mod/tamed-phantoms",
                    "license": {"spdx_id": "MPL-2.0", "name": "Mozilla Public License 2.0"},
                }
            ]
            return 200, json.dumps(payload).encode(), {}
        from shared.network import NetworkPolicyError

        raise NetworkPolicyError("Outbound request budget exceeded.")

    monkeypatch.setattr("minecraft_mods.catalog._http_get", fake_get)
    catalog = fetch_catalog()
    assert catalog.partial
    assert len(catalog.mods) == 1
    mod = catalog.mods[0]
    assert mod.repo == "tamedphantoms-mod"
    assert mod.description_en == "Tamed phantoms."
    assert mod.modrinth_url == "https://modrinth.com/mod/tamed-phantoms"
    assert mod.license_id == "MPL-2.0"
    assert mod.release_limited
    page = render_page(catalog, "en", "name")
    assert "Tamed phantoms" in page
    assert "rate-limiting" in page


def _listed_repo(name: str, stamp: str) -> dict:
    return {
        "name": name,
        "fork": False,
        "private": False,
        "updated_at": stamp,
        "html_url": f"https://github.com/Nergan/{name}",
        "default_branch": "main",
        "description": "Listed.",
        "license": {"spdx_id": "MIT", "name": "MIT"},
    }


def _saved_mod(name: str, stamp: str) -> ModEntry:
    return ModEntry(
        repo=name,
        name="Saved title",
        description_en="Saved text.",
        description_ru="",
        github_url=f"https://github.com/Nergan/{name}",
        license_id="MIT",
        license_name="MIT",
        license_url="",
        version="",
        minecraft="",
        loaders=[],
        mod_jars=[],
        dependency_jars=[],
        jars_classified=False,
        has_release=False,
        modrinth_state="unavailable",
        modrinth_url="",
        modrinth_status="",
        readme_en="# Saved title\n\nSaved text.\n",
        updated_at=stamp,
    )


def test_unchanged_repository_is_not_read_again(monkeypatch):
    calls: list[str] = []

    def fake_get(url, headers, max_bytes=1_000_000):
        del headers, max_bytes
        calls.append(url)
        if url.startswith("https://api.github.com/users/Nergan/repos"):
            return 200, json.dumps([_listed_repo("pling-mod", "2026-01-01T00:00:00Z")]).encode(), {}
        raise AssertionError(url)

    monkeypatch.setattr("minecraft_mods.catalog._http_get", fake_get)
    previous = Catalog(mods=[_saved_mod("pling-mod", "2026-01-01T00:00:00Z")])
    catalog = fetch_catalog(previous)
    assert len(calls) == 1
    assert catalog.mods[0].name == "Saved title"
    assert catalog.mods[0].description_en == "Saved text."
    assert not catalog.partial


def test_a_rate_limited_card_is_read_again(monkeypatch):
    calls: list[str] = []
    saved = _saved_mod("pling-mod", "2026-01-01T00:00:00Z")
    saved.release_limited = True

    def fake_get(url, headers, max_bytes=1_000_000):
        del headers, max_bytes
        calls.append(url)
        if url.startswith("https://api.github.com/users/Nergan/repos"):
            return 200, json.dumps([_listed_repo("pling-mod", "2026-01-01T00:00:00Z")]).encode(), {}
        if url.endswith("/README.md"):
            return 200, b"# Pling\n\nA bell.\n", {}
        if "/releases" in url:
            return 200, b"[]", {}
        if url.endswith("/LICENSE"):
            return 200, b"MIT\n", {}
        return 404, b"", {}

    monkeypatch.setattr("minecraft_mods.catalog._http_get", fake_get)
    catalog = fetch_catalog(Catalog(mods=[saved]))
    assert any(url.endswith("/pling-mod/main/README.md") for url in calls)
    assert catalog.mods[0].name == "Pling"
    assert not catalog.mods[0].release_limited


def test_only_the_changed_repository_is_read_again(monkeypatch):
    calls: list[str] = []

    def fake_get(url, headers, max_bytes=1_000_000):
        del headers, max_bytes
        calls.append(url)
        if url.startswith("https://api.github.com/users/Nergan/repos"):
            payload = [
                _listed_repo("pling-mod", "2026-01-01T00:00:00Z"),
                _listed_repo("softer-glass-mod", "2026-03-01T00:00:00Z"),
            ]
            return 200, json.dumps(payload).encode(), {}
        if url.endswith("/README.md"):
            return 200, b"# Softer Glass\n\nQuieter glass.\n", {}
        if "/releases" in url:
            return 200, b"[]", {}
        if url.endswith("/LICENSE"):
            return 200, b"MIT\n", {}
        return 404, b"", {}

    monkeypatch.setattr("minecraft_mods.catalog._http_get", fake_get)
    previous = Catalog(
        mods=[
            _saved_mod("pling-mod", "2026-01-01T00:00:00Z"),
            _saved_mod("softer-glass-mod", "2026-02-01T00:00:00Z"),
        ]
    )
    catalog = fetch_catalog(previous)
    assert not any("pling-mod" in url for url in calls)
    assert any(url.endswith("/softer-glass-mod/main/README.md") for url in calls)
    by_repo = {mod.repo: mod for mod in catalog.mods}
    assert by_repo["pling-mod"].name == "Saved title"
    assert by_repo["softer-glass-mod"].name == "Softer Glass"
    assert by_repo["softer-glass-mod"].updated_at == "2026-03-01T00:00:00Z"


def test_a_failed_refresh_keeps_the_previous_card(monkeypatch):
    def fake_get(url, headers, max_bytes=1_000_000):
        del headers, max_bytes
        if url.startswith("https://api.github.com/users/Nergan/repos"):
            return 200, json.dumps([_listed_repo("pling-mod", "2026-04-01T00:00:00Z")]).encode(), {}
        from shared.network import NetworkPolicyError

        raise NetworkPolicyError("Outbound request budget exceeded.")

    monkeypatch.setattr("minecraft_mods.catalog._http_get", fake_get)
    previous = Catalog(mods=[_saved_mod("pling-mod", "2026-01-01T00:00:00Z")])
    catalog = fetch_catalog(previous)
    assert catalog.partial
    assert catalog.mods[0].name == "Saved title"
    assert catalog.mods[0].description_en == "Saved text."
    assert not catalog.mods[0].release_limited


def test_expired_cache_reuses_unchanged_mods(monkeypatch):
    import minecraft_mods.catalog as catalog_module

    saved = _saved_mod("pling-mod", "2026-01-01T00:00:00Z")
    monkeypatch.setattr(catalog_module, "_memory", None)
    monkeypatch.setattr(catalog_module, "_memory_until", 0.0)
    monkeypatch.setattr(
        catalog_module,
        "_read_cache",
        lambda strict_schema=True: Catalog(mods=[saved], expires_at=0),
    )
    monkeypatch.setattr(catalog_module, "_write_cache", lambda fresh: None)
    calls: list[str] = []

    def fake_get(url, headers, max_bytes=1_000_000):
        del headers, max_bytes
        calls.append(url)
        if url.startswith("https://api.github.com/users/Nergan/repos"):
            return 200, json.dumps([_listed_repo("pling-mod", "2026-01-01T00:00:00Z")]).encode(), {}
        raise AssertionError(url)

    monkeypatch.setattr(catalog_module, "_http_get", fake_get)
    fresh = catalog_module.get_catalog()
    assert len(calls) == 1
    assert fresh.mods[0].name == "Saved title"
    assert fresh.mods[0].readme_en.startswith("# Saved title")
