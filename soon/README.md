# Soon

**[English](README.md)** · **[Русский](README.ru.md)**

One shared online board, with no accounts. Everyone sees the same space. Strokes are stored in MongoDB. Pictures are stored in Cloudinary (deduplicated by SHA-256; a picture is removed from the board and from the CDN together).

## Features

- Select, pencil, a brush eraser, and pictures (resize and rotate through the selection; Ctrl keeps the aspect ratio)
- A file-manager selection rectangle (drag empty space). Pan the canvas with the middle mouse button or Space
- Chat on T, as in Minecraft. The room keeps the last 300 messages in memory
- A colour spectrum with opacity (RGBA). The interface is Russian and English
- Hotkeys follow the physical keys, on either keyboard layout
- Ctrl+C / Ctrl+V / Ctrl+Z / Ctrl+Y, paste pictures from the clipboard, and drag-and-drop
- Live cursors, a people list, a unique nick, and a jump to a person
- Edge markers when someone else's cursor is off screen
- A collapsible sidebar over the canvas, and a layout that fits a phone

## Run

From the monorepo root the board is at `/soon`. Locally:

```bash
pip install -r requirements.txt
python main.py --web
```

Open [http://localhost:8000/soon](http://localhost:8000/soon). `MONGODB_URI` and the Cloudinary variables (`CLOUDINARY_URL`, or `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET`) are required, or pictures are not saved.

`GET /soon/api` names the routes. `GET /soon/api/board` reads the shared board. `POST /soon/api/upload` stores a picture. `GET /soon/api/media?id={id}` returns one stored picture. Strokes and cursors travel over the WebSocket at `/soon/ws`.
