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

---

# FPI Icons Design Specification (v2 — Monochrome Line / Stroke)

This section defines the canonical visual and engineering rules for **FPI Icons (`line` style)** in `icons/line/*.svg`.

## 1. Root SVG Contract & Stroke Weight

- Root `<svg>` MUST declare:
  ```xml
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
  ```
- **Default Stroke Width**: `2.5` units on the `32 × 32` coordinate grid (renders at ~`1.88px` when scaled to `24px × 24px`), optically balanced with FPI `fill` icons. Framework components expose a `strokeWidth` prop (`default: 2.5`) so consumers can customize stroke weight at runtime.
- **Line Caps & Joins**: `stroke-linecap="round"` and `stroke-linejoin="round"` on the root `<svg>`.
- **Centerline Safe Area**: Primary outer strokes keep centerlines within **`[3.25, 28.75]`** (`24px–28px` painted outer bounds, `>= 2px` visual margin from the `32 × 32` canvas edges), optically centered around `(16, 16)`.

## 2. Monochrome & Runtime-Stroke Integrity

- Child vector primitives (`<path>`, `<circle>`, `<rect>`, `<line>`, `<polyline>`, `<polygon>`, `<ellipse>`) inherit `fill="none"` and `stroke="currentColor"` from the root `<svg>`.
- Small accent dots (such as fog/haze/moisture dots) MUST be encoded as zero-length horizontal strokes with round caps (e.g. `<path d="M16 12h.01" />`) rather than filled circles so dots scale proportionally with `strokeWidth`.
- **Forbidden**: hard-coded colors (`#...`, `rgb(...)`), `fill="currentColor"` on root `<svg>`, `<mask>`, `<clipPath>`, `<style>`, `<script>`, `<image>`, and `id="..."` attributes.

## 3. Translation Guidelines (Fill → Line)

- **Preserve Metaphor & Composition**: Each `line` icon must retain the exact subject, viewing angle, and landmark proportions of its `fill` counterpart so switching between Fill and Line never shifts mental recognition.
- **Clean Structural Strokes**: Deconstruct solid silhouettes into crisp single-line outlines (`1–5` primary primitives preferred), simplifying sub-pixel fill cutouts into legible interior line marks sized for `16px–32px`.
- **Metadata & Packages**: Icons that have a `line` version declare `"styles": ["fill", "line"]` in `metadata/icons.json` and are emitted under the `/line` package subpaths (`fpi-icons-react/line`, `fpi-icons-vue/line`, `fpi-icons/line`, `fpi-icons-static/svg/line/*`).

