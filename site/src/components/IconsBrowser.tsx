import { useMemo, useRef, useState } from 'react';
import {
  Button,
  ContextMenu,
  Glass,
  SearchField,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  Toolbar,
  ToolbarTitle,
} from 'glisse';
import { getCopy } from '../i18n';
import type { CatalogData, IconItem, Lang } from '../types';
import { buildSvgString, downloadSvgFile, downloadSvgZip } from '../utils/svg';
import { IconGlyph } from './IconGlyph';

interface IconsBrowserProps {
  catalog: CatalogData;
  lang: Lang;
  query: string;
  onQueryChange: (q: string) => void;
  selectedCategory: string | null;
  onCategoryChange: (cat: string | null) => void;
  selectedSet: string | null;
  onSetChange: (setId: string | null) => void;
  previewColor: string;
  onPreviewColorChange: (color: string) => void;
  previewSize: number;
  onPreviewSizeChange: (size: number) => void;
  bulkSelection: Set<string>;
  onToggleBulkItem: (slug: string) => void;
  onClearBulk: () => void;
  onSelectIcon: (icon: IconItem) => void;
}

const COLOR_PRESETS = [
  { id: 'ink', value: 'currentColor', swatch: '#0a0a0a' },
  { id: 'blue', value: '#0088FF', swatch: '#0088FF' },
  { id: 'emerald', value: '#34C759', swatch: '#34C759' },
  { id: 'teal', value: '#0D9488', swatch: '#0D9488' },
  { id: 'amber', value: '#F59E0B', swatch: '#F59E0B' },
  { id: 'rose', value: '#FF383C', swatch: '#FF383C' },
  { id: 'violet', value: '#AF52DE', swatch: '#AF52DE' },
  { id: 'slate', value: '#64748B', swatch: '#64748B' },
];

const SIZE_PRESETS = [16, 24, 32, 48] as const;

