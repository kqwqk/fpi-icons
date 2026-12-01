import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FILL_DIR = path.join(ROOT, 'icons', 'fill');
const META_DIR = path.join(ROOT, 'metadata');
const PKG_DIR = path.join(ROOT, 'packages');
const SITE_DATA_DIR = path.join(ROOT, 'site', 'public', 'data');

const ROOT_PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = ROOT_PKG.version;

function ensureEmptyDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function parseSvgBody(svgContent) {
  const match = svgContent.match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  if (!match) throw new Error('Invalid SVG markup');
  return match[1].trim();
}

const ATTR_CAMEL = {
  'fill-rule': 'fillRule',
  'clip-rule': 'clipRule',
  'fill-opacity': 'fillOpacity',
};

/**
 * Parse self-closing SVG primitive tags inside <svg>...</svg> into structured
 * [tag, attrs] tuples so React and Vue can render native VNodes without
 * dangerouslySetInnerHTML or innerHTML.
 */
function parseElements(body) {
  const elements = [];
  const tagRegex = /<([a-zA-Z0-9]+)\s*([^>]*?)\s*\/>/g;
  let match;
  while ((match = tagRegex.exec(body)) !== null) {
    const [, tag, rawAttrs] = match;
    const attrs = {};
    const attrRegex = /([a-zA-Z0-9:-]+)="([^"]*)"/g;
    let attrMatch;
    while ((attrMatch = attrRegex.exec(rawAttrs)) !== null) {
      attrs[attrMatch[1]] = attrMatch[2];
    }
    elements.push([tag, attrs]);
  }
  if (elements.length === 0) {
    throw new Error(`Could not parse vector elements from SVG body: ${body.slice(0, 120)}`);
  }
  return elements;
}

function toReactAttrs(attrs) {
  const mapped = {};
  for (const [k, v] of Object.entries(attrs)) {
    mapped[ATTR_CAMEL[k] || k] = v;
  }
  return mapped;
}

function buildStatic(iconsData) {
  const dir = path.join(PKG_DIR, 'static');
  const svgOut = path.join(dir, 'svg');
  ensureEmptyDir(svgOut);

  const manifest = {
    name: 'fpi-icons-static',
    version: VERSION,
    style: 'fill',
    total: iconsData.length,
    icons: [],
  };

  for (const icon of iconsData) {
    const staticSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="currentColor">${icon.body}</svg>\n`;
    fs.writeFileSync(path.join(svgOut, `${icon.slug}.svg`), staticSvg, 'utf8');
    manifest.icons.push({
      slug: icon.slug,
      componentName: icon.componentName,
      zh: icon.zh,
      en: icon.en,
      category: icon.category,
      sets: icon.sets,
      file: `svg/${icon.slug}.svg`,
    });
  }

  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  fs.writeFileSync(
    path.join(dir, 'README.md'),
    `# fpi-icons-static\n\nNormalized 32×32 monochrome (\`currentColor\`) static fill SVGs for **FPI Icons** (${iconsData.length} icons).\n\n\`\`\`html\n<img src="node_modules/fpi-icons-static/svg/aquaculture.svg" width="24" height="24" alt="Aquaculture" />\n\`\`\`\n`,
    'utf8',
  );
}

