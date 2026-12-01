import { useState } from 'react';
import { Button, SegmentedControl } from 'glisse';
import { getCopy } from '../i18n';
import type { Lang } from '../types';

type StackTab = 'react' | 'vue' | 'js' | 'svg';

const INSTALL_SNIPPETS: Record<StackTab, string> = {
  react: 'npm i fpi-icons-react',
  vue: 'npm i fpi-icons-vue',
  js: 'npm i fpi-icons',
  svg: 'npm i fpi-icons-static',
};

const USAGE_SNIPPETS: Record<StackTab, string> = {
  react: `import { Aquaculture, ShieldCheck } from "fpi-icons-react";

<Aquaculture size={24} className="text-sky-600" />
<ShieldCheck size={32} color="#34C759" title="Safe" />`,
  vue: `<script setup>
import { Aquaculture } from "fpi-icons-vue";
</script>

<template>
  <Aquaculture :size="24" color="#0088FF" />
</template>`,
  js: `import { createIcon, Aquaculture } from "fpi-icons";
import "fpi-icons/element";

document.body.append(createIcon(Aquaculture, { size: 24 }));
// Or HTML Web Component:
// <fpi-icon name="aquaculture" size="24" color="#0088FF"></fpi-icon>`,
  svg: `<!-- Direct static 32x32 monochrome SVG -->
<img src="node_modules/fpi-icons-static/icons/aquaculture.svg" width="24" height="24" alt="Aquaculture" />`,
};

export function DocsPage({ lang }: { lang: Lang }) {
  const t = getCopy(lang);
  const [stack, setStack] = useState<StackTab>('react');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  function copySnippet(id: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1400);
  }

  return (
    <main className="fpi-prose">
      <div className="fpi-article-header">
        <h1>{t.docs.title}</h1>
        <p className="fpi-lead">{t.docs.subtitle}</p>
      </div>

      <section>
        <h2>{t.docs.installTitle}</h2>
        <div className="fpi-code-block">
          <div className="fpi-code-head">
            <SegmentedControl
              size="sm"
              value={stack}
              onValueChange={(v) => setStack(v as StackTab)}
              items={[
                { value: 'react', label: 'React' },
                { value: 'vue', label: 'Vue' },
                { value: 'js', label: 'JS' },
                { value: 'svg', label: 'SVG' },
              ]}
            />
            <Button size="sm" variant="glass" onClick={() => copySnippet('install', INSTALL_SNIPPETS[stack])}>
              {copiedId === 'install' ? t.browser.copied : 'Copy'}
            </Button>
          </div>
          <pre className="fpi-code-pre">
            <code>{INSTALL_SNIPPETS[stack]}</code>
          </pre>
        </div>
      </section>

      <section>
        <h2>{t.docs.usageTitle}</h2>
        <div className="fpi-code-block">
          <div className="fpi-code-head">
            <SegmentedControl
              size="sm"
              value={stack}
              onValueChange={(v) => setStack(v as StackTab)}
              items={[
                { value: 'react', label: 'React' },
                { value: 'vue', label: 'Vue' },
                { value: 'js', label: 'JS' },
                { value: 'svg', label: 'SVG' },
              ]}
            />
            <Button size="sm" variant="glass" onClick={() => copySnippet('usage', USAGE_SNIPPETS[stack])}>
              {copiedId === 'usage' ? t.browser.copied : t.modal.copyCode}
            </Button>
          </div>
          <pre className="fpi-code-pre">
            <code>{USAGE_SNIPPETS[stack]}</code>
          </pre>
        </div>
      </section>

      <section>
        <h2>{t.docs.a11yTitle}</h2>
        <p style={{ color: 'var(--fg-secondary)', margin: 0 }}>{t.docs.a11yBody}</p>
      </section>

      <section>
        <h2>{t.docs.specTitle}</h2>
        <ul>
          {t.docs.specPoints.map((pt, idx) => (
            <li key={idx}>{pt}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{t.docs.roadmapTitle}</h2>
        <p style={{ color: 'var(--fg-secondary)', margin: 0 }}>{t.docs.roadmapBody}</p>
      </section>
    </main>
  );
}
