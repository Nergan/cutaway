# Yellow Mirror

**[English](README.md)** · **[Русский](README.ru.md)**

**Yellow Mirror** is an experimental web app that acts as a transparent proxy and mirror. It loads remote sites through a browser engine and paints the result onto the client's canvas.

The public Space does not publish this app. In the monorepo the route, when the project is enabled, is `/yellow-mirror`.

## What it does

- **Headless browser**: the server loads sites with Playwright.
- **WebRTC / WebSocket streaming**: the picture is sent to the user at a high frame rate, through a CDP screencast.
- **Input sync**: the user's mouse, keyboard, and scroll are captured and sent to the remote browser.
- **Isolation**: the remote page's code does not run on the client machine.

## How it starts

1. **Inside the hub**: mounted into the shared app.
2. **Standalone web server**: `python main.py --web`.

Chromium has to be installed through Playwright. On Linux a virtual display, Xvfb, is also required.