async function buildCore(iconsData) {
  const dir = path.join(PKG_DIR, 'core');
  const dist = path.join(dir, 'dist');
  const iconsDist = path.join(dist, 'icons');
  const cdnDist = path.join(dist, 'cdn');
  ensureEmptyDir(dist);
  fs.mkdirSync(iconsDist, { recursive: true });
  fs.mkdirSync(cdnDist, { recursive: true });

  const sharedTypes = `export interface IconData {
  readonly name: string;
  readonly componentName: string;
  readonly viewBox: string;
  readonly body: string;
}

export interface CreateIconOptions {
  size?: number | string;
  color?: string;
  className?: string;
  title?: string;
  attrs?: Record<string, string | number>;
}
`;

  for (const icon of iconsData) {
    const payload = {
      name: icon.slug,
      componentName: icon.componentName,
      viewBox: '0 0 32 32',
      body: icon.body,
    };
    fs.writeFileSync(
      path.join(iconsDist, `${icon.slug}.js`),
      `export const name = ${JSON.stringify(payload.name)};\n` +
        `export const componentName = ${JSON.stringify(payload.componentName)};\n` +
        `export const viewBox = ${JSON.stringify(payload.viewBox)};\n` +
        `export const body = ${JSON.stringify(payload.body)};\n` +
        `const icon = { name, componentName, viewBox, body };\n` +
        `export default icon;\n`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(iconsDist, `${icon.slug}.d.ts`),
      `export declare const name: ${JSON.stringify(payload.name)};\n` +
        `export declare const componentName: ${JSON.stringify(payload.componentName)};\n` +
        `export declare const viewBox: "0 0 32 32";\n` +
        `export declare const body: string;\n` +
        `declare const icon: {\n  readonly name: typeof name;\n  readonly componentName: typeof componentName;\n  readonly viewBox: typeof viewBox;\n  readonly body: typeof body;\n};\n` +
        `export default icon;\n`,
      'utf8',
    );
  }

  const runtimeJs = `function escapeAttr(val) {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderIconToString(icon, options = {}) {
  const { size = 24, color = 'currentColor', className, title, attrs = {} } = options;
  const attrPairs = [
    ['xmlns', 'http://www.w3.org/2000/svg'],
    ['width', String(size)],
    ['height', String(size)],
    ['viewBox', icon.viewBox || '0 0 32 32'],
    ['fill', color],
  ];
  if (className) attrPairs.push(['class', className]);
  const hasLabel = Boolean(title || attrs['aria-label'] || attrs['aria-labelledby']);
  if (title) {
    attrPairs.push(['role', 'img']);
  } else if (!hasLabel) {
    attrPairs.push(['aria-hidden', 'true']);
  }
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) attrPairs.push([k, String(v)]);
  }
  const attrStr = attrPairs.map(([k, v]) => \`\${k}="\${escapeAttr(v)}"\`).join(' ');
  const titleMarkup = title ? \`<title>\${escapeAttr(title)}</title>\` : '';
  return \`<svg \${attrStr}>\${titleMarkup}\${icon.body}</svg>\`;
}

export function createIcon(icon, options = {}) {
  const doc = typeof document !== 'undefined' ? document : globalThis.document;
  if (!doc) {
    throw new Error('createIcon requires a DOM document; use renderIconToString for SSR.');
  }
  const { size = 24, color = 'currentColor', className, title, attrs = {} } = options;
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', icon.viewBox || '0 0 32 32');
  svg.setAttribute('fill', color);
  if (className) svg.setAttribute('class', className);
  const hasLabel = Boolean(title || attrs['aria-label'] || attrs['aria-labelledby']);
  if (title) {
    svg.setAttribute('role', 'img');
  } else if (!hasLabel) {
    svg.setAttribute('aria-hidden', 'true');
  }
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) svg.setAttribute(k, String(v));
  }
  svg.innerHTML = (title ? \`<title>\${escapeAttr(title)}</title>\` : '') + icon.body;
  return svg;
}
`;

  const imports = iconsData
    .map((i) => `import ${i.componentName} from './icons/${i.slug}.js';`)
    .join('\n');
  const exportNames = iconsData.map((i) => i.componentName).join(',\n  ');
  const registryEntries = iconsData.map((i) => `  ${JSON.stringify(i.slug)}: ${i.componentName},`).join('\n');

  fs.writeFileSync(
    path.join(dist, 'index.js'),
    `${imports}\n\n${runtimeJs}\nexport const icons = {\n${registryEntries}\n};\n\nexport {\n  ${exportNames}\n};\n`,
    'utf8',
  );

  const dtsExports = iconsData
    .map((i) => `export declare const ${i.componentName}: IconData;`)
    .join('\n');

  fs.writeFileSync(
    path.join(dist, 'index.d.ts'),
    `${sharedTypes}\nexport declare const icons: Record<string, IconData>;\nexport declare function createIcon(icon: IconData, options?: CreateIconOptions): SVGSVGElement;\nexport declare function renderIconToString(icon: IconData, options?: CreateIconOptions): string;\n${dtsExports}\n`,
    'utf8',
  );

  const elementSource = `import { icons, renderIconToString } from './index.js';

export class FpiIconElement extends HTMLElement {
  static get observedAttributes() {
    return ['name', 'size', 'color', 'title'];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    const name = this.getAttribute('name') || '';
    const icon = icons[name];
    if (!icon) {
      this.innerHTML = '';
      return;
    }
    const size = this.getAttribute('size') || 24;
    const color = this.getAttribute('color') || 'currentColor';
    const title = this.getAttribute('title') || undefined;
    this.style.display = 'inline-flex';
    this.style.alignItems = 'center';
    this.style.justifyContent = 'center';
    this.style.lineHeight = '0';
    this.innerHTML = renderIconToString(icon, { size, color, title });
  }
}

export function defineFpiIcon(tagName = 'fpi-icon') {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, FpiIconElement);
  }
}

defineFpiIcon();
`;

  fs.writeFileSync(path.join(dist, 'element.js'), elementSource, 'utf8');
  fs.writeFileSync(
    path.join(dist, 'element.d.ts'),
    `export declare class FpiIconElement extends HTMLElement {\n  static readonly observedAttributes: string[];\n  render(): void;\n}\nexport declare function defineFpiIcon(tagName?: string): void;\n`,
    'utf8',
  );

  await esbuild.build({
    entryPoints: [path.join(dist, 'element.js')],
    outfile: path.join(cdnDist, 'element.js'),
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'es2020',
  });

  fs.writeFileSync(
    path.join(dir, 'README.md'),
    `# fpi-icons\n\nCore JavaScript API and \`<fpi-icon>\` Web Component for **FPI Icons** (${iconsData.length} monochrome fill icons).\n\n\`\`\`js\nimport { createIcon, Aquaculture } from 'fpi-icons';\ndocument.body.append(createIcon(Aquaculture, { size: 24 }));\n\`\`\`\n`,
    'utf8',
  );
}

