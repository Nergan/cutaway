# Snake

**[English](README.md)** · **[Русский](README.ru.md)**

**Snake** is the classic snake game in a neon look, with particles, animation, and a layout that fits the screen. **FastAPI** only serves the static files. The game itself is **JavaScript**: logic, drawing, and effects.

## Stack

- **Backend**: Python 3.8+, FastAPI, only for static files and routes
- **Frontend**:
  - Plain **JavaScript** (ES6), no framework
  - **Canvas API** draws the field, the snake, and the food
  - **Particle animation** on eating, on a level change, and on game over
  - **Bootstrap 5** and **Bootstrap Icons** for the interface and the buttons
  - Custom **CSS3**: neon colours, glow, pulse, and a layout that fits the screen
- **Controls**: `W A S D` or the arrow keys. Russian and English layouts both work, because the game reads `event.code`. On-screen buttons work too
- **Play**:
  - The snake wraps around the edges of the field
  - Three foods: ordinary (green), special (cyan), and bonus (yellow), each worth a different amount
  - The level, and the speed, rise every 5 points
  - An indicator shows the current direction
  - Particles on eating, on a level change, and on game over
  - Full screen

The game runs in the browser. It does not need a heavy backend.

The hub serves it at `/snake`. `GET /snake/api/snake-backgrounds` returns the names of the video backgrounds.
