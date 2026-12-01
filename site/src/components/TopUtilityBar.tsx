import { Button, Glass, SidebarTrigger, useSidebar } from 'glisse';
import { getCopy } from '../i18n';
import type { Lang, PageTab, Theme } from '../types';

interface TopUtilityBarProps {
  lang: Lang;
  theme: Theme;
  tab: PageTab;
  totalIcons: number;
  selectedLabel?: string;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onGoHome: () => void;
}

export function TopUtilityBar({
  lang,
  theme,
  tab,
  totalIcons,
  selectedLabel,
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
        {showTrigger && (
          <Glass className="fpi-utility-capsule">
            <Button size="sm" variant="glass" onClick={onGoHome}>
              {t.brand}
            </Button>
            <span className="fpi-capsule-pill">{currentLabel}</span>
          </Glass>
        )}
      </div>

      <div className="site-bar-right">
        <Glass className="fpi-utility-capsule">
          <span className="fpi-capsule-pill mono">v0.1 · {totalIcons}</span>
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
