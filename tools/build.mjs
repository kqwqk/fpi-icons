import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FILL_DIR = path.join(ROOT, 'icons', 'fill');
const LINE_DIR = path.join(ROOT, 'icons', 'line');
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
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-miterlimit': 'strokeMiterlimit',
  'stroke-opacity': 'strokeOpacity',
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

function buildStatic(iconsData, lineIconsData) {
  const dir = path.join(PKG_DIR, 'static');
  const svgOut = path.join(dir, 'svg');
  const lineSvgOut = path.join(svgOut, 'line');
  ensureEmptyDir(svgOut);
  fs.mkdirSync(lineSvgOut, { recursive: true });

  const lineSet = new Set(lineIconsData.map((i) => i.slug));

  const manifest = {
    name: 'fpi-icons-static',
    version: VERSION,
    style: 'fill',
    styles: lineIconsData.length > 0 ? ['fill', 'line'] : ['fill'],
    total: iconsData.length,
    lineTotal: lineIconsData.length,
    icons: [],
  };

  for (const icon of iconsData) {
    const staticSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="currentColor">${icon.body}</svg>\n`;
    fs.writeFileSync(path.join(svgOut, `${icon.slug}.svg`), staticSvg, 'utf8');

    const hasLine = lineSet.has(icon.slug);
    const entry = {
      slug: icon.slug,
      componentName: icon.componentName,
      zh: icon.zh,
      en: icon.en,
      category: icon.category,
      sets: icon.sets,
      styles: hasLine ? ['fill', 'line'] : ['fill'],
      file: `svg/${icon.slug}.svg`,
    };
    if (hasLine) {
      entry.lineFile = `svg/line/${icon.slug}.svg`;
    }
    manifest.icons.push(entry);
  }

  for (const icon of lineIconsData) {
    const lineSvg =
      icon.lineRenderMode === 'fill'
        ? `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="currentColor">${icon.lineBody}</svg>\n`
        : `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${icon.lineBody}</svg>\n`;
    fs.writeFileSync(path.join(lineSvgOut, `${icon.slug}.svg`), lineSvg, 'utf8');
  }

  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  fs.writeFileSync(
    path.join(dir, 'README.md'),
    `# fpi-icons-static\n\nNormalized 32×32 monochrome (\`currentColor\`) static SVGs for **FPI Icons** (${iconsData.length} fill icons, ${lineIconsData.length} line icons).\n\n\`\`\`html\n<img src="node_modules/fpi-icons-static/svg/aquaculture.svg" width="24" height="24" alt="Aquaculture" />\n<img src="node_modules/fpi-icons-static/svg/line/aquaculture.svg" width="24" height="24" alt="Aquaculture" />\n\`\`\`\n`,
    'utf8',
  );
}

