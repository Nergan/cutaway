# EVENFEST

**[English](README.md)** · **[Русский](README.ru.md)**

**EVENFEST** is a community site. The project is **FastAPI** with **Jinja2** server templates and its own design.

## Stack

- **Backend**: Python 3.14, FastAPI
- **Templates**: Jinja2
- **Database**: MongoDB (through `motor`)
- **Frontend**: Bootstrap 5 (Darkly theme), Bootstrap Icons, custom CSS3
- **Layout**: a mobile version that turns the sidebar into a bottom navigation bar
- **Interaction**: the sidebar width can be dragged, and the width is kept in `localStorage`

## How it starts

The modular layout supports three modes:

1. **Inside the hub**: routes are mounted from the root `main.py`.
2. **Standalone web**: a local FastAPI server via `python main.py --web`.
3. **Standalone desktop**: a windowed desktop app via `Eel` (`python main.py`).

## API

The hub serves the site at `/evenfest`.

`GET /evenfest/api` returns the menu. `GET /evenfest/api/pages` lists the pages that have a template: title, subtitle, link, and whether the database has body text. `GET /evenfest/api/pages/{id}` returns that page in full, including `content` — the HTML the template inserts into the page — and the same menu. An unknown page answers `404`.
