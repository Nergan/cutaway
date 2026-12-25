"""Luar landing. The hub mounts this at /luar."""

from pathlib import Path

from fastapi import APIRouter
from fastapi.responses import FileResponse, RedirectResponse

router = APIRouter()
BASE_DIR = Path(__file__).parent


@router.get("/")
async def luar_home() -> FileResponse:
    return FileResponse(BASE_DIR / "page.html")


@router.get("")
async def luar_home_noslash() -> RedirectResponse:
    return RedirectResponse(url="/luar/")