export function IconsBrowser({
  catalog,
  lang,
  query,
  onQueryChange,
  selectedCategory,
  onCategoryChange,
  selectedSet,
  onSetChange,
  previewColor,
  onPreviewColorChange,
  previewSize,
  onPreviewSizeChange,
  bulkSelection,
  onToggleBulkItem,
  onClearBulk,
  onSelectIcon,
}: IconsBrowserProps) {
  const t = getCopy(lang);
  const searchRef = useRef<HTMLInputElement>(null);
  const [bulkMode, setBulkMode] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [zipBusy, setZipBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.icons.filter((ic) => {
      if (selectedCategory && ic.category !== selectedCategory) return false;
      if (selectedSet && !ic.sets.includes(selectedSet)) return false;
      if (!q) return true;
      return (
        ic.zh.toLowerCase().includes(q) ||
        ic.en.toLowerCase().includes(q) ||
        ic.slug.includes(q) ||
        ic.componentName.toLowerCase().includes(q) ||
        ic.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [catalog.icons, query, selectedCategory, selectedSet]);

  const activeTitle = useMemo(() => {
    if (selectedCategory) {
      const cat = catalog.categories.find((c) => c.id === selectedCategory);
      if (cat) return lang === 'zh' ? cat.zh : cat.en;
    }
    if (selectedSet) {
      const setObj = catalog.sets.find((s) => s.id === selectedSet);
      if (setObj) return lang === 'zh' ? setObj.zh : setObj.en;
    }
    return t.browser.allIcons;
  }, [catalog.categories, catalog.sets, selectedCategory, selectedSet, lang, t.browser.allIcons]);

  function copyText(slug: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug((cur) => (cur === slug ? null : cur)), 1300);
  }

  function handleQuickCopy(e: React.MouseEvent, icon: IconItem) {
    e.stopPropagation();
    copyText(icon.slug, buildSvgString(icon, { size: previewSize, color: previewColor }));
  }

  async function handleDownloadZip() {
    const items = catalog.icons.filter((ic) => bulkSelection.has(ic.slug));
    if (items.length === 0) return;
    setZipBusy(true);
    try {
      await downloadSvgZip(items, previewSize, previewColor);
    } finally {
      setZipBusy(false);
    }
  }

  const hasFilters = Boolean(query || selectedCategory || selectedSet);

  const categorySelectItems = [
    { value: '__all__', label: t.browser.filterAllCategories },
    ...catalog.categories.map((cat) => ({
      value: cat.id,
      label: lang === 'zh' ? cat.zh : cat.en,
    })),
  ];

  const snappedSizeValue = SIZE_PRESETS.includes(previewSize as (typeof SIZE_PRESETS)[number])
    ? String(previewSize)
    : null;

  return (
    <div>
      <div className="fpi-browser-toolbar-wrap" data-glisse-backdrop="true">
        <Toolbar
          aria-label="Icons Toolbar"
          items={[
            <ToolbarTitle
              key="title"
              title={activeTitle}
              subtitle={t.browser.showing(filtered.length, catalog.total)}
            />,
            'spacer',
            <SearchField
              key="search"
              ref={searchRef}
              size="sm"
              placeholder={t.browser.searchPlaceholder}
              value={query}
              onValueChange={onQueryChange}
              style={{ minWidth: 220 }}
            />,
            <Select
              key="cat-select"
              size="sm"
              aria-label={t.browser.categoriesTitle}
              value={selectedCategory ?? '__all__'}
              onValueChange={(val) => {
                onCategoryChange(val === '__all__' ? null : val);
                onSetChange(null);
              }}
              items={categorySelectItems}
            />,
          ]}
        />
      </div>

      <div className="fpi-browser-controls">
        <div className="fpi-control-group">
          <span>{t.browser.colorLabel}</span>
          <div className="fpi-swatches">
            {COLOR_PRESETS.map((c) => (
              <button
                key={c.id}
                className={`fpi-swatch ${previewColor === c.value ? 'active' : ''}`}
                style={{ background: c.swatch }}
                aria-label={c.id}
                onClick={() => onPreviewColorChange(c.value)}
              />
            ))}
            <input
              type="color"
              className="fpi-color-native"
              title={t.browser.customColor}
              value={previewColor === 'currentColor' ? '#0a0a0a' : previewColor}
              onChange={(e) => onPreviewColorChange(e.target.value)}
            />
          </div>
        </div>

        <div className="fpi-control-group">
          <span>{t.browser.sizeLabel}</span>
          <SegmentedControl
            size="sm"
            value={snappedSizeValue}
            onValueChange={(v) => onPreviewSizeChange(Number(v))}
            items={SIZE_PRESETS.map((sz) => ({ value: String(sz), label: `${sz}` }))}
          />
          <div className="fpi-slider-wrap">
            <Slider
              min={16}
              max={64}
              value={previewSize}
              onValueChange={onPreviewSizeChange}
              aria-label="Icon size"
            />
          </div>
          <span className="mono">{previewSize}px</span>
        </div>

        <div className="fpi-control-group">
          <span>
            {bulkMode ? t.browser.bulkDone : t.browser.bulkSelect}
            {bulkSelection.size > 0 ? ` (${bulkSelection.size})` : ''}
          </span>
          <Switch
            checked={bulkMode}
            onCheckedChange={setBulkMode}
            aria-label={t.browser.bulkSelect}
          />
        </div>
      </div>

      {hasFilters && (
        <div className="fpi-browser-meta">
          <span>{t.browser.showing(filtered.length, catalog.total)}</span>
          <Button
            size="sm"
            variant="glass"
            onClick={() => {
              onQueryChange('');
              onCategoryChange(null);
              onSetChange(null);
            }}
          >
            {t.browser.resetFilters}
          </Button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="fpi-empty-state">
          <h3>{t.browser.emptyTitle}</h3>
          <p>{t.browser.emptyDesc}</p>
          <Button
            variant="glass"
            onClick={() => {
              onQueryChange('');
              onCategoryChange(null);
              onSetChange(null);
            }}
          >
            {t.browser.resetFilters}
          </Button>
        </div>
      ) : (
        <div className="fpi-icons-grid">
          {filtered.map((icon) => {
            const isSelected = bulkSelection.has(icon.slug);
            const colorProp = previewColor === 'currentColor' ? '' : ` color="${previewColor}"`;
            const reactSnippet = `<${icon.componentName} size={${previewSize}}${colorProp} />`;

            return (
              <ContextMenu
                key={icon.slug}
                aria-label={lang === 'zh' ? icon.zh : icon.en}
                items={[
                  {
                    label: t.browser.copySvg,
                    onSelect: () =>
                      copyText(icon.slug, buildSvgString(icon, { size: previewSize, color: previewColor })),
                  },
                  {
                    label: t.browser.copyReact,
                    onSelect: () => copyText(icon.slug, reactSnippet),
                  },
                  {
                    label: t.modal.copySlug,
                    onSelect: () => copyText(icon.slug, icon.slug),
                  },
                  {
                    label: t.modal.downloadSvg,
                    onSelect: () => downloadSvgFile(icon, previewSize, previewColor),
                  },
                  'separator',
                  {
                    label: isSelected ? t.modal.removeFromCollection : t.modal.addToCollection,
                    onSelect: () => onToggleBulkItem(icon.slug),
                  },
                ]}
              >
                <div
                  role="button"
                  tabIndex={0}
                  className={`fpi-icon-tile ${isSelected ? 'selected' : ''}`}
                  onClick={() => {
                    if (bulkMode) onToggleBulkItem(icon.slug);
                    else onSelectIcon(icon);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (bulkMode) onToggleBulkItem(icon.slug);
                      else onSelectIcon(icon);
                    }
                  }}
                >
                  <div className="fpi-tile-actions">
                    <button
                      type="button"
                      className="fpi-tile-mini-btn"
                      title={t.browser.copySvg}
                      onClick={(e) => handleQuickCopy(e, icon)}
                    >
                      {copiedSlug === icon.slug ? '✓' : '⧉'}
                    </button>
                    <button
                      type="button"
                      className="fpi-tile-mini-btn"
                      title={isSelected ? t.modal.removeFromCollection : t.modal.addToCollection}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleBulkItem(icon.slug);
                      }}
                    >
                      {isSelected ? '★' : '☆'}
                    </button>
                  </div>

                  <div className="fpi-tile-glyph" style={{ color: previewColor }}>
                    <IconGlyph icon={icon} size={previewSize} color={previewColor} />
                  </div>

                  <div className="fpi-tile-labels">
                    <div className="fpi-tile-name" title={lang === 'zh' ? icon.zh : icon.en}>
                      {lang === 'zh' ? icon.zh : icon.en}
                    </div>
                    <div className="fpi-tile-slug" title={icon.slug}>
                      {icon.slug}
                    </div>
                  </div>
                </div>
              </ContextMenu>
            );
          })}
        </div>
      )}

      {bulkSelection.size > 0 && (
        <Glass className="fpi-bulk-dock">
          <span>{t.browser.selectedCount(bulkSelection.size)}</span>
          <Button variant="filled" size="sm" loading={zipBusy} onClick={handleDownloadZip}>
            {t.browser.downloadZip}
          </Button>
          <Button variant="glass" size="sm" onClick={onClearBulk}>
            {t.browser.clearSelection}
          </Button>
        </Glass>
      )}
    </div>
  );
}
