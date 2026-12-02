import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FILL_DIR = path.join(ROOT, 'icons', 'fill');
const LINE_DIR = path.join(ROOT, 'icons', 'line');
const META_DIR = path.join(ROOT, 'metadata');

function fail(errors) {
  console.error(`\nValidation failed with ${errors.length} error(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

function main() {
  const errors = [];

  const categories = JSON.parse(fs.readFileSync(path.join(META_DIR, 'categories.json'), 'utf8'));
  const sets = JSON.parse(fs.readFileSync(path.join(META_DIR, 'sets.json'), 'utf8'));
  const icons = JSON.parse(fs.readFileSync(path.join(META_DIR, 'icons.json'), 'utf8'));

  const categoryIds = new Set(categories.map((c) => c.id));
  const setIds = new Set(sets.map((s) => s.id));
  const seenSlugs = new Set();
  const seenComponents = new Set();
  const expectedLineSlugs = new Set();

  for (const icon of icons) {
    if (!/^[a-z][a-z0-9-]*$/.test(icon.slug)) {
      errors.push(`Invalid slug "${icon.slug}"`);
    }
    if (seenSlugs.has(icon.slug)) {
      errors.push(`Duplicate slug "${icon.slug}"`);
    }
    seenSlugs.add(icon.slug);

    if (!/^[A-Z][A-Za-z0-9]*$/.test(icon.componentName)) {
      errors.push(`Invalid componentName "${icon.componentName}" for "${icon.slug}"`);
    }
    if (seenComponents.has(icon.componentName)) {
      errors.push(`Duplicate componentName "${icon.componentName}"`);
    }
    seenComponents.add(icon.componentName);

    if (!icon.zh || !icon.en) {
      errors.push(`Missing zh/en title for "${icon.slug}"`);
    }
    if (!categoryIds.has(icon.category)) {
      errors.push(`Unknown category "${icon.category}" on "${icon.slug}"`);
    }
    if (!Array.isArray(icon.sets)) {
      errors.push(`Invalid sets array on "${icon.slug}"`);
    } else {
      for (const sid of icon.sets) {
        if (!setIds.has(sid)) {
          errors.push(`Unknown set "${sid}" on "${icon.slug}"`);
        }
      }
    }
    if (!Array.isArray(icon.keywords) || icon.keywords.length === 0) {
      errors.push(`Missing keywords on "${icon.slug}"`);
    }
    if (!Array.isArray(icon.styles) || !icon.styles.includes('fill')) {
      errors.push(`Invalid styles on "${icon.slug}"`);
    } else if (icon.styles.includes('line')) {
      expectedLineSlugs.add(icon.slug);
    }
  }

  for (const s of sets) {
    for (const slug of s.icons) {
      if (!seenSlugs.has(slug)) {
        errors.push(`Set "${s.id}" references unknown icon "${slug}"`);
      }
    }
  }

  if (!fs.existsSync(FILL_DIR)) {
    errors.push(`Missing directory: ${FILL_DIR}`);
  } else {
    const svgFiles = fs.readdirSync(FILL_DIR).filter((f) => f.endsWith('.svg')).sort();
    const svgSlugs = new Set(svgFiles.map((f) => f.slice(0, -4)));

    for (const slug of seenSlugs) {
      if (!svgSlugs.has(slug)) {
        errors.push(`Missing fill SVG file for metadata icon "${slug}"`);
      }
    }
    for (const slug of svgSlugs) {
      if (!seenSlugs.has(slug)) {
        errors.push(`Orphan SVG file "icons/fill/${slug}.svg" not in metadata/icons.json`);
      }
    }

    for (const file of svgFiles) {
      const content = fs.readFileSync(path.join(FILL_DIR, file), 'utf8');
      if (!content.includes('xmlns="http://www.w3.org/2000/svg"')) {
        errors.push(`fill/${file}: missing canonical xmlns`);
      }
      if (!content.includes('viewBox="0 0 32 32"')) {
        errors.push(`fill/${file}: viewBox must be "0 0 32 32"`);
      }
      if (!content.includes('fill="currentColor"')) {
        errors.push(`fill/${file}: root <svg> must have fill="currentColor"`);
      }
      if (/\bstroke=/i.test(content)) {
        errors.push(`fill/${file}: forbidden stroke attribute`);
      }
      if (/\bid=/i.test(content)) {
        errors.push(`fill/${file}: forbidden id attribute`);
      }
      if (/<(mask|clipPath|style|script|image)\b/i.test(content)) {
        errors.push(`fill/${file}: forbidden element (<mask>/<clipPath>/<style>/<script>/<image>)`);
      }
      if (/#[0-9a-f]{3,8}|rgb\(/i.test(content)) {
        errors.push(`fill/${file}: hardcoded color detected`);
      }
      if (!/<(path|circle|rect|polygon|polyline|ellipse)\b/i.test(content)) {
        errors.push(`fill/${file}: missing vector geometry`);
      }
    }
  }

  if (expectedLineSlugs.size > 0 || fs.existsSync(LINE_DIR)) {
    if (!fs.existsSync(LINE_DIR)) {
      errors.push(`Missing directory: ${LINE_DIR}`);
    } else {
      const lineFiles = fs.readdirSync(LINE_DIR).filter((f) => f.endsWith('.svg')).sort();
      const lineSlugs = new Set(lineFiles.map((f) => f.slice(0, -4)));

      for (const slug of expectedLineSlugs) {
        if (!lineSlugs.has(slug)) {
          errors.push(`Missing line SVG file for metadata icon "${slug}"`);
        }
      }
      for (const slug of lineSlugs) {
        if (!expectedLineSlugs.has(slug)) {
          errors.push(`Orphan SVG file "icons/line/${slug}.svg" not declared with "line" in metadata/icons.json`);
        }
      }

      let fillReusedLineCount = 0;
      for (const file of lineFiles) {
        const content = fs.readFileSync(path.join(LINE_DIR, file), 'utf8');
        const isFillReuse = content.includes('fill="currentColor"') && !/\bstroke=/i.test(content);
        if (isFillReuse) {
          fillReusedLineCount++;
          const fillPath = path.join(FILL_DIR, file);
          if (!fs.existsSync(fillPath) || fs.readFileSync(fillPath, 'utf8') !== content) {
            errors.push(`line/${file}: fill-reused glyph must match fill/${file} verbatim`);
          }
          if (!content.includes('xmlns="http://www.w3.org/2000/svg"')) {
            errors.push(`line/${file}: missing canonical xmlns`);
          }
          if (!content.includes('viewBox="0 0 32 32"')) {
            errors.push(`line/${file}: viewBox must be "0 0 32 32"`);
          }
          if (/\bid=/i.test(content)) {
            errors.push(`line/${file}: forbidden id attribute`);
          }
          if (/<(mask|clipPath|style|script|image)\b/i.test(content)) {
            errors.push(`line/${file}: forbidden element (<mask>/<clipPath>/<style>/<script>/<image>)`);
          }
          if (/#[0-9a-f]{3,8}|rgb\(/i.test(content)) {
            errors.push(`line/${file}: hardcoded color detected`);
          }
          if (!/<(path|circle|rect|polygon|polyline|ellipse)\b/i.test(content)) {
            errors.push(`line/${file}: missing vector geometry`);
          }
          continue;
        }
        if (!content.includes('xmlns="http://www.w3.org/2000/svg"')) {
          errors.push(`line/${file}: missing canonical xmlns`);
        }
        if (!content.includes('viewBox="0 0 32 32"')) {
          errors.push(`line/${file}: viewBox must be "0 0 32 32"`);
        }
        if (!content.includes('fill="none"')) {
          errors.push(`line/${file}: root <svg> must have fill="none"`);
        }
        if (!content.includes('stroke="currentColor"')) {
          errors.push(`line/${file}: root <svg> must have stroke="currentColor"`);
        }
        if (!content.includes('stroke-width="2.5"')) {
          errors.push(`line/${file}: root <svg> must have stroke-width="2.5"`);
        }
        if (!content.includes('stroke-linecap="round"')) {
          errors.push(`line/${file}: root <svg> must have stroke-linecap="round"`);
        }
        if (!content.includes('stroke-linejoin="round"')) {
          errors.push(`line/${file}: root <svg> must have stroke-linejoin="round"`);
        }
        if (/\bid=/i.test(content)) {
          errors.push(`line/${file}: forbidden id attribute`);
        }
        if (/<(mask|clipPath|style|script|image)\b/i.test(content)) {
          errors.push(`line/${file}: forbidden element (<mask>/<clipPath>/<style>/<script>/<image>)`);
        }
        if (/#[0-9a-f]{3,8}|rgb\(/i.test(content)) {
          errors.push(`line/${file}: hardcoded color detected`);
        }
        if (!/<(path|circle|rect|line|polyline|polygon|ellipse)\b/i.test(content)) {
          errors.push(`line/${file}: missing vector geometry`);
        }
        const strippedBody = content
          .replace(/^[\s\S]*?<svg[^>]*>/i, '')
          .replace(/<\/svg>\s*$/i, '')
          .replace(/<[a-zA-Z0-9]+\b[^>]*\/>/g, '')
          .trim();
        if (strippedBody.length > 0) {
          errors.push(`line/${file}: unexpected bare text or unclosed nodes: ${strippedBody.slice(0, 60)}`);
        }
      }
      if (errors.length === 0) {
        const strokeCount = lineFiles.length - fillReusedLineCount;
        console.log(
          `Validation passed: ${icons.length} fill icons, ${expectedLineSlugs.size} line icons (${strokeCount} stroke, ${fillReusedLineCount} fill-reused), ${categories.length} categories, ${sets.length} sets (0 errors).`,
        );
        return;
      }
    }
  }

  if (errors.length > 0) {
    fail(errors);
  }

  console.log(
    `Validation passed: ${icons.length} fill icons, ${expectedLineSlugs.size} line icons, ${categories.length} categories, ${sets.length} sets (0 errors).`,
  );
}

main();
