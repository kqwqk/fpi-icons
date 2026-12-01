import { useMemo, useState } from 'react';
import { Button, Glass, SegmentedControl, Slider } from 'glisse';
import { getCopy } from '../i18n';
import type { CatalogData, IconItem, IconStyle, Lang, PageTab } from '../types';
import { IconGlyph } from './IconGlyph';

interface HomePageProps {
  catalog: CatalogData;
  lang: Lang;
  iconStyle: IconStyle;
  onIconStyleChange: (style: IconStyle) => void;
  onNavigate: (tab: PageTab, filter?: { setId?: string; catId?: string }) => void;
  onSelectIcon: (icon: IconItem) => void;
}

const INSTALL_TABS = [
  { id: 'react', label: 'React', cmd: 'npm i fpi-icons-react' },
  { id: 'vue', label: 'Vue', cmd: 'npm i fpi-icons-vue' },
  { id: 'js', label: 'JS', cmd: 'npm i fpi-icons' },
  { id: 'svg', label: 'SVG', cmd: 'npm i fpi-icons-static' },
] as const;

const PREVIEW_COLORS = [
  { id: 'default', value: 'currentColor', swatch: '#0a0a0a' },
  { id: 'blue', value: '#0088FF', swatch: '#0088FF' },
  { id: 'emerald', value: '#34C759', swatch: '#34C759' },
  { id: 'teal', value: '#0D9488', swatch: '#0D9488' },
  { id: 'amber', value: '#F59E0B', swatch: '#F59E0B' },
  { id: 'violet', value: '#AF52DE', swatch: '#AF52DE' },
];

const FEATURED_SLUGS = [
  'home',
  'search',
  'settings',
  'shield-check',
  'cockpit',
  'aquaculture',
  'waste-sorting',
  'river',
  'air-station',
  'drone',
  'robot-dog',
  'water-quality',
  'exhaust-outlet',
  'forest',
  'sunny',
  'map-pin',
  'station-national',
  'radar',
  'enterprise',
  'trend-chart',
];

export function HomePage({
  catalog,
  lang,
  iconStyle,
  onIconStyleChange,
  onNavigate,
  onSelectIcon,
}: HomePageProps) {
  const t = getCopy(lang);
  const [installTab, setInstallTab] = useState<(typeof INSTALL_TABS)[number]['id']>('react');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [previewColor, setPreviewColor] = useState('currentColor');
  const [heroSize, setHeroSize] = useState(26);

  const iconMap = useMemo(() => {
    const map = new Map<string, IconItem>();
    for (const icon of catalog.icons) map.set(icon.slug, icon);
    return map;
  }, [catalog.icons]);

  const featuredIcons = useMemo(() => {
    const list = FEATURED_SLUGS.map((s) => iconMap.get(s)).filter(Boolean) as IconItem[];
    return list.length >= 20 ? list.slice(0, 20) : catalog.icons.slice(0, 20);
  }, [iconMap, catalog.icons]);

  const activeCmd = INSTALL_TABS.find((x) => x.id === installTab)?.cmd ?? '';

  function copyInstall() {
    navigator.clipboard?.writeText(activeCmd);
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 1500);
  }

  return (
    <main>
      <div className="fpi-article-header">
        <h1>{t.hero.title}</h1>
        <p className="fpi-lead">{t.hero.subtitle}</p>
        <div className="fpi-cta-row">
          <Button variant="filled" size="lg" onClick={() => onNavigate('icons')}>
            {t.hero.browseBtn}
          </Button>
          <Button variant="glass" size="lg" onClick={() => onNavigate('docs')}>
            {t.hero.docsBtn}
          </Button>
        </div>
      </div>

      <section className="fpi-preview-card">
        <div className="fpi-preview-head">
          <SegmentedControl
            size="sm"
            value={installTab}
            onValueChange={(v) => setInstallTab(v as (typeof INSTALL_TABS)[number]['id'])}
            items={INSTALL_TABS.map((item) => ({ value: item.id, label: item.label }))}
          />
          <SegmentedControl
            size="sm"
            value={iconStyle}
            onValueChange={(v) => onIconStyleChange(v as IconStyle)}
            items={[
              { value: 'fill', label: t.browser.styleFill },
              { value: 'line', label: t.browser.styleLine },
            ]}
          />
        </div>

        <div className="fpi-preview-cmd">
          <code>{activeCmd}</code>
          <Button size="sm" variant="glass" onClick={copyInstall}>
            {copiedCmd ? t.browser.copied : t.modal.copyCode}
          </Button>
        </div>

        <div className="fpi-dot-stage" data-glisse-backdrop="true">
          <Glass className="fpi-glass-controls-pill" interactive>
            <div className="fpi-swatches">
              {PREVIEW_COLORS.map((c) => (
                <button
                  key={c.id}
                  className={`fpi-swatch ${previewColor === c.value ? 'active' : ''}`}
                  style={{ background: c.swatch }}
                  aria-label={c.id}
                  onClick={() => setPreviewColor(c.value)}
                />
              ))}
            </div>

            <div className="fpi-control-group">
              <div className="fpi-slider-wrap">
                <Slider
                  min={18}
                  max={36}
                  step={2}
                  value={heroSize}
                  onValueChange={setHeroSize}
                  aria-label="Preview icon size"
                />
              </div>
              <span className="mono">{heroSize}px</span>
            </div>
          </Glass>

          <div className="fpi-hero-icon-grid">
            {featuredIcons.map((icon) => (
              <button
                key={icon.slug}
                className="fpi-glyph-btn"
                title={lang === 'zh' ? `${icon.zh} (${icon.slug})` : `${icon.en} (${icon.slug})`}
                onClick={() => onSelectIcon(icon)}
              >
                <IconGlyph icon={icon} size={heroSize} color={previewColor} style={iconStyle} />
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="fpi-section">
        <div className="fpi-section-title">
          <span>{t.hero.setsHeading}</span>
          <Button size="sm" variant="glass" onClick={() => onNavigate('sets')}>
            {t.hero.viewAllSets} →
          </Button>
        </div>

        <div className="fpi-sets-grid">
          {catalog.sets.map((setItem) => {
            const samples = setItem.icons
              .slice(0, 6)
              .map((s) => iconMap.get(s))
              .filter(Boolean) as IconItem[];
            return (
              <button
                key={setItem.id}
                type="button"
                className="fpi-set-card clickable"
                onClick={() => onNavigate('icons', { setId: setItem.id })}
              >
                <div className="fpi-set-head">
                  <span className="fpi-set-title">{lang === 'zh' ? setItem.zh : setItem.en}</span>
                  <span className="fpi-pill mono">{setItem.icons.length}</span>
                </div>
                <div className="fpi-set-samples">
                  {samples.map((ic) => (
                    <IconGlyph key={ic.slug} icon={ic} size={22} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
