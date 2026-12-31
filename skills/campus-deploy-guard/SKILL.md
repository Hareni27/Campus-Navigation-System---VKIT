---
name: campus-deploy-guard
description: Build production dist/ bundles without exposing source code, test scripts, or secrets, and verify case-sensitive paths and GitHub sync before deployment.
---

# Campus Deploy Guard

Use this skill before deploying to Netlify or pushing changes to GitHub.

## Build & Code-Protection Rules
1. Run `node build.mjs` to generate `dist/`:
   - Bundles and strips comments/whitespace from `js/data.js`, `js/app.js`, and `js/Maps.js` into `dist/bundle.<hash>.js`.
   - Bundles and minifies `css/style.css` and `css/theme.css` into `dist/bundle.<hash>.css`.
   - Minifies `index.html` and `intro.html` and copies `assets/`.
   - **Never** publish raw `js/`, `css/`, `skills/`, `test-luna.mjs`, `.env`, `.netlify/`, or `.agents/` inside `dist/`.
2. `netlify.toml` must keep `publish = "dist"` and `functions = "netlify/functions"` so source files are not served statically and `GEMINI_API_KEY` stays server-side.

## Pre-Deploy Verification
- Confirm exact case-sensitive asset references (`js/Maps.js`, all `assets/photos/*.jpg` filenames) so Linux/Netlify CDNs never return `404`.
- Confirm all campus photos have no embedded "GPS Map Camera" overlays or EXIF GPS tags.
- Confirm `git status` shows `.env`, `.netlify/`, and `dist/` are ignored by `.gitignore`.
- Run headless Chrome against the built `dist/` bundle to verify 0 console errors across 2D, 3D, Satellite, Photos, and Luna.
