"""MikChan umbrella: navigation at /mikchan, tools at /map and /rate."""

from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import HTMLResponse

from mikchan_map.mikchan_map import router as map_router
from mikchan_rate.mikchan_rate import router as rate_router

router = APIRouter()
BASE_DIR = Path(__file__).parent

router.include_router(map_router, prefix="/map")
router.include_router(rate_router, prefix="/rate")


@router.get("/", response_class=HTMLResponse)
async def mikchan_menu() -> HTMLResponse:
    return HTMLResponse((BASE_DIR / "templates" / "menu.html").read_text(encoding="utf-8"))
