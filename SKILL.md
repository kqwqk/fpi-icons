---
name: fpi-icons
description: Use FPI Icons (420 monochrome 32x32 solid-fill icons) in React/Vue/JS/SVG projects via the machine-readable catalog, or author new style-consistent FPI Fill icons validated by the monorepo toolchain.
---

# FPI Icons Agent Skill

**FPI Icons** is an open-source (MIT) monochrome solid-fill icon library (`viewBox="0 0 32 32"`, `fill="currentColor"`, static / non-animated in v1) built for admin dashboards, environmental monitoring, hydrology, air quality, GIS mapping, and smart city interfaces.

---

## Workflow 1: Finding & Using Existing Icons in a Project

1. **Install the package matching the target project**:
   - React 18/19: `npm i fpi-icons-react`
   - Vue 3: `npm i fpi-icons-vue`
   - Vanilla JS / Web Component (`<fpi-icon>`): `npm i fpi-icons`
   - Static SVGs: `npm i fpi-icons-static`
2. **Search the catalog**:
   - Read `metadata/icons.json` (in repo) or `site/public/data/index.json` (or deployed `/data/index.json`) and match against `zh`, `en`, `slug`, `componentName`, `category`, `sets`, and `keywords`.
3. **Render with `currentColor`**:
   - React: `import { Aquaculture } from "fpi-icons-react"; <Aquaculture size={24} className="text-sky-600" />`
   - Vue 3: `import { Aquaculture } from "fpi-icons-vue"; <Aquaculture :size="24" />`
   - Web Component: `<fpi-icon name="aquaculture" size="24"></fpi-icon>`
   - Pass `title="..."` for standalone informative icons; omit `title` for decorative icons next to text (`aria-hidden="true"` is added automatically).

---

## Workflow 2: Authoring a New FPI Fill Icon

When a needed icon does not exist in `metadata/icons.json`:

1. **Follow [docs/DESIGN_SPEC.md](./docs/DESIGN_SPEC.md) strictly**:
   - Canvas: `xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor"`.
   - Keep active silhouette inside `2px–3px` outer padding (`~26×26` to `28×28` visual footprint).
   - Pure solid fill only: NO `stroke`, NO hardcoded hex/rgb colors, NO `<mask>`, NO `<clipPath>`, NO `<style>`, NO `id`, NO animations.
   - Use `fill-rule="evenodd"` for negative-space cutouts instead of white shapes.
2. **Save & register**:
   - Save SVG to `icons/fill/<slug>.svg` (`kebab-case`, starts with `a-z`).
   - Add entry to `metadata/icons.json` (and relevant `sets` in `metadata/sets.json`).
3. **Validate, audit & inspect**:
   ```bash
   npm run validate
   npm run audit
   npm run build
   npm test
   npm run preview:sheet
   ```
   Open `tools/preview-sheet.html` to visually verify `16px / 24px / 32px` legibility on light and dark backgrounds.