async function buildReact(iconsData) {
  const dir = path.join(PKG_DIR, 'react');
  const dist = path.join(dir, 'dist');
  const tmpSrc = path.join(dir, '.tmp-src');
  ensureEmptyDir(dist);
  ensureEmptyDir(tmpSrc);

  const helperCode = `import * as React from 'react';

export function createReactIcon(displayName, elements) {
  const Icon = React.forwardRef(function FpiIcon(props, ref) {
    const {
      size = 24,
      color = 'currentColor',
      title,
      children,
      ...rest
    } = props;

    const hasLabel = Boolean(title || rest['aria-label'] || rest['aria-labelledby']);
    const svgProps = {
      ref,
      xmlns: 'http://www.w3.org/2000/svg',
      width: size,
      height: size,
      viewBox: '0 0 32 32',
      fill: color,
      ...(title ? { role: 'img' } : !hasLabel ? { 'aria-hidden': true } : {}),
      ...rest,
    };

    const rendered = elements.map(([tag, attrs], idx) =>
      React.createElement(tag, { key: idx, ...attrs }),
    );
    if (title) {
      rendered.unshift(React.createElement('title', { key: 'title' }, title));
    }
    if (children) {
      rendered.push(children);
    }
    return React.createElement('svg', svgProps, ...rendered);
  });
  Icon.displayName = displayName;
  return Icon;
}
`;
  fs.writeFileSync(path.join(tmpSrc, 'createReactIcon.js'), helperCode, 'utf8');

  const lines = [`import { createReactIcon } from './createReactIcon.js';`];
  for (const icon of iconsData) {
    const els = icon.elements.map(([tag, attrs]) => [tag, toReactAttrs(attrs)]);
    lines.push(
      `export const ${icon.componentName} = /* @__PURE__ */ createReactIcon(${JSON.stringify(icon.componentName)}, ${JSON.stringify(els)});`,
    );
  }
  const entryPath = path.join(tmpSrc, 'index.js');
  fs.writeFileSync(entryPath, lines.join('\n') + '\n', 'utf8');

  await Promise.all([
    esbuild.build({
      entryPoints: [entryPath],
      outfile: path.join(dist, 'index.js'),
      bundle: true,
      format: 'esm',
      external: ['react'],
      target: 'es2020',
    }),
    esbuild.build({
      entryPoints: [entryPath],
      outfile: path.join(dist, 'index.cjs'),
      bundle: true,
      format: 'cjs',
      external: ['react'],
      target: 'es2020',
    }),
  ]);

  fs.rmSync(tmpSrc, { recursive: true, force: true });

  const dtsHeader = `import type * as React from 'react';

export interface FpiIconProps extends Omit<React.SVGProps<SVGSVGElement>, 'color'> {
  size?: number | string;
  color?: string;
  title?: string;
}

export type FpiIconComponent = React.ForwardRefExoticComponent<
  FpiIconProps & React.RefAttributes<SVGSVGElement>
>;
`;
  const dtsExports = iconsData
    .map((i) => `export declare const ${i.componentName}: FpiIconComponent;`)
    .join('\n');
  fs.writeFileSync(path.join(dist, 'index.d.ts'), `${dtsHeader}\n${dtsExports}\n`, 'utf8');

  fs.writeFileSync(
    path.join(dir, 'README.md'),
    `# fpi-icons-react\n\nMonochrome solid-fill React components for **FPI Icons** (${iconsData.length} icons, React 18 & 19 compatible).\n\n\`\`\`tsx\nimport { Aquaculture, Home } from 'fpi-icons-react';\n\nexport function Example() {\n  return <Aquaculture size={24} className="text-blue-600" />;\n}\n\`\`\`\n`,
    'utf8',
  );
}