async function buildCore(iconsData, lineIconsData) {
  const dir = path.join(PKG_DIR, 'core');
  const dist = path.join(dir, 'dist');
  const iconsDist = path.join(dist, 'icons');
  const lineDist = path.join(dist, 'line');
  const lineIconsDist = path.join(lineDist, 'icons');
  const cdnDist = path.join(dist, 'cdn');
  ensureEmptyDir(dist);
  fs.mkdirSync(iconsDist, { recursive: true });
  fs.mkdirSync(lineIconsDist, { recursive: true });
  fs.mkdirSync(cdnDist, { recursive: true });

  const sharedTypes = `export interface IconData {
  readonly name: string;
  readonly componentName: string;
  readonly viewBox: string;
  readonly style?: 'fill' | 'line';
  readonly body: string;
}

export interface CreateIconOptions {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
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
      style: 'fill',
      body: icon.body,
    };
    fs.writeFileSync(
      path.join(iconsDist, `${icon.slug}.js`),
      `export const name = ${JSON.stringify(payload.name)};\n` +
        `export const componentName = ${JSON.stringify(payload.componentName)};\n` +
        `export const viewBox = ${JSON.stringify(payload.viewBox)};\n` +
        `export const style = 'fill';\n` +
        `export const body = ${JSON.stringify(payload.body)};\n` +
        `const icon = { name, componentName, viewBox, style, body };\n` +
        `export default icon;\n`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(iconsDist, `${icon.slug}.d.ts`),
      `export declare const name: ${JSON.stringify(payload.name)};\n` +
        `export declare const componentName: ${JSON.stringify(payload.componentName)};\n` +
        `export declare const viewBox: "0 0 32 32";\n` +
        `export declare const style: "fill";\n` +
        `export declare const body: string;\n` +
        `declare const icon: {\n  readonly name: typeof name;\n  readonly componentName: typeof componentName;\n  readonly viewBox: typeof viewBox;\n  readonly style: typeof style;\n  readonly body: typeof body;\n};\n` +
        `export default icon;\n`,
      'utf8',
    );
  }

  for (const icon of lineIconsData) {
    const iconStyle = icon.lineRenderMode === 'fill' ? 'fill' : 'line';
    const payload = {
      name: icon.slug,
      componentName: icon.componentName,
      viewBox: '0 0 32 32',
      style: iconStyle,
      body: icon.lineBody,
    };
    fs.writeFileSync(
      path.join(lineIconsDist, `${icon.slug}.js`),
      `export const name = ${JSON.stringify(payload.name)};\n` +
        `export const componentName = ${JSON.stringify(payload.componentName)};\n` +
        `export const viewBox = ${JSON.stringify(payload.viewBox)};\n` +
        `export const style = ${JSON.stringify(iconStyle)};\n` +
        `export const body = ${JSON.stringify(payload.body)};\n` +
        `const icon = { name, componentName, viewBox, style, body };\n` +
        `export default icon;\n`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(lineIconsDist, `${icon.slug}.d.ts`),
      `export declare const name: ${JSON.stringify(payload.name)};\n` +
        `export declare const componentName: ${JSON.stringify(payload.componentName)};\n` +
        `export declare const viewBox: "0 0 32 32";\n` +
        `export declare const style: ${JSON.stringify(iconStyle)};\n` +
        `export declare const body: string;\n` +
        `declare const icon: {\n  readonly name: typeof name;\n  readonly componentName: typeof componentName;\n  readonly viewBox: typeof viewBox;\n  readonly style: typeof style;\n  readonly body: typeof body;\n};\n` +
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
  const { size = 24, color = 'currentColor', strokeWidth = 2.5, className, title, attrs = {} } = options;
  const isLine = icon.style === 'line';
  const attrPairs = [
    ['xmlns', 'http://www.w3.org/2000/svg'],
    ['width', String(size)],
    ['height', String(size)],
    ['viewBox', icon.viewBox || '0 0 32 32'],
  ];
  if (isLine) {
    attrPairs.push(
      ['fill', 'none'],
      ['stroke', color],
      ['stroke-width', String(strokeWidth)],
      ['stroke-linecap', 'round'],
      ['stroke-linejoin', 'round'],
    );
  } else {
    attrPairs.push(['fill', color]);
  }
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
  const { size = 24, color = 'currentColor', strokeWidth = 2.5, className, title, attrs = {} } = options;
  const isLine = icon.style === 'line';
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', icon.viewBox || '0 0 32 32');
  if (isLine) {
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', color);
    svg.setAttribute('stroke-width', String(strokeWidth));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
  } else {
    svg.setAttribute('fill', color);
  }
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

  const lineImports = lineIconsData
    .map((i) => `import ${i.componentName} from './icons/${i.slug}.js';`)
    .join('\n');
  const lineExportNames = lineIconsData.map((i) => i.componentName).join(',\n  ');
  const lineRegistryEntries = lineIconsData
    .map((i) => `  ${JSON.stringify(i.slug)}: ${i.componentName},`)
    .join('\n');

  fs.writeFileSync(
    path.join(lineDist, 'index.js'),
    `export { createIcon, renderIconToString } from '../index.js';\n${lineImports}\n\nexport const icons = {\n${lineRegistryEntries}\n};\n\nexport {\n  ${lineExportNames}\n};\n`,
    'utf8',
  );

  const lineDtsExports = lineIconsData
    .map((i) => `export declare const ${i.componentName}: IconData;`)
    .join('\n');

  fs.writeFileSync(
    path.join(lineDist, 'index.d.ts'),
    `import type { IconData, CreateIconOptions } from '../index.js';\nexport type { IconData, CreateIconOptions };\nexport declare const icons: Record<string, IconData>;\nexport declare function createIcon(icon: IconData, options?: CreateIconOptions): SVGSVGElement;\nexport declare function renderIconToString(icon: IconData, options?: CreateIconOptions): string;\n${lineDtsExports}\n`,
    'utf8',
  );

  const elementSource = `import { icons, renderIconToString } from './index.js';
import { icons as lineIcons } from './line/index.js';

export class FpiIconElement extends HTMLElement {
  static get observedAttributes() {
    return ['name', 'style', 'variant', 'size', 'color', 'stroke-width', 'title'];
  }

  connectedCallback() {
    const styleAttr = this.getAttribute('style');
    if (styleAttr === 'line' || styleAttr === 'fill') {
      this._iconStyle = styleAttr;
    }
    this.render();
  }

  attributeChangedCallback(name, _oldVal, newVal) {
    if (name === 'style') {
      if (newVal === 'line' || newVal === 'fill') {
        this._iconStyle = newVal;
        this.render();
      }
      return;
    }
    this.render();
  }

  render() {
    if (this._rendering) return;
    this._rendering = true;
    try {
      const name = this.getAttribute('name') || '';
      const styleAttr = this.getAttribute('style');
      const variantAttr = this.getAttribute('variant');
      const resolvedStyle =
        variantAttr === 'line' || variantAttr === 'fill'
          ? variantAttr
          : styleAttr === 'line' || styleAttr === 'fill'
            ? styleAttr
            : this._iconStyle || 'fill';
      const icon = (resolvedStyle === 'line' ? lineIcons[name] : null) || icons[name];
      if (!icon) {
        this.innerHTML = '';
        return;
      }
      const size = this.getAttribute('size') || 24;
      const color = this.getAttribute('color') || 'currentColor';
      const strokeWidth = this.getAttribute('stroke-width') || undefined;
      const title = this.getAttribute('title') || undefined;
      if (styleAttr !== 'line' && styleAttr !== 'fill') {
        this.style.display = 'inline-flex';
        this.style.alignItems = 'center';
        this.style.justifyContent = 'center';
        this.style.lineHeight = '0';
      }
      this.innerHTML = renderIconToString(icon, { size, color, strokeWidth, title });
    } finally {
      this._rendering = false;
    }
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
    `# fpi-icons\n\nCore JavaScript API and \`<fpi-icon>\` Web Component for **FPI Icons** (${iconsData.length} fill icons, ${lineIconsData.length} line icons).\n\n\`\`\`js\nimport { createIcon, Aquaculture } from 'fpi-icons';\nimport { Aquaculture as AquacultureLine } from 'fpi-icons/line';\ndocument.body.append(createIcon(Aquaculture, { size: 24 }));\ndocument.body.append(createIcon(AquacultureLine, { size: 24, strokeWidth: 2 }));\n\`\`\`\n`,
    'utf8',
  );
}

async function buildReact(iconsData, lineIconsData) {
  const dir = path.join(PKG_DIR, 'react');
  const dist = path.join(dir, 'dist');
  const lineDist = path.join(dist, 'line');
  const tmpSrc = path.join(dir, '.tmp-src');
  ensureEmptyDir(dist);
  fs.mkdirSync(lineDist, { recursive: true });
  ensureEmptyDir(tmpSrc);

  const helperCode = `import * as React from 'react';

export function createReactIcon(displayName, elements, style = 'fill') {
  const Icon = React.forwardRef(function FpiIcon(props, ref) {
    const {
      size = 24,
      color = 'currentColor',
      strokeWidth = 2.5,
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
      ...(style === 'line'
        ? {
            fill: 'none',
            stroke: color,
            strokeWidth,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          }
        : {
            fill: color,
          }),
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

  const fillLines = [`import { createReactIcon } from './createReactIcon.js';`];
  for (const icon of iconsData) {
    const els = icon.elements.map(([tag, attrs]) => [tag, toReactAttrs(attrs)]);
    fillLines.push(
      `export const ${icon.componentName} = /* @__PURE__ */ createReactIcon(${JSON.stringify(icon.componentName)}, ${JSON.stringify(els)}, 'fill');`,
    );
  }
  const fillEntryPath = path.join(tmpSrc, 'index.js');
  fs.writeFileSync(fillEntryPath, fillLines.join('\n') + '\n', 'utf8');

  const lineLines = [`import { createReactIcon } from './createReactIcon.js';`];
  for (const icon of lineIconsData) {
    const els = icon.lineElements.map(([tag, attrs]) => [tag, toReactAttrs(attrs)]);
    const reactStyle = icon.lineRenderMode === 'fill' ? 'fill' : 'line';
    lineLines.push(
      `export const ${icon.componentName} = /* @__PURE__ */ createReactIcon(${JSON.stringify(icon.componentName)}, ${JSON.stringify(els)}, ${JSON.stringify(reactStyle)});`,
    );
  }
  const lineEntryPath = path.join(tmpSrc, 'line.js');
  fs.writeFileSync(lineEntryPath, lineLines.join('\n') + '\n', 'utf8');

  await Promise.all([
    esbuild.build({
      entryPoints: [fillEntryPath],
      outfile: path.join(dist, 'index.js'),
      bundle: true,
      format: 'esm',
      external: ['react'],
      target: 'es2020',
    }),
    esbuild.build({
      entryPoints: [fillEntryPath],
      outfile: path.join(dist, 'index.cjs'),
      bundle: true,
      format: 'cjs',
      external: ['react'],
      target: 'es2020',
    }),
    esbuild.build({
      entryPoints: [lineEntryPath],
      outfile: path.join(lineDist, 'index.js'),
      bundle: true,
      format: 'esm',
      external: ['react'],
      target: 'es2020',
    }),
    esbuild.build({
      entryPoints: [lineEntryPath],
      outfile: path.join(lineDist, 'index.cjs'),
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
  strokeWidth?: number | string;
  title?: string;
}

export type FpiIconComponent = React.ForwardRefExoticComponent<
  FpiIconProps & React.RefAttributes<SVGSVGElement>
>;
`;
  const fillDtsExports = iconsData
    .map((i) => `export declare const ${i.componentName}: FpiIconComponent;`)
    .join('\n');
  fs.writeFileSync(path.join(dist, 'index.d.ts'), `${dtsHeader}\n${fillDtsExports}\n`, 'utf8');

  const lineDtsExports = lineIconsData
    .map((i) => `export declare const ${i.componentName}: FpiIconComponent;`)
    .join('\n');
  fs.writeFileSync(path.join(lineDist, 'index.d.ts'), `${dtsHeader}\n${lineDtsExports}\n`, 'utf8');

  fs.writeFileSync(
    path.join(dir, 'README.md'),
    `# fpi-icons-react\n\nMonochrome React components for **FPI Icons** (${iconsData.length} fill icons, ${lineIconsData.length} line icons, React 18 & 19 compatible).\n\n\`\`\`tsx\nimport { Aquaculture, Home } from 'fpi-icons-react';\nimport { Aquaculture as AquacultureLine } from 'fpi-icons-react/line';\n\nexport function Example() {\n  return (\n    <>\n      <Aquaculture size={24} className="text-blue-600" />\n      <AquacultureLine size={24} strokeWidth={2} className="text-blue-600" />\n    </>\n  );\n}\n\`\`\`\n`,
    'utf8',
  );
}

async function buildVue(iconsData, lineIconsData) {
  const dir = path.join(PKG_DIR, 'vue');
  const dist = path.join(dir, 'dist');
  const lineDist = path.join(dist, 'line');
  const tmpSrc = path.join(dir, '.tmp-src');
  ensureEmptyDir(dist);
  fs.mkdirSync(lineDist, { recursive: true });
  ensureEmptyDir(tmpSrc);

  const helperCode = `import { defineComponent, h } from 'vue';

export function createVueIcon(name, elements, style = 'fill') {
  return defineComponent({
    name,
    props: {
      size: { type: [Number, String], default: 24 },
      color: { type: String, default: 'currentColor' },
      strokeWidth: { type: [Number, String], default: 2.5 },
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
            ...(style === 'line'
              ? {
                  fill: 'none',
                  stroke: props.color,
                  'stroke-width': props.strokeWidth,
                  'stroke-linecap': 'round',
                  'stroke-linejoin': 'round',
                }
              : {
                  fill: props.color,
                }),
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

  const fillLines = [`import { createVueIcon } from './createVueIcon.js';`];
  for (const icon of iconsData) {
    fillLines.push(
      `export const ${icon.componentName} = /* @__PURE__ */ createVueIcon(${JSON.stringify(icon.componentName)}, ${JSON.stringify(icon.elements)}, 'fill');`,
    );
  }
  const fillEntryPath = path.join(tmpSrc, 'index.js');
  fs.writeFileSync(fillEntryPath, fillLines.join('\n') + '\n', 'utf8');

  const lineLines = [`import { createVueIcon } from './createVueIcon.js';`];
  for (const icon of lineIconsData) {
    const vueStyle = icon.lineRenderMode === 'fill' ? 'fill' : 'line';
    lineLines.push(
      `export const ${icon.componentName} = /* @__PURE__ */ createVueIcon(${JSON.stringify(icon.componentName)}, ${JSON.stringify(icon.lineElements)}, ${JSON.stringify(vueStyle)});`,
    );
  }
  const lineEntryPath = path.join(tmpSrc, 'line.js');
  fs.writeFileSync(lineEntryPath, lineLines.join('\n') + '\n', 'utf8');

  await Promise.all([
    esbuild.build({
      entryPoints: [fillEntryPath],
      outfile: path.join(dist, 'index.js'),
      bundle: true,
      format: 'esm',
      external: ['vue'],
      target: 'es2020',
    }),
    esbuild.build({
      entryPoints: [lineEntryPath],
      outfile: path.join(lineDist, 'index.js'),
      bundle: true,
      format: 'esm',
      external: ['vue'],
      target: 'es2020',
    }),
  ]);

  fs.rmSync(tmpSrc, { recursive: true, force: true });

  const dtsHeader = `import type { DefineComponent, SVGAttributes } from 'vue';

export interface FpiIconProps {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  title?: string;
}

export type FpiVueIconComponent = DefineComponent<FpiIconProps & SVGAttributes>;
`;
  const fillDtsExports = iconsData
    .map((i) => `export declare const ${i.componentName}: FpiVueIconComponent;`)
    .join('\n');
  fs.writeFileSync(path.join(dist, 'index.d.ts'), `${dtsHeader}\n${fillDtsExports}\n`, 'utf8');

  const lineDtsExports = lineIconsData
    .map((i) => `export declare const ${i.componentName}: FpiVueIconComponent;`)
    .join('\n');
  fs.writeFileSync(path.join(lineDist, 'index.d.ts'), `${dtsHeader}\n${lineDtsExports}\n`, 'utf8');

  fs.writeFileSync(
    path.join(dir, 'README.md'),
    `# fpi-icons-vue\n\nMonochrome Vue 3 components for **FPI Icons** (${iconsData.length} fill icons, ${lineIconsData.length} line icons).\n\n\`\`\`vue\n<script setup>\nimport { Aquaculture } from 'fpi-icons-vue';\nimport { Aquaculture as AquacultureLine } from 'fpi-icons-vue/line';\n</script>\n<template>\n  <Aquaculture :size="24" />\n  <AquacultureLine :size="24" :stroke-width="2" />\n</template>\n\`\`\`\n`,
    'utf8',
  );
}

