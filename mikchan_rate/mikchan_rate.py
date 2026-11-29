"""Show the macaroni-rate dashboard on /mikchan/rate.

The browser loads the frame and the icon itself. This process does not call
the dashboard: a handshake from the hub to that host times out. If the frame
never reports its height, the page shows an error. A cover hides the link
back to the original chart, which the frame would otherwise show.
"""

from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import HTMLResponse


router = APIRouter()

ORIGIN = "https://mikchan-dashboard-worker.makarka7923.workers.dev"
EMBED_URL = f"{ORIGIN}/embed"
FAVICON = f"{ORIGIN}/favicon.svg"

PAGE = f"""<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Курс макарок</title>
  <link rel="icon" href="{FAVICON}" type="image/svg+xml">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@500;700&display=swap">
  <script src="https://cdn.jsdelivr.net/gh/Nergan/cdn@main/donate-widget.js?v=2" data-position="bottom-right" defer></script>
  <style>
    html, body {{ margin: 0; min-height: 100%; background: #0e1110; color: #f4f7f2; }}
    * {{ scrollbar-width: thin; scrollbar-color: #6f7a68 #141916; }}
    *::-webkit-scrollbar {{ width: 12px; height: 12px; }}
    *::-webkit-scrollbar-track {{ background: #141916; }}
    *::-webkit-scrollbar-thumb {{
      background: #6f7a68;
      border: 2px solid #141916;
      box-shadow: inset -2px -2px 0 #2c332c, inset 2px 2px 0 #a3b098;
    }}
    body {{
      font: 500 16px/1.2 "Pixelify Sans", "Segoe UI", sans-serif;
      font-synthesis: none;
      letter-spacing: 0.01em;
      background:
        radial-gradient(ellipse 80% 50% at 50% -10%, rgba(74, 122, 58, 0.28), transparent 55%),
        #0e1110;
    }}
    .top {{
      display: grid; grid-template-columns: 1fr auto 1fr; align-items: center;
      gap: 0.75rem; margin: 10px; padding: 8px;
      background: rgba(16, 22, 18, 0.94); border: 2px solid #000;
      box-shadow: inset -2px -2px 0 #0a0e0b, inset 2px 2px 0 #3a4a3c, 0 8px 24px rgba(0, 0, 0, 0.45);
    }}
    .top a {{
      display: inline-flex; align-items: center; height: 34px; padding: 0 12px; width: max-content;
      justify-self: start;
      color: #d7ef9a; text-decoration: none; text-shadow: 1px 1px 0 #1a2218;
      background: #5f6d58; border: 2px solid #000;
      box-shadow: inset -2px -2px 0 #354033, inset 2px 2px 0 #a8b89c;
    }}
    .top a:last-child {{ justify-self: end; }}
    .top a:hover, .top a:focus-visible {{
      background: #738566; color: #fff6b8; text-shadow: 1px 1px 0 #2f2a08; outline: none;
    }}
    .top a:focus-visible {{ outline: 2px solid #d7ef9a; outline-offset: 1px; }}
    .top span {{
      color: #ffe28a; font-weight: 700; text-shadow: 1px 1px 0 #3f2f00;
    }}
    .board {{ position: relative; margin: 0 10px 10px; }}
    .board[hidden], main[hidden] {{ display: none; }}
    iframe {{
      width: 100%;
      height: 760px;
      border: 2px solid #000;
      background: #0a0c0b;
      color-scheme: dark;
      display: block;
      box-shadow: inset -2px -2px 0 #0a0e0b, inset 2px 2px 0 #3a4a3c;
    }}
    .open-cover {{
      position: absolute;
      right: 2px;
      bottom: 2px;
      width: 9.5rem;
      height: 2.6rem;
      background: #0d0e12;
    }}
    main {{
      width: min(22rem, calc(100% - 2rem));
      margin: 2rem auto;
      padding: 18px 16px;
      background: #182119; border: 2px solid #000;
      box-shadow: inset -2px -2px 0 #0a0e0b, inset 2px 2px 0 #3a4a3c, 0 16px 40px rgba(0, 0, 0, 0.5);
    }}
    h1 {{
      margin: 0 0 10px; font-size: 1.35rem; font-weight: 700; color: #f4ffe8;
      text-shadow: 1px 1px 0 #1a2218;
    }}
    p {{ margin: 0; color: #9eb094; }}
    @media (max-width: 640px) {{
      .top span {{ display: none; }}
    }}
  </style>
</head>
<body>
  <div class="top">
    <a href="/mikchan">MikChan</a>
    <span>Курс макарок</span>
    <a href="https://mikchan.net">mikchan.net</a>
  </div>
  <div class="board">
    <iframe src="{EMBED_URL}" title="Курс макарок"></iframe>
    <div class="open-cover" aria-hidden="true"></div>
  </div>
  <main hidden>
    <h1>Не удалось показать курс</h1>
    <p>Страница курса не отвечает.</p>
  </main>
  <script>
    const board = document.querySelector(".board");
    const frame = board.querySelector("iframe");
    const error = document.querySelector("main");
    let shown = false;
    window.addEventListener("message", (event) => {{
      if (event.source !== frame.contentWindow) return;
      const data = event.data;
      if (!data || data.source !== "mikchan-rate") return;
      shown = true;
      const height = Number(data.height);
      if (height >= 320 && height <= 4000) frame.style.height = Math.ceil(height) + "px";
    }});
    setTimeout(() => {{
      if (shown) return;
      board.hidden = true;
      error.hidden = false;
    }}, 12000);
  </script>
</body>
</html>
"""

@router.get("/", response_class=HTMLResponse)
async def dashboard() -> HTMLResponse:
    return HTMLResponse(PAGE, headers={"cache-control": "no-store"})
