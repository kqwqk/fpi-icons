import { useMemo, useRef, useState } from 'react';
import { Button, ContextMenu, SearchField } from 'glisse';
import { getCopy } from '../i18n';
import type { CatalogData, IconItem, IconStyle, Lang } from '../types';
import { buildSvgString, downloadSvgFile } from '../utils/svg';
import { IconGlyph } from './IconGlyph';

interface IconsBrowserProps {
  catalog: CatalogData;
  lang: Lang;
  iconStyle: IconStyle;
  onIconStyleChange: (style: IconStyle) => void;
  query: string;
  onQueryChange: (q: string) => void;
  selectedCategory: string | null;
  onCategoryChange: (cat: string | null) => void;
  selectedSet: string | null;
  onSetChange: (setId: string | null) => void;
  previewColor: string;
  previewSize: number;
  onSelectIcon: (icon: IconItem) => void;
}

export function IconsBrowser({
  catalog,
  lang,
  iconStyle,
  onIconStyleChange,
  query,
  onQueryChange,
  selectedCategory,
  onCategoryChange,
  selectedSet,
  onSetChange,
  previewColor,
  previewSize,
  onSelectIcon,
}: IconsBrowserProps) {
  const t = getCopy(lang);
  const searchRef = useRef<HTMLInputElement>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.icons.filter((ic) => {
      if (iconStyle === 'line' && !ic.lineBody) return false;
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
  }, [catalog.icons, iconStyle, query, selectedCategory, selectedSet]);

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
    copyText(
      icon.slug,
      buildSvgString(icon, { size: previewSize, color: previewColor, style: iconStyle }),
    );
  }

  function resetAllFilters() {
    onQueryChange('');
    onCategoryChange(null);
    onSetChange(null);
  }

  return (
    <div>
      <div className="fpi-page-head">
        <h1 className="fpi-page-title">{activeTitle}</h1>
        <SearchField
          ref={searchRef}
          size="md"
          placeholder=""
          aria-label={t.browser.searchPlaceholder}
          value={query}
          onValueChange={onQueryChange}
          className="fpi-page-search"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="fpi-empty-state">
          <h3>{t.browser.emptyTitle}</h3>
          <div style={{ display: 'inline-flex', gap: 8 }}>
            {iconStyle === 'line' && (
              <Button variant="filled" onClick={() => onIconStyleChange('fill')}>
                {t.browser.switchToFill}
              </Button>
            )}
            <Button variant="glass" onClick={resetAllFilters}>
              {t.browser.resetFilters}
            </Button>
          </div>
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
                      copyText(
                        icon.slug,
                        buildSvgString(icon, { size: previewSize, color: previewColor, style: iconStyle }),
                      ),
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
                    onSelect: () => downloadSvgFile(icon, previewSize, previewColor, iconStyle),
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
                    <IconGlyph icon={icon} size={previewSize} color={previewColor} style={iconStyle} />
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
