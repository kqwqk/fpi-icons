import { useEffect, useMemo, useState } from 'react';
import { SidebarInset, SidebarProvider, Spinner } from 'glisse';
import { AppSidebar } from './components/AppSidebar';
import { DocsPage } from './components/DocsPage';
import { HomePage } from './components/HomePage';
import { IconModal } from './components/IconModal';
import { IconsBrowser } from './components/IconsBrowser';
import { SetsPage } from './components/SetsPage';
import { SkillPage } from './components/SkillPage';
import { TopUtilityBar } from './components/TopUtilityBar';
import { getCopy } from './i18n';
import type { CatalogData, IconItem, Lang, PageTab, Theme } from './types';

function readInitialTheme(): Theme {
  const saved = localStorage.getItem('fpi-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readInitialLang(): Lang {
  const saved = localStorage.getItem('fpi-lang');
  if (saved === 'zh' || saved === 'en') return saved;
  return 'zh';
}

export function App() {
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [lang, setLang] = useState<Lang>(readInitialLang);
  const [theme, setTheme] = useState<Theme>(readInitialTheme);
  const [tab, setTab] = useState<PageTab>(() => {
    const p = new URLSearchParams(window.location.search);
    const t = p.get('tab');
    if (t === 'icons' || t === 'sets' || t === 'docs' || t === 'skill' || t === 'home') return t;
    if (p.get('icon') || p.get('set') || p.get('cat')) return 'icons';
    return 'home';
  });

  const [query, setQuery] = useState(() => new URLSearchParams(window.location.search).get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    () => new URLSearchParams(window.location.search).get('cat'),
  );
  const [selectedSet, setSelectedSet] = useState<string | null>(
    () => new URLSearchParams(window.location.search).get('set'),
  );
  const [previewColor, setPreviewColor] = useState('currentColor');
  const [previewSize, setPreviewSize] = useState(28);
  const [bulkSelection, setBulkSelection] = useState<Set<string>>(() => new Set());
  const [activeIconSlug, setActiveIconSlug] = useState<string | null>(
    () => new URLSearchParams(window.location.search).get('icon'),
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('fpi-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('fpi-lang', lang);
  }, [lang]);

  useEffect(() => {
    fetch('./data/index.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: CatalogData) => setCatalog(data))
      .catch((err) => setError(String(err)));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (tab !== 'home') params.set('tab', tab);
    if (tab === 'icons') {
      if (query) params.set('q', query);
      if (selectedCategory) params.set('cat', selectedCategory);
      if (selectedSet) params.set('set', selectedSet);
    }
    if (activeIconSlug) params.set('icon', activeIconSlug);
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', nextUrl);
  }, [tab, query, selectedCategory, selectedSet, activeIconSlug]);

  const activeIcon = useMemo(() => {
    if (!catalog || !activeIconSlug) return null;
    return catalog.icons.find((i) => i.slug === activeIconSlug) || null;
  }, [catalog, activeIconSlug]);

  const activeCategory = useMemo(() => {
    if (!catalog || !activeIcon) return undefined;
    return catalog.categories.find((c) => c.id === activeIcon.category);
  }, [catalog, activeIcon]);

  const activeFilterLabel = useMemo(() => {
    if (!catalog) return undefined;
    if (selectedCategory) {
      const cat = catalog.categories.find((c) => c.id === selectedCategory);
      if (cat) return lang === 'zh' ? cat.zh : cat.en;
    }
    if (selectedSet) {
      const setObj = catalog.sets.find((s) => s.id === selectedSet);
      if (setObj) return lang === 'zh' ? setObj.zh : setObj.en;
    }
    return undefined;
  }, [catalog, selectedCategory, selectedSet, lang]);

  function handleNavigate(nextTab: PageTab, filter?: { setId?: string; catId?: string }) {
    setTab(nextTab);
    if (filter?.setId !== undefined) {
      setSelectedSet(filter.setId || null);
      setSelectedCategory(null);
    }
    if (filter?.catId !== undefined) {
      setSelectedCategory(filter.catId || null);
      setSelectedSet(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleToggleBulk(slug: string) {
    setBulkSelection((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  const t = getCopy(lang);

  if (error) {
    return (
      <div className="fpi-main" style={{ paddingTop: 64 }}>
        <div className="fpi-empty-state">Failed to load icon catalog: {error}</div>
      </div>
    );
  }

  if (!catalog) {
    return (
      <div
        className="fpi-main"
        style={{ paddingTop: 96, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10 }}
      >
        <Spinner size="md" aria-label="Loading" />
        <span style={{ color: 'var(--muted)' }}>Loading FPI Icons...</span>
      </div>
    );
  }

  return (
    <SidebarProvider className="fpi-shell" breakpoint={880}>
      <AppSidebar
        catalog={catalog}
        lang={lang}
        tab={tab}
        query={query}
        selectedCategory={selectedCategory}
        selectedSet={selectedSet}
        onNavigate={handleNavigate}
        onSearchChange={setQuery}
      />

      <SidebarInset>
        <TopUtilityBar
          lang={lang}
          theme={theme}
          tab={tab}
          totalIcons={catalog.total}
          selectedLabel={activeFilterLabel}
          onToggleLang={() => setLang((l) => (l === 'zh' ? 'en' : 'zh'))}
          onToggleTheme={() => setTheme((th) => (th === 'light' ? 'dark' : 'light'))}
          onGoHome={() => handleNavigate('home')}
        />

        <div className={`fpi-main ${tab === 'icons' ? 'wide' : ''}`}>
          {tab === 'home' && (
            <HomePage
              catalog={catalog}
              lang={lang}
              onNavigate={handleNavigate}
              onSelectIcon={(ic: IconItem) => setActiveIconSlug(ic.slug)}
            />
          )}

          {tab === 'icons' && (
            <IconsBrowser
              catalog={catalog}
              lang={lang}
              query={query}
              onQueryChange={setQuery}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              selectedSet={selectedSet}
              onSetChange={setSelectedSet}
              previewColor={previewColor}
              onPreviewColorChange={setPreviewColor}
              previewSize={previewSize}
              onPreviewSizeChange={setPreviewSize}
              bulkSelection={bulkSelection}
              onToggleBulkItem={handleToggleBulk}
              onClearBulk={() => setBulkSelection(new Set())}
              onSelectIcon={(ic) => setActiveIconSlug(ic.slug)}
            />
          )}

          {tab === 'sets' && (
            <SetsPage
              catalog={catalog}
              lang={lang}
              onOpenSet={(setId) => handleNavigate('icons', { setId })}
              onSelectIcon={(ic) => setActiveIconSlug(ic.slug)}
            />
          )}

          {tab === 'docs' && <DocsPage lang={lang} />}
          {tab === 'skill' && <SkillPage lang={lang} />}

          <footer className="fpi-footer">
            <span>{t.footer.license}</span>
            <span>{t.footer.desc}</span>
          </footer>
        </div>
      </SidebarInset>

      {activeIcon && (
        <IconModal
          icon={activeIcon}
          category={activeCategory}
          lang={lang}
          size={previewSize}
          color={previewColor}
          isSelected={bulkSelection.has(activeIcon.slug)}
          onToggleSelected={() => handleToggleBulk(activeIcon.slug)}
          onCategoryClick={(catId) => handleNavigate('icons', { catId })}
          onKeywordClick={(kw) => {
            setTab('icons');
            setQuery(kw);
          }}
          onClose={() => setActiveIconSlug(null)}
        />
      )}
    </SidebarProvider>
  );
}
