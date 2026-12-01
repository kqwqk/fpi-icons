# FPI Icons Design Specification (v1 — Monochrome Fill)

This document defines the canonical visual and engineering rules for **FPI Icons v1 (`fill` style)**. Every icon in `icons/fill/*.svg` must conform to this specification.

## 1. Canvas, Safe Area & Alignment Guardrails

- **ViewBox**: `viewBox="0 0 32 32"` (32 × 32 user units).
- **Safe Area / Keylines**:
  - Standard silhouette max dimension: **`24px – 28px`** (`minMargin >= 1.5px` on all four edges; `27px` target for compact shapes, `28px` for wide/tall aspect ratios `>= 1.35`, and `21px–23px` for compact UI symbols like `stop`, `plus`, `minus`, `close`, `chevron-down`).
  - No edge-touching (`minMargin < 1.5px`) or oversized (`maxDim > 29px`) shapes.
  - Bounding-box center offset `<= 1.5px` from `(16, 16)` (except optically right-shifted triangles like `play`).
- **Default Render Size**: Framework components (`fpi-icons-react`, `fpi-icons-vue`, `<fpi-icon>`) default to `24px × 24px` while preserving the `32 × 32` coordinate grid.

## 2. Monochrome `currentColor` Constraint

- Root `<svg>` MUST declare:
  ```xml
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor">
  ```
- Child vector elements (`<path>`, `<circle>`, `<rect>`, `<polygon>`) MUST inherit `fill` from `<svg>` (never hardcode `#000000`, `black`, `rgb(...)`, or palette hex colors).
- **Zero Strokes**: v1 Fill icons are pure solid silhouettes; `stroke` attributes are forbidden.
- **Zero Effects / Masks**: No `<mask>`, `<clipPath>`, `<filter>`, `<linearGradient>`, `<style>`, `<script>`, `<image>`, or `id="..."` attributes.

## 3. Silhouette, Corners & Negative-Space Cutouts

- **Visual Weight**: Bold, legible solid-fill silhouettes designed for admin dashboards, map markers, and environmental telemetry UIs.
- **Corners**: Softened outer corners and rounded terminals consistent with the core FPI Admin Template glyph family.
- **Cutouts (`evenodd`)**: Internal negative-space holes (e.g., `waste-sorting`, `aquaculture`, `database`, `shield-check`, `alert-triangle`) MUST use `fill-rule="evenodd"` (or explicit opposite subpath winding) rather than white overlay shapes (`fill="#fff"`), ensuring crisp transparency on any light, dark, or colored background.

## 4. Naming & Metadata Rules

- **Slug (`icons/fill/<slug>.svg`)**: Lowercase idiomatic English `kebab-case` matching `/^[a-z][a-z0-9-]*$/` (no leading digits, e.g., `mode-2d`, `mode-3d`, `vocs`).
- **Component Name (`componentName`)**: Deterministic `PascalCase` identifier derived from `slug` (e.g., `WasteSorting`, `Aquaculture`, `StationNational`).
- **Metadata (`metadata/icons.json`)**: Every icon must have a valid `category` (from `metadata/categories.json`), applicable `sets` (from `metadata/sets.json`), Chinese title (`zh`), English title (`en`), bilingual `keywords`, and `styles: ["fill"]`.

## 5. Verification Checklist

Before committing any new or edited icon:

1. `npm run validate` passes with 0 errors.
2. `npm run audit` passes with 0 geometric margin, size, or centering errors.
3. `npm run build && npm test` passes with 100% package export parity.
4. `npm run preview:sheet` renders cleanly at `16px`, `24px`, and `32px` on both light and dark surfaces with no filled-in cutouts or clipped edges.
