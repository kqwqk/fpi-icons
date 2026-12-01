import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FILL_DIR = path.join(ROOT, 'icons', 'fill');
const META_PATH = path.join(ROOT, 'metadata', 'icons.json');
const OUT_PATH = path.join(ROOT, 'tools', 'preview-sheet.html');

function main() {
  const icons = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));

  const cards = icons
    .map((icon) => {
      const svg = fs.readFileSync(path.join(FILL_DIR, `${icon.slug}.svg`), 'utf8').trim();
      return `
      <div class="card">
        <div class="sizes">
          <span class="s16" title="16px">${svg}</span>
          <span class="s24" title="24px">${svg}</span>
          <span class="s32" title="32px">${svg}</span>
        </div>
        <div class="meta">
          <div class="zh">${icon.zh}</div>
          <div class="slug">${icon.slug}</div>
        </div>
      </div>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <title>FPI Icons Fill Preview Sheet (${icons.length})</title>
  <style>
    :root { --bg: #f8fafc; --card: #ffffff; --fg: #0f172a; --muted: #64748b; --border: #e2e8f0; }
    body.dark { --bg: #0b1120; --card: #111827; --fg: #f1f5f9; --muted: #94a3b8; --border: #1e293b; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--fg); padding: 24px; }
    header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; }
    button { padding: 8px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--card); color: var(--fg); cursor: pointer; font-weight: 600; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 12px; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
    .sizes { display: flex; align-items: flex-end; gap: 12px; color: var(--fg); }
    .s16 svg { width: 16px; height: 16px; display: block; }
    .s24 svg { width: 24px; height: 24px; display: block; }
    .s32 svg { width: 32px; height: 32px; display: block; }
    .zh { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .slug { font-size: 11px; color: var(--muted); font-family: ui-monospace, monospace; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  </style>
</head>
<body>
  <header>
    <div>
      <strong>FPI Icons v0.1 — Fill Contact Sheet (${icons.length} icons, 16px / 24px / 32px)</strong>
    </div>
    <button onclick="document.body.classList.toggle('dark')">Toggle Light / Dark</button>
  </header>
  <div class="grid">${cards}</div>
</body>
</html>`;

  fs.writeFileSync(OUT_PATH, html, 'utf8');
  console.log(`Generated preview sheet at tools/preview-sheet.html (${icons.length} icons).`);
}

main();
