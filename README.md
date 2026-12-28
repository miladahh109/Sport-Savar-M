# SPORT SAVAR M – Iranian Car Simulator (Upgraded)

Professional mobile-first 3D driving simulator built with **Three.js**.

## Features

- **Main Menu** → Garage / Inspection → Driving → Open World
- **5 Iranian cars** with individual procedural body proportions:
  - پیکان (Peykan)
  - سایپا پراید ۱۳۱ (Pride)
  - پژو ۴۰۵ (Peugeot 405)
  - سمند LX (Samand)
  - تیبا ۲ (Tiba)
- 360° touch inspection + zoom
- Independent pedestrian system (exit / walk / re-enter)
- Fuel consumption, reverse, steering, suspension bob
- Wet road patches, procedural asphalt & dirt, sunset lighting
- ACES tone mapping, soft shadows, fog
- Mobile-optimized touch controls with iPhone Safari fixes
- Repair shop (refuel + repair)
- Settings (sound, shadows, quality)
- Works on GitHub Pages

## Important note about car models

The five cars use **distinct procedural meshes** (different length, height, cabin shape, hatch vs sedan proportions, unique paint).  
They are **not** licensed manufacturer GLB models.

For a production release you should replace the procedural bodies with proper GLB assets (e.g. from Sketchfab under CC license or your own models).  
The current system is designed so you only need to swap the mesh inside `buildCar()`.

## How to run locally

1. Put `index.html` and `game.js` in the same folder.
2. Serve with any static server (required because of ES modules):

```bash
npx serve .
# or
python -m http.server 8080
```

3. Open the URL on your phone or desktop.

## Deploy to GitHub Pages

1. Create a repository (or use existing `Sport-Savar-M`).
2. Upload / push `index.html` and `game.js` to the **root** of the repository (or to the `docs` / `gh-pages` branch).
3. In repository Settings → Pages → Source: Deploy from branch → choose the branch that contains the files.
4. Wait 1–2 minutes. Your game will be live at:
   `https://<username>.github.io/<repo-name>/`

## Controls

| Action          | Touch          | Keyboard      |
|-----------------|----------------|---------------|
| Accelerate      | گاز            | W / ↑ / Space |
| Brake / Reverse | ترمز           | S / ↓         |
| Steer           | ◀ ▶            | A D / ← →     |
| Exit vehicle    | پیاده‌شدن      | —             |
| Enter vehicle   | سوارشدن        | —             |
| Garage          | تعمیرگاه       | —             |

## Technical notes

- Three.js r160 loaded from jsDelivr (internet required).
- Pointer Events + `preventDefault` + `touch-action: none` + pointer capture for iOS Safari.
- Target 30–60 FPS on modern phones. Use Settings → Quality → Low on older devices.
- Compatible with future Android WebView / Capacitor / Cordova APK wrapper.

## Changelog (this upgrade)

- Fixed pedestrian moving with the car (complete transform independence).
- Individual body proportions for all five cars.
- Added Main Menu, Settings, proper Garage flow.
- Reverse gear, better steering curve, simple suspension.
- Wet reflective road patches.
- Stronger iPhone text-selection / context-menu prevention.
- Engine sound (Web Audio).
- Performance quality toggle.

---

Made for Iranian mobile players. Enjoy the road.