function buildSiteCatalog(iconsData, lineIconsData, categories, sets) {
  fs.mkdirSync(SITE_DATA_DIR, { recursive: true });
  const catalog = {
    version: VERSION,
    style: 'fill',
    total: iconsData.length,
    lineTotal: lineIconsData.length,
    categories,
    sets,
    icons: iconsData.map((i) => {
      const entry = {
        slug: i.slug,
        componentName: i.componentName,
        zh: i.zh,
        en: i.en,
        category: i.category,
        sets: i.sets,
        keywords: i.keywords,
        styles: i.lineBody ? ['fill', 'line'] : ['fill'],
        viewBox: '0 0 32 32',
        body: i.body,
      };
      if (i.lineBody) {
        entry.lineBody = i.lineBody;
        if (i.lineRenderMode === 'fill') {
          entry.lineRenderMode = 'fill';
        }
      }
      return entry;
    }),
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

    const hasLine = Array.isArray(icon.styles) && icon.styles.includes('line');
    let lineBody = null;
    let lineElements = null;
    let lineRenderMode = null;
    if (hasLine) {
      const lineSvgPath = path.join(LINE_DIR, `${icon.slug}.svg`);
      const rawLineSvg = fs.readFileSync(lineSvgPath, 'utf8');
      lineRenderMode =
        rawLineSvg.includes('fill="currentColor"') && !/\bstroke=/i.test(rawLineSvg)
          ? 'fill'
          : 'stroke';
      lineBody = parseSvgBody(rawLineSvg);
      lineElements = parseElements(lineBody);
    }
    return { ...icon, body, elements, lineBody, lineElements, lineRenderMode };
  });

  const lineIconsData = iconsData.filter((i) => Boolean(i.lineBody));

  buildStatic(iconsData, lineIconsData);
  await buildCore(iconsData, lineIconsData);
  await buildReact(iconsData, lineIconsData);
  await buildVue(iconsData, lineIconsData);
  buildSiteCatalog(iconsData, lineIconsData, categories, sets);

  console.log(
    `Built ${iconsData.length} fill + ${lineIconsData.length} line icons into packages/{static,core,react,vue} and site/public/data/index.json.`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
