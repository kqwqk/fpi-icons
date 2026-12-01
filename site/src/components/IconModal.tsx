import { useState } from 'react';
import { Button, Modal, SegmentedControl } from 'glisse';
import { getCopy } from '../i18n';
import type { Category, IconItem, Lang } from '../types';
import { buildSvgString, downloadPngFile, downloadSvgFile } from '../utils/svg';
import { IconGlyph } from './IconGlyph';

interface IconModalProps {
  icon: IconItem;
  category?: Category;
  lang: Lang;
  size: number;
  color: string;
  onCategoryClick: (catId: string) => void;
  onClose: () => void;
}

type CodeTab = 'react' | 'vue' | 'html' | 'js';

export function IconModal({
  icon,
  category,
  lang,
  size,
  color,
  onCategoryClick,
  onClose,
}: IconModalProps) {
  const t = getCopy(lang);
  const [surface, setSurface] = useState<'auto' | 'light' | 'dark'>('auto');
  const [codeTab, setCodeTab] = useState<CodeTab>('react');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const effectiveColor =
    surface === 'dark' && color === 'currentColor'
      ? '#f8fafc'
      : surface === 'light' && color === 'currentColor'
        ? '#0a0a0a'
        : color;

  const colorProp = color === 'currentColor' ? '' : ` color="${color}"`;

  const snippets: Record<CodeTab, string> = {
    react: `import { ${icon.componentName} } from "fpi-icons-react";\n\n<${icon.componentName} size={${size}}${colorProp} />`,
    vue: `<script setup>\nimport { ${icon.componentName} } from "fpi-icons-vue";\n</script>\n\n<template>\n  <${icon.componentName} :size="${size}"${colorProp} />\n</template>`,
    html: `<script type="module" src="https://cdn.jsdelivr.net/npm/fpi-icons/dist/cdn/element.js"></script>\n\n<fpi-icon name="${icon.slug}" size="${size}"${colorProp}></fpi-icon>`,
    js: `import { createIcon, ${icon.componentName} } from "fpi-icons";\n\ndocument.body.append(\n  createIcon(${icon.componentName}, { size: ${size}${color === 'currentColor' ? '' : `, color: "${color}"`} })\n);`,
  };

  function copyValue(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1400);
  }

  return (
    <Modal
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={lang === 'zh' ? icon.zh : icon.en}
      size="sm"
      className="fpi-icon-modal"
      action={
        <Button
          size="sm"
          variant="filled"
          onClick={() => copyValue('svg', buildSvgString(icon, { size, color }))}
        >
          {copiedKey === 'svg' ? t.browser.copied : t.modal.copySvg}
        </Button>
      }
    >
      <div className="fpi-modal-grid">
        <div className="fpi-modal-left">
          <div
            className={`fpi-modal-stage ${
              surface === 'dark' ? 'surface-dark' : surface === 'light' ? 'surface-light' : ''
            }`}
            style={{ color: effectiveColor }}
          >
            <IconGlyph icon={icon} size={96} color={effectiveColor} />
          </div>

          <SegmentedControl
            size="sm"
            value={surface}
            onValueChange={(v) => setSurface(v as 'auto' | 'light' | 'dark')}
            items={[
              { value: 'auto', label: t.modal.previewAuto },
              { value: 'light', label: t.modal.previewLight },
              { value: 'dark', label: t.modal.previewDark },
            ]}
          />
        </div>

        <div className="fpi-modal-right">
          <div className="fpi-modal-meta-row">
            {category && (
              <button
                type="button"
                className="fpi-chip"
                onClick={() => {
                  onCategoryClick(category.id);
                  onClose();
                }}
              >
                {lang === 'zh' ? category.zh : category.en}
              </button>
            )}
            <code>{icon.slug}</code>
          </div>

          <div className="fpi-modal-actions">
            <Button size="sm" variant="glass" onClick={() => downloadSvgFile(icon, size, color)}>
              {t.modal.downloadSvg}
            </Button>
            <Button size="sm" variant="glass" onClick={() => downloadPngFile(icon, size, color)}>
              {t.modal.downloadPng}
            </Button>
          </div>

          <div className="fpi-code-block">
            <div className="fpi-code-head">
              <SegmentedControl
                size="sm"
                value={codeTab}
                onValueChange={(v) => setCodeTab(v as CodeTab)}
                items={[
                  { value: 'react', label: 'React' },
                  { value: 'vue', label: 'Vue' },
                  { value: 'html', label: 'HTML' },
                  { value: 'js', label: 'JS' },
                ]}
              />
              <Button size="sm" variant="glass" onClick={() => copyValue('code', snippets[codeTab])}>
                {copiedKey === 'code' ? t.browser.copied : t.modal.copyCode}
              </Button>
            </div>
            <pre className="fpi-code-pre">
              <code>{snippets[codeTab]}</code>
            </pre>
          </div>
        </div>
      </div>
    </Modal>
  );
}
