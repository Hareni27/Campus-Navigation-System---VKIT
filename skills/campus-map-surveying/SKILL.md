---
name: campus-map-surveying
description: Calibrate VKIT campus survey plans against GPS coordinates, bake OpenStreetMap surroundings, and validate graph routing and building-safe shortcuts.
---

# VKIT Campus Map Surveying & Graph Calibration

Use this skill when updating building footprints, survey calibration (`mpp`, `rot`, `geo`), path edges/shortcuts, or surrounding OpenStreetMap geometry in `js/data.js`.

## Key Files
- `assets/plan.jpg`: Architectural survey plan of VKIT campus.
- `js/data.js`: Holds `window.VKIT_DATA` (`mpp`, `rot`, `geo`, `boundary`, `school`, `roadOut`, `buildings`, `nodes`, `edges`, `foot`, `photos`, `surroundings`).
- `js/app.js`: Holds `PL` (place metadata), `SHORT` (map labels), `toPlan(la, lo)`, and `route(from, toNode)`.
- `js/Maps.js`: Holds `toLatLng(p)` (exact inverse of `toPlan`).

## Workflow
1. **Verify Coordinate Transform**: Ensure `toPlan(la, lo)` in `js/app.js` and `toLatLng(p)` in `js/Maps.js` share the exact inverse affine constants (`D.geo`, origin `12.856, 77.455`). Round-trip error must stay `< 1e-6 px`.
2. **Validate Graph Integrity**:
   - All `PL[].node` values must exist in `D.nodes`.
   - All `D.edges` must form a single connected component (`71+` nodes, `0` self-loops or duplicates).
   - Every `D.foot` string (`"a-b"`) must match an exact `[a, b]` orientation in `D.edges`.
   - New shortcuts added to `D.edges` must not intersect any building polygon in `D.buildings`.
3. **Bake Surroundings (Never Rely Solely on Live Overpass)**:
   - Public Overpass API rate-limits shared client IPs. Keep `D.surroundings` (`blds`, `roads`, `lands`) pre-baked inside `js/data.js` for instant 2D and 3D rendering beyond the campus boundary.
4. **Sync Place Catalog**: Whenever adding or renaming buildings or places, keep `PL` (`js/app.js`), `D.photos` (`js/data.js`), and `PLACES` (`netlify/functions/luna.mjs`) synchronized.