async function buildVue(iconsData) {
  const dir = path.join(PKG_DIR, 'vue');
  const dist = path.join(dir, 'dist');
  const tmpSrc = path.join(dir, '.tmp-src');
  ensureEmptyDir(dist);
  ensureEmptyDir(tmpSrc);

  const helperCode = `import { defineComponent, h } from 'vue';

export function createVueIcon(name, elements) {
  return defineComponent({
    name,
    props: {
      size: { type: [Number, String], default: 24 },
      color: { type: String, default: 'currentColor' },
      title: { type: String, default: undefined },
    },
    setup(props, { attrs }) {
      return () => {
        const hasLabel = Boolean(props.title || attrs['aria-label'] || attrs['aria-labelledby']);
        const children = elements.map(([tag, elAttrs]) => h(tag, elAttrs));
        if (props.title) {
          children.unshift(h('title', props.title));
        }
        return h(
          'svg',
          {
            xmlns: 'http://www.w3.org/2000/svg',
            width: props.size,
            height: props.size,
            viewBox: '0 0 32 32',
            fill: props.color,
            ...(props.title ? { role: 'img' } : !hasLabel ? { 'aria-hidden': 'true' } : {}),
            ...attrs,
          },
          children,
        );
      };
    },
  });
}
`;
  fs.writeFileSync(path.join(tmpSrc, 'createVueIcon.js'), helperCode, 'utf8');

  const lines = [`import { createVueIcon } from './createVueIcon.js';`];
  for (const icon of iconsData) {
    lines.push(
      `export const ${icon.componentName} = /* @__PURE__ */ createVueIcon(${JSON.stringify(icon.componentName)}, ${JSON.stringify(icon.elements)});`,
    );
  }
  const entryPath = path.join(tmpSrc, 'index.js');
  fs.writeFileSync(entryPath, lines.join('\n') + '\n', 'utf8');

  await esbuild.build({
    entryPoints: [entryPath],
    outfile: path.join(dist, 'index.js'),
    bundle: true,
    format: 'esm',
    external: ['vue'],
    target: 'es2020',
  });

  fs.rmSync(tmpSrc, { recursive: true, force: true });

  const dtsHeader = `import type { DefineComponent, SVGAttributes } from 'vue';

export interface FpiIconProps {
  size?: number | string;
  color?: string;
  title?: string;
}

export type FpiVueIconComponent = DefineComponent<FpiIconProps & SVGAttributes>;
`;
  const dtsExports = iconsData
    .map((i) => `export declare const ${i.componentName}: FpiVueIconComponent;`)
    .join('\n');
  fs.writeFileSync(path.join(dist, 'index.d.ts'), `${dtsHeader}\n${dtsExports}\n`, 'utf8');

  fs.writeFileSync(
    path.join(dir, 'README.md'),
    `# fpi-icons-vue\n\nMonochrome solid-fill Vue 3 components for **FPI Icons** (${iconsData.length} icons).\n\n\`\`\`vue\n<script setup>\nimport { Aquaculture } from 'fpi-icons-vue';\n</script>\n<template>\n  <Aquaculture :size="24" />\n</template>\n\`\`\`\n`,
    'utf8',
  );
}

function buildSiteCatalog(iconsData, categories, sets) {
  fs.mkdirSync(SITE_DATA_DIR, { recursive: true });
  const catalog = {
    version: VERSION,
    style: 'fill',
    total: iconsData.length,
    categories,
    sets,
    icons: iconsData.map((i) => ({
      slug: i.slug,
      componentName: i.componentName,
      zh: i.zh,
      en: i.en,
      category: i.category,
      sets: i.sets,
      keywords: i.keywords,
      viewBox: '0 0 32 32',
      body: i.body,
    })),
  };
  fs.writeFileSync(path.join(SITE_DATA_DIR, 'index.json'), JSON.stringify(catalog), 'utf8');
}

async function main() {
  const categories = JSON.parse(fs.readFileSync(path.join(META_DIR, 'categories.json'), 'utf8'));
  const sets = JSON.parse(fs.readFileSync(path.join(META_DIR, 'sets.json'), 'utf8'));
  const metaIcons = JSON.parse(fs.readFileSync(path.join(META_DIR, 'icons.json'), 'utf8'));

  const iconsData = metaIcons.map((icon) => {
    const svgPath = path.join(FILL_DIR, `${icon.slug}.svg`);
    const rawSvg = fs.readFileSync(svgPath, 'utf8');
    const body = parseSvgBody(rawSvg);
    const elements = parseElements(body);
    return { ...icon, body, elements };
  });

  buildStatic(iconsData);
  await buildCore(iconsData);
  await buildReact(iconsData);
  await buildVue(iconsData);
  buildSiteCatalog(iconsData, categories, sets);

  console.log(
    `Built ${iconsData.length} icons into packages/{static,core,react,vue} and site/public/data/index.json.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
