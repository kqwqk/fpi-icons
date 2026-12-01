import { useState } from 'react';
import { Button } from 'glisse';
import { getCopy } from '../i18n';
import type { Lang } from '../types';

export function SkillPage({ lang }: { lang: Lang }) {
  const t = getCopy(lang);
  const [copied, setCopied] = useState(false);

  const agentPrompt =
    lang === 'zh'
      ? `请使用 FPI Icons 图标库：\n1. 根据项目技术栈安装 fpi-icons-react / fpi-icons-vue / fpi-icons / fpi-icons-static。\n2. 读取站点 ./data/index.json（或仓库 metadata/icons.json）按中英文名称与关键词匹配所需图标。\n3. 保持 size 与 currentColor 继承父级文本颜色；如需新增图标，请严格遵循 SKILL.md 与 docs/DESIGN_SPEC.md 的 32×32 Fill 纯色规范并运行 npm run validate。`
      : `Use FPI Icons in this project:\n1. Install fpi-icons-react, fpi-icons-vue, fpi-icons, or fpi-icons-static matching the stack.\n2. Query ./data/index.json (or metadata/icons.json) by English/Chinese keywords to pick exact icon componentName / slug.\n3. Inherit color via currentColor; when authoring new icons, follow SKILL.md + docs/DESIGN_SPEC.md (32x32 monochrome fill) and run npm run validate.`;

  function copyPrompt() {
    navigator.clipboard?.writeText(agentPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <main className="fpi-prose">
      <div className="fpi-article-header">
        <h1>{t.skill.title}</h1>
        <p className="fpi-lead">{t.skill.subtitle}</p>
      </div>

      <section>
        <h2>{t.skill.workflowTitle}</h2>
        <ul>
          {t.skill.workflows.map((w, idx) => (
            <li key={idx}>{w}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{t.skill.catalogTitle}</h2>
        <p style={{ color: 'var(--fg-secondary)' }}>{t.skill.catalogDesc}</p>
        <div className="fpi-code-block">
          <pre className="fpi-code-pre">
            <code>{`./data/index.json`}</code>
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
            <code>{`# Claude Code
mkdir -p ~/.claude/skills && cp -R /path/to/fpi-icons ~/.claude/skills/fpi-icons

# Codex / Antigravity
mkdir -p ~/.agents/skills && cp -R /path/to/fpi-icons ~/.agents/skills/fpi-icons`}</code>
          </pre>
        </div>
      </section>
    </main>
  );
}
