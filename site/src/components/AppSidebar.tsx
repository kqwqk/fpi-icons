import { useEffect, useMemo, useRef } from 'react';
import {
  SearchField,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from 'glisse';
import { getCopy } from '../i18n';
import type { CatalogData, IconItem, Lang, PageTab } from '../types';
import { IconGlyph } from './IconGlyph';

interface AppSidebarProps {
  catalog: CatalogData;
  lang: Lang;
  tab: PageTab;
  query: string;
  selectedCategory: string | null;
  selectedSet: string | null;
  onNavigate: (tab: PageTab, filter?: { setId?: string; catId?: string }) => void;
  onSearchChange: (q: string) => void;
}

const CATEGORY_ICON_SLUGS: Record<string, string> = {
  ui: 'settings',
  navigation: 'compass',
  alerts: 'alert-circle',
  'admin-badges': 'shield-check',
  water: 'water-quality',
  air: 'air-station',
  ecology: 'forest',
  'weather-marine': 'sunny',
  industry: 'enterprise',
  transport: 'car',
  civic: 'community',
  'data-tech': 'radar',
};

const SET_ICON_SLUGS: Record<string, string> = {
  'admin-core': 'home',
  'water-conservancy': 'river',
  'env-monitoring': 'air-station',
  'emergency-safety': 'alert-triangle',
  'gis-map': 'map-pin',
  'ecology-park': 'forest',
  'smart-industry': 'drone',
};

export function AppSidebar({
  catalog,
  lang,
  tab,
  query,
  selectedCategory,
  selectedSet,
  onNavigate,
  onSearchChange,
}: AppSidebarProps) {
  const t = getCopy(lang);
  const { setOpenMobile, isMobile } = useSidebar();
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
      if (e.key === '/' && !isEditing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const iconMap = useMemo(() => {
    const map = new Map<string, IconItem>();
    for (const ic of catalog.icons) map.set(ic.slug, ic);
    return map;
  }, [catalog.icons]);

  const catCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ic of catalog.icons) {
      counts[ic.category] = (counts[ic.category] || 0) + 1;
    }
    return counts;
  }, [catalog.icons]);

  const fallbackIcon = catalog.icons[0];
  function pickGlyph(slug: string, catFallback?: string): IconItem | undefined {
    return (
      iconMap.get(slug) ||
      (catFallback ? catalog.icons.find((i) => i.category === catFallback) : undefined) ||
      fallbackIcon
    );
  }

  function closeMobileIfNeeded() {
    if (isMobile) setOpenMobile(false);
  }

  const navOverview: { id: PageTab; label: string; glyph?: IconItem; badge?: number }[] = [
    { id: 'home', label: t.nav.home, glyph: pickGlyph('home') },
    { id: 'icons', label: t.nav.icons, glyph: pickGlyph('search'), badge: catalog.total },
    { id: 'sets', label: t.nav.sets, glyph: pickGlyph('kanban-board'), badge: catalog.sets.length },
    { id: 'docs', label: t.nav.docs, glyph: pickGlyph('study-base') },
    { id: 'skill', label: t.nav.skill, glyph: pickGlyph('ai') },
  ];

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="fpi-sidebar-header">
        <div className="fpi-sidebar-brand-row">
          <button
            className="fpi-brand-link"
            onClick={() => {
              onNavigate('home');
              closeMobileIfNeeded();
            }}
          >
            <span className="fpi-brand-mark" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 32 32" fill="currentColor">
                <rect x="3" y="3" width="11" height="11" rx="3" />
                <rect x="18" y="3" width="11" height="11" rx="3" opacity="0.55" />
                <rect x="3" y="18" width="11" height="11" rx="3" opacity="0.75" />
                <circle cx="23.5" cy="23.5" r="5.5" />
              </svg>
            </span>
            <span>{t.brand}</span>
            <span className="fpi-version-tag">v{catalog.version}</span>
          </button>

          <SidebarTrigger size="sm" aria-label={t.nav.toggleSidebar} />
        </div>

        <SearchField
          ref={searchRef}
          size="sm"
          value={query}
          placeholder={t.browser.searchPlaceholder}
          trailing={!query ? <kbd className="fpi-kbd">/</kbd> : undefined}
          onValueChange={(val) => {
            onSearchChange(val);
            if (tab !== 'icons' && val.trim().length > 0) {
              onNavigate('icons');
            }
          }}
        />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t.nav.overviewGroup}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navOverview.map((item) => {
                const isAllIconsActive =
                  item.id === 'icons' && tab === 'icons' && !selectedCategory && !selectedSet;
                const isActive = item.id === 'icons' ? isAllIconsActive : tab === item.id;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => {
                        if (item.id === 'icons') {
                          onNavigate('icons', { setId: '', catId: '' });
                        } else {
                          onNavigate(item.id);
                        }
                        closeMobileIfNeeded();
                      }}
                    >
                      {item.glyph && <IconGlyph icon={item.glyph} size={18} />}
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.badge !== undefined && <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>{t.browser.categoriesTitle}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {catalog.categories.map((cat) => {
                const glyph = pickGlyph(CATEGORY_ICON_SLUGS[cat.id] || 'settings', cat.id);
                const isActive = tab === 'icons' && selectedCategory === cat.id;
                return (
                  <SidebarMenuItem key={cat.id}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => {
                        onNavigate('icons', { catId: cat.id });
                        closeMobileIfNeeded();
                      }}
                    >
                      {glyph && <IconGlyph icon={glyph} size={18} />}
                      <span>{lang === 'zh' ? cat.zh : cat.en}</span>
                    </SidebarMenuButton>
                    <SidebarMenuBadge>{catCounts[cat.id] || 0}</SidebarMenuBadge>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>{t.browser.setsTitle}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {catalog.sets.map((s) => {
                const glyph = pickGlyph(SET_ICON_SLUGS[s.id] || s.icons[0] || 'home');
                const isActive = tab === 'icons' && selectedSet === s.id;
                return (
                  <SidebarMenuItem key={s.id}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => {
                        onNavigate('icons', { setId: s.id });
                        closeMobileIfNeeded();
                      }}
                    >
                      {glyph && <IconGlyph icon={glyph} size={18} />}
                      <span>{lang === 'zh' ? s.zh : s.en}</span>
                    </SidebarMenuButton>
                    <SidebarMenuBadge>{s.icons.length}</SidebarMenuBadge>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className="fpi-sidebar-foot-text">
          <span>FPI Icons · Fill</span>
          <span className="mono">{catalog.total} SVGs</span>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
