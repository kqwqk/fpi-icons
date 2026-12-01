import { useMemo, useRef, useState } from 'react';
import { Button, ContextMenu, SearchField, Slider, Toolbar, ToolbarTitle } from 'glisse';
import { getCopy } from '../i18n';
import type { CatalogData, IconItem, Lang } from '../types';
import { buildSvgString, downloadSvgFile } from '../utils/svg';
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
  onSelectIcon: (icon: IconItem) => void;
}

const COLOR_PRESETS = [
  { id: 'ink', value: 'currentColor', swatch: '#0a0a0a' },
  { id: 'blue', value: '#0088FF', swatch: '#0088FF' },
  { id: 'emerald', value: '#34C759', swatch: '#34C759' },
  { id: 'teal', value: '#0D9488', swatch: '#0D9488' },
  { id: 'amber', value: '#F59E0B', swatch: '#F59E0B' },
  { id: 'violet', value: '#AF52DE', swatch: '#AF52DE' },
];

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
  onSelectIcon,
}: IconsBrowserProps) {
  const t = getCopy(lang);
  const searchRef = useRef<HTMLInputElement>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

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

  function resetAllFilters() {
    onQueryChange('');
    onCategoryChange(null);
    onSetChange(null);
  }

  const hasFilters = Boolean(query || selectedCategory || selectedSet);

  return (
    <div>
      <div className="fpi-browser-toolbar-wrap" data-glisse-backdrop="true">
        <Toolbar
          aria-label="Icons Toolbar"
          items={[
            <ToolbarTitle key="title" title={activeTitle} subtitle={`${filtered.length}`} />,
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
            hasFilters ? (
              <Button key="reset" size="sm" variant="glass" onClick={resetAllFilters}>
                {t.browser.resetFilters}
              </Button>
            ) : null,
          ]}
        />
      </div>

      <div className="fpi-browser-controls">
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
        </div>

        <div className="fpi-control-group">
          <div className="fpi-slider-wrap">
            <Slider
              min={16}
              max={48}
              value={previewSize}
              onValueChange={onPreviewSizeChange}
              aria-label="Icon size"
            />
          </div>
          <span className="mono">{previewSize}px</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="fpi-empty-state">
          <h3>{t.browser.emptyTitle}</h3>
          <Button variant="glass" onClick={resetAllFilters}>
            {t.browser.resetFilters}
          </Button>
        </div>
      ) : (
        <div className="fpi-icons-grid">
          {filtered.map((icon) => {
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
                    label: t.browser.copySlug,
                    onSelect: () => copyText(icon.slug, icon.slug),
                  },
                  {
                    label: t.browser.downloadSvg,
                    onSelect: () => downloadSvgFile(icon, previewSize, previewColor),
                  },
                ]}
              >
                <div
                  role="button"
                  tabIndex={0}
                  className="fpi-icon-tile"
                  onClick={() => onSelectIcon(icon)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectIcon(icon);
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
    </div>
  );
}
