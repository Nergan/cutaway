import sys
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

app = FastAPI(title="luar standalone")
BASE_DIR = Path(__file__).parent

if (BASE_DIR / "static").exists():
    app.mount("/luar/static", StaticFiles(directory=BASE_DIR / "static"), name="luar_static")
if (BASE_DIR / "scripts").exists():
    app.mount("/luar/scripts", StaticFiles(directory=BASE_DIR / "scripts"), name="luar_scripts")

from luar.luar import router

app.include_router(router, prefix="/luar")


@app.get("/")
def root_redirect():
    return RedirectResponse(url="/luar/")


if __name__ == "__main__":
    if "--web" in sys.argv:
        import uvicorn

        uvicorn.run("main:app", host="0.0.0.0", port=8000)
    else:
        print("To run the web server, use: python main.py --web")
