import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { optimize } from 'svgo';
import { measureSvgGeometry } from './svg-geometry.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'raw-svg');
const OVERRIDES_DIR = path.join(ROOT, 'icons', 'overrides', 'fill');
const OUT_DIR = path.join(ROOT, 'icons', 'fill');
const META_PATH = path.join(ROOT, 'metadata', 'icons.json');

// Explicit optical max-dimension targets on 32x32 grid for undersized UI/navigation icons
const UNDERSIZED_TARGETS = {
  stop: 22.0,
  pause: 23.0,
  play: 23.0,
  'skip-back': 23.0,
  'skip-forward': 23.0,
  plus: 22.67,
  minus: 22.67,
  close: 22.0,
  'chevron-down': 21.0,
  'enter-arrow': 21.0,
  'more-horizontal': 24.0,
  'arrow-up': 24.0,
  'arrow-down': 24.0,
  filter: 25.33,
  'bar-chart': 25.33,
  refresh: 25.33,
  'cctv-pole': 26.0,
};

function precleanSvg(raw, sourceFile) {
  let svg = raw.trim();

  const vbMatch = svg.match(/viewBox="([^"]+)"/i);
  const viewBox = vbMatch ? vbMatch[1].trim() : '0 0 32 32';

  svg = svg.replace(/<defs>[\s\S]*?<\/defs>/gi, '');
  svg = svg.replace(/<mask[\s\S]*?<\/mask>/gi, '');
  svg = svg.replace(/<g(?:\s+(?:clip-path|mask)="[^"]*")?\s*>/gi, '');
  svg = svg.replace(/<\/g>/gi, '');
  svg = svg.replace(/\s+fill="(?:black|#000|#000000|#040000|#231815)"/gi, '');

  if (viewBox !== '0 0 32 32') {
    const parts = viewBox.split(/\s+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      const [, , w, h] = parts;
      const scale = Math.min(32 / w, 32 / h);
      const tx = (32 - w * scale) / 2;
      const ty = (32 - h * scale) / 2;
      svg = svg.replace(
        /<path\s+/gi,
        `<path transform="translate(${tx.toFixed(4)} ${ty.toFixed(4)}) scale(${scale.toFixed(6)})" `,
      );
    } else {
      throw new Error(`Unsupported viewBox "${viewBox}" in ${sourceFile}`);
    }
  }

  svg = svg.replace(/<svg[^>]*>/i, '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor">');
  return svg;
}

