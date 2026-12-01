import { useState } from 'react';
import { Button } from 'glisse';
import { getCopy } from '../i18n';
import type { Lang } from '../types';

export function SkillPage({ lang }: { lang: Lang }) {
  const t = getCopy(lang);
  const [copied, setCopied] = useState(false);

  const agentPrompt =
    lang === 'zh'
      ? `请使用 FPI Icons 图标库：\n1. 安装 fpi-icons-react / fpi-icons-vue / fpi-icons / fpi-icons-static。\n2. 查询 ./data/index.json 按名称或关键词匹配图标并继承 currentColor。\n3. 新增图标遵循 docs/DESIGN_SPEC.md（32×32 Fill 纯色）并运行 npm run validate。`
      : `Use FPI Icons:\n1. Install fpi-icons-react, fpi-icons-vue, fpi-icons, or fpi-icons-static.\n2. Query ./data/index.json by keyword and inherit color via currentColor.\n3. Follow docs/DESIGN_SPEC.md (32x32 fill) and run npm run validate.`;

  function copyPrompt() {
    navigator.clipboard?.writeText(agentPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <main className="fpi-prose">
      <div className="fpi-article-header">
        <h1>{t.skill.title}</h1>
      </div>

      <section>
        <h2>{t.skill.catalogTitle}</h2>
        <div className="fpi-code-block">
          <pre className="fpi-code-pre">
            <code>./data/index.json</code>
          </pre>
        </div>
      </section>

      <section>
        <h2>{t.skill.promptTitle}</h2>
        <div className="fpi-code-block">
          <div className="fpi-code-head">
            <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
              Prompt
            </span>
            <Button size="sm" variant="glass" onClick={copyPrompt}>
              {copied ? t.browser.copied : t.skill.copyPrompt}
            </Button>
          </div>
          <pre className="fpi-code-pre wrap">
            <code>{agentPrompt}</code>
          </pre>
        </div>
      </section>

      <section>
        <h2>{t.skill.installTitle}</h2>
        <div className="fpi-code-block">
          <pre className="fpi-code-pre">
            <code>{`mkdir -p ~/.claude/skills && cp -R /path/to/fpi-icons ~/.claude/skills/fpi-icons
mkdir -p ~/.agents/skills && cp -R /path/to/fpi-icons ~/.agents/skills/fpi-icons`}</code>
          </pre>
        </div>
      </section>
    </main>
  );
}
