# Chronos — a cinematic 3D clock

A premium analog clock that runs entirely in the browser: glass dial, gold hands,
a light reflection that follows your cursor, drifting particles, and a day/night
theme that changes with the real time.

**Live:** https://bshubham13.github.io/Clock/

## What it does

- Real-time analog clock with smooth sweeping hands (updated every frame)
- Digital time with AM/PM, full date, and a Day/Night indicator
- 3D tilt toward the pointer — layered glass dial with soft shadows and parallax
- Moving specular highlight that follows the mouse across the glass
- Dark luxury background: drifting gradient orbs and floating gold dust
- Day theme between 06:00 and 18:00, night theme otherwise
- Fully responsive, respects prefers-reduced-motion, pauses when the tab is hidden

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Structure: backdrop, canvas, dial, hands, readout |
| `style.css` | Tokens, glass layers, 3D depth, theme palettes, responsive rules |
| `script.js` | Time logic, dial build, tilt/sheen, particles, theme switch |

Plain HTML, CSS and JavaScript — no build tools, no dependencies. Serve the folder
or push to GitHub Pages and it just runs.

## Notes

- Time and theme come from the visitor's own device clock.
- Fonts (Cormorant Garamond, Manrope) load from Google Fonts with system fallbacks.
