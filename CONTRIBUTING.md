# Contributing to FPI Icons

Thank you for helping improve **FPI Icons**!

## Design Rules (v1 Fill Style)

All v1 icons follow the monochrome solid-fill standard documented in [docs/DESIGN_SPEC.md](./docs/DESIGN_SPEC.md):

- **Canvas**: `viewBox="0 0 32 32"`, centered visually within a 2px–3px safe padding.
- **Monochrome**: `fill="currentColor"` on `<svg>`; zero hardcoded hex/rgb colors, zero `stroke` attributes, zero `<filter>` or `<mask>`.
- **Cutouts**: Use `fill-rule="evenodd"` / `clip-rule="evenodd"` or merged compound paths for negative-space cutouts.
- **Naming**: Idiomatic lowercase `kebab-case` (`icons/fill/<slug>.svg`) starting with a letter (`a-z`).

## Local Workflow

```bash
npm install
npm run validate
npm run build
npm test
npm run preview:sheet
npm run site:dev
```

## Adding or Updating an Icon

1. Add the normalized SVG to `icons/fill/<slug>.svg`.
2. Add or update its entry in `metadata/icons.json` (with `slug`, `componentName`, `zh`, `en`, `category`, `sets`, `keywords`, `styles: ["fill"]`).
3. Run `npm run validate && npm run build && npm test`.
4. Open `npm run preview:sheet` output (`tools/preview-sheet.html`) to inspect the icon at `16px`, `24px`, and `32px` on light and dark backgrounds.
