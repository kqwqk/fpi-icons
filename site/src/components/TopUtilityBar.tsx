import { Button, Glass, SegmentedControl, SidebarTrigger, Slider, useSidebar } from 'glisse';
import { getCopy } from '../i18n';
import type { IconStyle, Lang, PageTab, Theme } from '../types';

const COLOR_PRESETS = [
  { id: 'ink', value: 'currentColor', swatch: 'var(--fg)' },
  { id: 'blue', value: '#0088FF', swatch: '#0088FF' },
  { id: 'emerald', value: '#34C759', swatch: '#34C759' },
  { id: 'teal', value: '#0D9488', swatch: '#0D9488' },
  { id: 'amber', value: '#F59E0B', swatch: '#F59E0B' },
  { id: 'violet', value: '#AF52DE', swatch: '#AF52DE' },
];

interface TopUtilityBarProps {
  lang: Lang;
  theme: Theme;
  tab: PageTab;
  selectedLabel?: string;
  iconStyle: IconStyle;
  onIconStyleChange: (style: IconStyle) => void;
  previewColor: string;
  onPreviewColorChange: (color: string) => void;
  previewSize: number;
  onPreviewSizeChange: (size: number) => void;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onGoHome: () => void;
}

export function TopUtilityBar({
  lang,
  theme,
  tab,
  selectedLabel,
  iconStyle,
  onIconStyleChange,
  previewColor,
  onPreviewColorChange,
  previewSize,
  onPreviewSizeChange,
  onToggleLang,
  onToggleTheme,
  onGoHome,
}: TopUtilityBarProps) {
  const t = getCopy(lang);
  const { open, isMobile } = useSidebar();
  const showTrigger = isMobile || !open;

  const currentLabel =
    tab === 'icons' && selectedLabel
      ? selectedLabel
      : tab === 'home'
        ? t.nav.home
        : tab === 'icons'
          ? t.nav.icons
          : tab === 'sets'
            ? t.nav.sets
            : tab === 'docs'
              ? t.nav.docs
              : t.nav.skill;

  return (
    <header className="site-bar">
      <div className="site-bar-left">
        <div className={showTrigger ? '' : 'site-bar-trigger-hidden'}>
          <SidebarTrigger size="sm" aria-label={t.nav.toggleSidebar} />
        </div>
        {tab === 'icons' ? (
          <div className="fpi-topbar-controls">
            <SegmentedControl
              size="sm"
              value={iconStyle}
              onValueChange={(v) => onIconStyleChange(v as IconStyle)}
              items={[
                { value: 'fill', label: t.browser.styleFill },
                { value: 'line', label: t.browser.styleLine },
              ]}
            />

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
        ) : (
          showTrigger && (
            <Glass className="fpi-utility-capsule">
              <Button size="sm" variant="glass" onClick={onGoHome}>
                {t.brand}
              </Button>
              <span className="fpi-capsule-pill">{currentLabel}</span>
            </Glass>
          )
        )}
      </div>

      <div className="site-bar-right">
        <Glass className="fpi-utility-capsule">
          <span className="fpi-capsule-pill mono">v0.1</span>
          <a
            className="fpi-capsule-icon-link"
            href="https://github.com/kqwqk/fpi-icons"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub Repository"
            title="GitHub · kqwqk/fpi-icons"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2.16c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.04 11.04 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
          </a>
          <Button
            size="sm"
            variant="glass"
            onClick={onToggleLang}
            aria-label="Switch Language"
            title="Switch Language"
          >
            {lang === 'zh' ? 'EN' : '中文'}
          </Button>
          <Button
            size="sm"
            variant="glass"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Dark mode' : 'Light mode'}
            icon={
              theme === 'light' ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              )
            }
          />
        </Glass>
      </div>
    </header>
  );
}
