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
// <fpi-icon name="aquaculture" size="24" color="#0088FF"></fpi-icon>`,
  svg: `<img src="node_modules/fpi-icons-static/icons/aquaculture.svg" width="24" height="24" alt="Aquaculture" />`,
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
      </div>

      <section>
        <h2>{t.docs.quickStartTitle}</h2>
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

          <div className="fpi-docs-install-row">
            <code>{INSTALL_SNIPPETS[stack]}</code>
            <Button size="sm" variant="glass" onClick={() => copySnippet('install', INSTALL_SNIPPETS[stack])}>
              {copiedId === 'install' ? t.browser.copied : t.modal.copyCode}
            </Button>
          </div>

          <pre className="fpi-code-pre">
            <code>{USAGE_SNIPPETS[stack]}</code>
          </pre>
        </div>
      </section>

      <section>
        <h2>{t.docs.specTitle}</h2>
        <ul>
          {t.docs.specPoints.map((pt, idx) => (
            <li key={idx}>{pt}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
