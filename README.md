# PAC-KIRO

A browser-based Pac-Man clone built with vanilla JavaScript and HTML5 Canvas, featuring the Kiro logo as the player sprite.

![PAC-KIRO](kiro-logo.png)

## Gameplay

- Navigate the maze using arrow keys
- Collect dots (10 pts) and power pellets (50 pts)
- Avoid 4 ghosts with random-walk AI
- 3 lives — lose them all and it's game over
- Clear all dots to win

## Features

- Tile-based 21×23 maze with tunnel wrap
- Persistent high score via localStorage
- Particle effects: movement trail, ghost explosion, power pellet sparkle, confetti on new high score
- Synthesized sound effects via Web Audio API (no external files)
- Retro pixel aesthetic with Kiro purple brand colors

## Controls

| Key | Action |
|-----|--------|
| Arrow keys | Move Kiro |
| Any arrow key | Start / restart game |

## Running Locally

No install or build step required — just open `index.html` in a browser, or serve with any static file server:

```bash
# Python
python -m http.server 8080

# Node
npx serve .
```

Then open `http://localhost:8080`.

## Tech Stack

- Vanilla JavaScript (ES6+)
- HTML5 Canvas API
- Web Audio API
- Zero dependencies