function optimizeSvg(svg, slug) {
  const result = optimize(svg, {
    path: `${slug}.svg`,
    multipass: true,
    plugins: [
      {
        name: 'preset-default',
        params: {
          overrides: {
            removeViewBox: false,
            mergePaths: false,
            convertColors: false,
            removeUnknownsAndDefaults: {
              defaultAttrs: false,
            },
          },
        },
      },
      {
        name: 'convertPathData',
        params: {
          applyTransforms: true,
          floatPrecision: 3,
        },
      },
      {
        name: 'removeAttrs',
        params: {
          attrs: ['id', 'data-name', 'width', 'height'],
        },
      },
    ],
  });

  const out = result.data.trim();
  const inner = out
    .replace(/^<svg[^>]*>/i, '')
    .replace(/<\/svg>$/i, '')
    .trim();

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="currentColor">${inner}</svg>\n`;
}

function applyOpticalAlignment(svg, slug) {
  const geom = measureSvgGeometry(svg);
  if (!geom) return { svg, action: null };

  let scale = 1.0;
  let needCenter = false;
  let pivotX = geom.bboxCx;
  let pivotY = geom.bboxCy;
  let action = null;

  if (Object.prototype.hasOwnProperty.call(UNDERSIZED_TARGETS, slug)) {
    const targetDim = UNDERSIZED_TARGETS[slug];
    scale = targetDim / geom.maxDim;
    if (slug === 'play') {
      // Preserve optical right-shift of the play triangle by scaling around canvas center
      pivotX = 16.0;
      pivotY = 16.0;
      needCenter = false;
    } else {
      needCenter = true;
    }
    action = `upsize(${geom.maxDim.toFixed(1)}->${targetDim})`;
  } else {
    if (geom.bboxOffset > 1.0) {
      needCenter = true;
      action = `center(off=${geom.bboxOffset.toFixed(2)})`;
    }

    const projectedMinMargin = needCenter ? 16.0 - geom.maxDim / 2.0 : geom.minMargin;
    if (projectedMinMargin < 1.5 || geom.maxDim > 29.0) {
      const aspect = Math.max(geom.width / geom.height, geom.height / geom.width);
      const targetDim = aspect >= 1.35 ? 28.0 : 27.0;
      scale = targetDim / geom.maxDim;
      needCenter = true;
      action = action
        ? `${action}+fit(${geom.maxDim.toFixed(1)}->${targetDim})`
        : `fit(${geom.maxDim.toFixed(1)}->${targetDim})`;
    }
  }

  if (scale === 1.0 && !needCenter) {
    return { svg, action: null };
  }

  const tx = 16.0 - pivotX * scale;
  const ty = 16.0 - pivotY * scale;
  const transformAttr = `transform="translate(${tx.toFixed(4)} ${ty.toFixed(4)}) scale(${scale.toFixed(6)})"`;
  const transformed = svg.replace(/<path\s+/gi, `<path ${transformAttr} `);
  return { svg: optimizeSvg(transformed, slug), action };
}

function main() {
  if (!fs.existsSync(RAW_DIR)) {
    console.error(`Missing raw-svg directory: ${RAW_DIR}`);
    process.exit(1);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const icons = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));
  const expectedSlugs = new Set(icons.map((i) => i.slug));

  for (const file of fs.readdirSync(OUT_DIR)) {
    if (file.endsWith('.svg') && !expectedSlugs.has(file.slice(0, -4))) {
      fs.unlinkSync(path.join(OUT_DIR, file));
    }
  }

  let processed = 0;
  let alignedCount = 0;
  const anomalies = [];

  for (const icon of icons) {
    const overridePath = path.join(OVERRIDES_DIR, `${icon.slug}.svg`);
    const isOverride = fs.existsSync(overridePath);
    const srcPath = isOverride ? overridePath : path.join(RAW_DIR, icon.sourceFile);
    if (!fs.existsSync(srcPath)) {
      anomalies.push(`Missing source file: ${icon.sourceFile} (slug=${icon.slug})`);
      continue;
    }

    const raw = fs.readFileSync(srcPath, 'utf8');
    const pre = precleanSvg(raw, isOverride ? `overrides/${icon.slug}.svg` : icon.sourceFile);
    const baseNormalized = optimizeSvg(pre, icon.slug);
    const { svg: finalSvg, action } = isOverride
      ? { svg: baseNormalized, action: 'override' }
      : applyOpticalAlignment(baseNormalized, icon.slug);
    if (action) alignedCount += 1;

    if (/\bstroke=|\btransform=|<mask|<clipPath|<style|<script|#[0-9a-f]{3,8}/i.test(finalSvg)) {
      anomalies.push(`Post-normalization anomaly in ${icon.slug}.svg: ${finalSvg.slice(0, 180)}`);
    }
    if (!/<(path|circle|rect|polygon|polyline|ellipse)\b/i.test(finalSvg)) {
      anomalies.push(`Empty vector geometry in ${icon.slug}.svg`);
    }

    fs.writeFileSync(path.join(OUT_DIR, `${icon.slug}.svg`), finalSvg, 'utf8');
    processed += 1;
  }

  if (anomalies.length > 0) {
    console.error('Normalization anomalies detected:');
    for (const a of anomalies) console.error(' -', a);
    process.exit(1);
  }

  console.log(
    `Normalized ${processed} SVGs into icons/fill/ (${alignedCount} optically aligned) with 0 anomalies.`,
  );
}

main();
