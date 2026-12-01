import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { measureSvgGeometry } from './svg-geometry.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FILL_DIR = path.join(ROOT, 'icons', 'fill');
const META_PATH = path.join(ROOT, 'metadata', 'icons.json');

// Icons whose optical triangle centroid sits right of their geometric bounding box center
const OPTICAL_CENTER_WHITELIST = new Set(['play']);

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function summarize(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return {
    min: s[0],
    p10: percentile(s, 10),
    med: percentile(s, 50),
    p90: percentile(s, 90),
    max: s[s.length - 1],
  };
}

function fmt(stats) {
  return `min=${stats.min.toFixed(2)}, p10=${stats.p10.toFixed(2)}, med=${stats.med.toFixed(2)}, p90=${stats.p90.toFixed(2)}, max=${stats.max.toFixed(2)}`;
}

function main() {
  const icons = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));
  const failures = [];
  const highComplexity = [];

  const maxDims = [];
  const minMargins = [];
  const bboxOffsets = [];
  const cmdCounts = [];

  for (const icon of icons) {
    const filePath = path.join(FILL_DIR, `${icon.slug}.svg`);
    const svg = fs.readFileSync(filePath, 'utf8');

    if (/\btransform=/i.test(svg)) {
      failures.push(`${icon.slug}.svg: unbaked transform= attribute present`);
    }

    const geom = measureSvgGeometry(svg);
    if (!geom) {
      failures.push(`${icon.slug}.svg: failed to measure geometry`);
      continue;
    }

    maxDims.push(geom.maxDim);
    minMargins.push(geom.minMargin);
    bboxOffsets.push(geom.bboxOffset);
    cmdCounts.push(geom.cmdCount);

    if (geom.minMargin < 1.49) {
      failures.push(
        `${icon.slug}.svg (${icon.zh}): minMargin=${geom.minMargin.toFixed(2)}px < 1.50px (dim=${geom.width.toFixed(2)}x${geom.height.toFixed(2)})`,
      );
    }
    if (geom.maxDim < 20.0 || geom.maxDim > 29.01) {
      failures.push(
        `${icon.slug}.svg (${icon.zh}): maxDim=${geom.maxDim.toFixed(2)}px outside [20.0, 29.0]`,
      );
    }
    if (!OPTICAL_CENTER_WHITELIST.has(icon.slug) && geom.bboxOffset > 1.5) {
      failures.push(
        `${icon.slug}.svg (${icon.zh}): bboxOffset=${geom.bboxOffset.toFixed(2)}px > 1.50px`,
      );
    }
    if (geom.cmdCount > 120) {
      highComplexity.push({ slug: icon.slug, zh: icon.zh, cmds: geom.cmdCount });
    }
  }

  console.log(`Audited ${icons.length} fill icons:`);
  console.log(`  maxDim (px):     ${fmt(summarize(maxDims))}`);
  console.log(`  minMargin (px):  ${fmt(summarize(minMargins))}`);
  console.log(`  bboxOffset (px): ${fmt(summarize(bboxOffsets))}`);
  console.log(`  cmdCount:        ${fmt(summarize(cmdCounts))}`);
  if (highComplexity.length > 0) {
    console.log(
      `  Note (Batch 2 tracking): ${highComplexity.length} high-complexity icons (>120 path cmds).`,
    );
  }

  if (failures.length > 0) {
    console.error(`\nGeometry audit failed with ${failures.length} error(s):`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
  }

  console.log(`Geometry audit passed (${icons.length} icons, 0 errors).`);
}

main();
