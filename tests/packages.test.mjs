import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createSSRApp, h } from 'vue';
import { renderToString as renderVueToString } from '@vue/server-renderer';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const metaIcons = JSON.parse(fs.readFileSync(path.join(ROOT, 'metadata', 'icons.json'), 'utf8'));

describe('FPI Icons packages', async () => {
  const core = await import('../packages/core/dist/index.js');
  const reactIcons = await import('../packages/react/dist/index.js');
  const reactIconsCjs = require('../packages/react/dist/index.cjs');
  const vueIcons = await import('../packages/vue/dist/index.js');

  it('maintains export parity across metadata, core, react, vue, and static', () => {
    expect(metaIcons.length).toBeGreaterThanOrEqual(420);
    expect(Object.keys(core.icons).length).toBe(metaIcons.length);

    const staticDir = path.join(ROOT, 'packages', 'static', 'svg');
    const staticFiles = fs.readdirSync(staticDir).filter((f) => f.endsWith('.svg'));
    expect(staticFiles.length).toBe(metaIcons.length);

    for (const icon of metaIcons) {
      expect(core.icons[icon.slug]).toBeDefined();
      expect(core[icon.componentName]).toBeDefined();
      expect(reactIcons[icon.componentName]).toBeDefined();
      expect(reactIconsCjs[icon.componentName]).toBeDefined();
      expect(vueIcons[icon.componentName]).toBeDefined();
      expect(fs.existsSync(path.join(staticDir, `${icon.slug}.svg`))).toBe(true);
    }
  });

  it('renders core JS API, DOM createIcon, and <fpi-icon> element cleanly', async () => {
    const html = core.renderIconToString(core.Aquaculture, {
      size: 32,
      color: '#2563EB',
      className: 'demo-icon',
    });
    expect(html).toContain('viewBox="0 0 32 32"');
    expect(html).toContain('width="32"');
    expect(html).toContain('fill="#2563EB"');
    expect(html).toContain('aria-hidden="true"');

    const dom = new JSDOM('<!doctype html><html><body></body></html>');
    globalThis.document = dom.window.document;
    globalThis.HTMLElement = dom.window.HTMLElement;
    globalThis.customElements = dom.window.customElements;

    const svgEl = core.createIcon(core.WasteSorting, { size: 20, title: 'Waste sorting' });
    expect(svgEl.tagName.toLowerCase()).toBe('svg');
    expect(svgEl.getAttribute('role')).toBe('img');
    expect(svgEl.innerHTML).toContain('<title>Waste sorting</title>');
    expect(svgEl.innerHTML).toContain('fill-rule="evenodd"');

    await import('../packages/core/dist/element.js');
    const el = dom.window.document.createElement('fpi-icon');
    el.setAttribute('name', 'aquaculture');
    el.setAttribute('size', '28');
    dom.window.document.body.appendChild(el);
    expect(el.innerHTML).toContain('width="28"');
    expect(el.innerHTML).toContain('viewBox="0 0 32 32"');
  });

  it('renders React components via SSR with accessibility and cutout preservation', () => {
    const defMarkup = renderToStaticMarkup(React.createElement(reactIcons.WasteSorting));
    expect(defMarkup).toContain('width="24"');
    expect(defMarkup).toContain('height="24"');
    expect(defMarkup).toContain('viewBox="0 0 32 32"');
    expect(defMarkup).toContain('fill="currentColor"');
    expect(defMarkup).toContain('aria-hidden="true"');
    expect(defMarkup).toContain('fill-rule="evenodd"');

    const titledMarkup = renderToStaticMarkup(
      React.createElement(reactIcons.Aquaculture, {
        size: 36,
        color: '#0F766E',
        title: 'Aquaculture',
        className: 'custom',
      }),
    );
    expect(titledMarkup).toContain('width="36"');
    expect(titledMarkup).toContain('fill="#0F766E"');
    expect(titledMarkup).toContain('role="img"');
    expect(titledMarkup).toContain('<title>Aquaculture</title>');
    expect(titledMarkup).not.toContain('aria-hidden="true"');
  });

  it('renders Vue 3 components via SSR with props and cutouts', async () => {
    const app = createSSRApp({
      render() {
        return h(vueIcons.WasteSorting, { size: 28, color: '#111827', title: '垃圾分类' });
      },
    });
    const html = await renderVueToString(app);
    expect(html).toContain('width="28"');
    expect(html).toContain('height="28"');
    expect(html).toContain('fill="#111827"');
    expect(html).toContain('role="img"');
    expect(html).toContain('<title>垃圾分类</title>');
    expect(html).toContain('fill-rule="evenodd"');
  });

  it('produces valid static SVG files and site catalog JSON', () => {
    const manifest = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'packages', 'static', 'manifest.json'), 'utf8'),
    );
    expect(manifest.total).toBe(metaIcons.length);

    const sampleSvg = fs.readFileSync(
      path.join(ROOT, 'packages', 'static', 'svg', 'waste-sorting.svg'),
      'utf8',
    );
    expect(sampleSvg.startsWith('<svg')).toBe(true);
    expect(sampleSvg).toContain('viewBox="0 0 32 32"');
    expect(sampleSvg).toContain('fill="currentColor"');
    expect(sampleSvg).toContain('fill-rule="evenodd"');

    const catalog = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'site', 'public', 'data', 'index.json'), 'utf8'),
    );
    expect(catalog.total).toBe(metaIcons.length);
    expect(catalog.icons.length).toBe(metaIcons.length);
  });
});
