# BenchCalc

Offline-first engineering PWA built for mobile (Pixel 9 Pro) use in R&D and manufacturing.

## Features (v1)
- **Dashboard-first launcher** with instant search (matches tools, keywords, and unit symbols), pinned favorites, and recent tools.
- **6 Independent Unit Converters:** Length (with nearest shop fraction), Area, Volume, Pressure & Vacuum (with ±1 atm gauge/abs shift), Volumetric Flow, and Mass Flow.
  - Live list of all units below a single math-capable input + unit dropdown.
  - Configurable favorite units per converter (star any unit to pin it to the top).
  - Swap button (swap unit or swap target value directly into the input) & tap-to-copy.
- **Inline Math & Standalone Scientific Calculator:** Evaluate expressions (`3/8`, `1 3/8`, `12.5*4`, `10k * 4.7u`, `sqrt(3^2+4^2)`) anywhere, plus a dedicated calculator with scrollable tape and `Ans`.
- **Modular Custom Tools:** Starter tools for **Pipe Velocity & Reynolds Number** and **Metric / UNC / UNF Tap & Clearance Drill**.

## Local Development & Verification
```bash
npm install
npm run dev      # Start dev server
npm test         # Run Vitest unit tests
npm run build    # Type-check + build offline-ready PWA into dist/
```

## Deploying to Your Pixel 9 Pro
1. Push this folder to a GitHub repository.
2. **GitHub Pages:** Settings → Pages → Source: GitHub Actions (or deploy `dist/`).
   **Cloudflare Pages:** Connect repo → Build command: `npm run build` → Output directory: `dist`.
3. Open the deployed URL in **Chrome on your Pixel 9 Pro**, tap **⋮ → Add to Home screen → Install**.
4. BenchCalc caches all assets locally via its Service Worker and runs 100% offline.

## Adding a New Custom Calculator
1. Add the pure math logic in `src/tools/custom/<toolName>.ts` + unit tests in `src/math/engine.test.ts`.
2. Add the UI component in `src/components/<ToolName>Tool.tsx`.
3. Register the metadata in `src/tools/registry.ts` and render it in `src/App.tsx`.
