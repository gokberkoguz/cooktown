# Cooktown

A mobile-first idle restaurant game for YouTube Playables. Plain HTML, Canvas and ES modules: no build step, no image files.

```bash
npm start   # http://localhost:5173
npm test
npm run bundle   # dist/cooktown.zip, the file to upload in the Playables Developer Portal
```

## How it plays

- Customers walk in from the street. The team takes orders, cooks and serves on its own.
- Tap the round arrow on a station to open its card, then tap or hold the price to upgrade.
- Levels 10, 25, 50, 100 and 150 give a star: profit ×2, one gem, and (for the first two) an extra machine.
- The Upgrades menu hires staff, brings in more customers and improves recipes for the current restaurant.
- When every station reaches the target level, renovate: Street Cart → second shop → Food Truck → restaurant → Grand restaurant, then on to the next city.
- Each city has its own cuisine: New York (American), Rome (Italian), Tokyo (Japanese), Mexico City (Mexican), Paris (French), Mumbai (Indian), Istanbul (Turkish). After Istanbul the tour starts again with higher targets.
- Coins and upgrades reset on renovation. Gems, chests, items and power-ups stay.
- Items: Copper Pan, Hourglass and Magic Tandoor each give a 35% chance of instant dishes (no cooking wait); wear all three and every dish is instant.
- Legendary items: Rocket Skates (+300% walking), Double Plate (double servings), Golden Spatula (cooks twice as fast, more tips), Lucky Cat (crowned VIP customers who pay 10×).
- Power-ups (tap the gem counter) are bought with gems and last forever. They scale parabolically: effect and price both grow with level².
- The boss (yellow cap) works automatically. Drag anywhere, or use WASD / arrows, to walk them around yourself. Tap tips to collect them.

## Code

| File | Job |
| --- | --- |
| `src/economy.js` | Numbers, upgrades, renovation, chests, items, save migration (pure functions) |
| `src/layout.js` | Where each restaurant's counter, seats and stations are |
| `src/game.js` | Simulation of customers and workers (no DOM) |
| `src/scene.js`, `src/icons.js`, `src/draw-utils.js` | All drawing |
| `src/render.js` | Camera and frame drawing |
| `src/ui.js` | HUD, station card and menus |
| `src/main.js`, `src/sdk.js`, `src/audio.js` | Boot, input, Playables SDK, sound |

Open `/?dev=1` to get `window.cooktown` (including `cooktown.reset()`). `backup-v2/` is the previous version of the game.
