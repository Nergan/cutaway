# mods

**[English](README.md)** · **[Русский](README.ru.md)**

A list of Minecraft mods published as separate GitHub repositories under [Nergan](https://github.com/Nergan). The page is served at `/mods`.

A repository is included when its name ends with `mod`. For each one the page shows the readme summary, license, and GitHub link. The store button is the Nexus page when that page exists. A mod with no Nexus page keeps the button, disabled, and the tooltip says the mod was not found on Nexus. Releases are one Minecraft version and one loader, tagged `minecraft-<version>-<loader>`. The card has a tab for every such release, including a mod that publishes only one. Each release ships its jars and a prebuilt `all-jars.zip`; download all is that file. A repository that still has only an older `v*` release keeps a single jar list, and a release that mixed several loaders in one note still splits them into loader tabs.

`MODRINTH_TOKEN` is optional. With it, projects that exist on Modrinth but are still in review are marked as such. Without it, a declared Modrinth project that has no public page is reported as not public yet.

Readme and license files are read from raw.githubusercontent.com. Releases come from the GitHub API. `GITHUB_TOKEN` is optional and raises that API limit when the Space address is being throttled.

## API

`GET /mods/api` names the query fields. `GET /mods/api/mods` returns every card: name, both descriptions, repository, license, Minecraft version, loaders, jars, Nexus link when that page exists, Modrinth link and state, and the readme text.

Filters combine. `q` keeps a card when every word occurs in the name, descriptions, repository, license, version, loaders, or jar names. `loader` keeps one loader (`Fabric`, `NeoForge`, `Forge`, or `Quilt`). `minecraft` matches the version text. `license` matches the license id or name. The list stays sorted by name.

`GET /mods/?download={repo}&minecraft={version}&loader={fabric|neoforge|forge|quilt}` redirects to that release's `all-jars.zip`. The address stays on `/mods/`, the same page as the list.
