import { useMemo } from 'react';
import { Button } from 'glisse';
import { getCopy } from '../i18n';
import type { CatalogData, IconItem, Lang } from '../types';
import { IconGlyph } from './IconGlyph';

interface SetsPageProps {
  catalog: CatalogData;
  lang: Lang;
  onOpenSet: (setId: string) => void;
  onSelectIcon: (icon: IconItem) => void;
}

export function SetsPage({ catalog, lang, onOpenSet, onSelectIcon }: SetsPageProps) {
  const t = getCopy(lang);
  const iconMap = useMemo(() => {
    const map = new Map<string, IconItem>();
    for (const ic of catalog.icons) map.set(ic.slug, ic);
    return map;
  }, [catalog.icons]);

  return (
    <main>
      <div className="fpi-article-header">
        <h1>{t.sets.title}</h1>
        <p className="fpi-lead">{t.sets.subtitle}</p>
      </div>

      <div className="fpi-sets-grid">
        {catalog.sets.map((s) => {
          const sampleIcons = s.icons
            .slice(0, 10)
            .map((slug) => iconMap.get(slug))
            .filter(Boolean) as IconItem[];
          return (
            <div key={s.id} className="fpi-set-card">
              <div className="fpi-set-head">
                <span className="fpi-set-title">{lang === 'zh' ? s.zh : s.en}</span>
                <span className="fpi-pill mono">{t.sets.countLabel(s.icons.length)}</span>
              </div>
              <p className="fpi-set-desc">
                {lang === 'zh' ? s.descriptionZh || s.description : s.description}
              </p>
              <div
                className="fpi-set-samples"
                style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}
              >
                {sampleIcons.map((ic) => (
                  <button
                    key={ic.slug}
                    className="fpi-glyph-btn"
                    title={lang === 'zh' ? ic.zh : ic.en}
                    onClick={() => onSelectIcon(ic)}
                  >
                    <IconGlyph icon={ic} size={22} />
                  </button>
                ))}
              </div>
              <div>
                <Button size="sm" variant="glass" onClick={() => onOpenSet(s.id)}>
                  {t.sets.openInBrowser} →
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
