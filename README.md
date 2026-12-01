# FPI Icons

[中文](#中文简介) | [English](#english)

---

## 中文简介

**FPI Icons** 是一个基于 **FPI Admin Template** 真实业务沉淀而来的开源纯色图标库（MIT 协议）。

- **v0.1 定位**：专注 **纯色单色（`currentColor`）· Fill 实心风格 · 静止无动画** 矢量图标，共收录 **420** 个高质量 `32×32` 图标。
- **行业覆盖**：除通用后台 UI、导航、告警与图表外，深度覆盖 **智慧环保监测、水环境与水利、大气与污染源、GIS 地图标注、工业园区与设备、生态农林牧渔、智慧城市** 等场景，并整理为 7 套开箱即用的 **Icon Sets**。
- **多框架支持**：
  - `fpi-icons-react`：React 18 / 19 组件（ESM + CJS、SSR 安全、Tree-shakable、完整 TypeScript 类型）
  - `fpi-icons-vue`：Vue 3 组件（`h()` 渲染函数、SSR 安全、完整 TypeScript 类型）
  - `fpi-icons`：无框架 JS API（`createIcon` / `renderIconToString`）与 `<fpi-icon>` Web Component
  - `fpi-icons-static`：归一化 `32×32` 纯静态 SVG 文件与 `manifest.json`
- **AI Agent 友好**：内置机器可读索引 `site/public/data/index.json` 与 [`SKILL.md`](./SKILL.md)，方便 Claude Code / Codex / Antigravity 自动选型与按规范扩绘。

### 快速使用

```bash
# React
npm i fpi-icons-react

# Vue 3
npm i fpi-icons-vue

# 原生 JS / Web Component
npm i fpi-icons

# 静态 SVG
npm i fpi-icons-static
```

```tsx
import { Aquaculture, ShieldCheck, WasteSorting } from 'fpi-icons-react';

export function Demo() {
  return (
    <div className="flex gap-3 text-blue-600">
      <Aquaculture size={24} />
      <ShieldCheck size={24} color="#059669" title="安全" />
      <WasteSorting size={32} />
    </div>
  );
}
```

### 本地开发与验证

```bash
npm install
npm run validate       # 校验 420 个 SVG 与元数据规范
npm run build          # 编译生成 4 个 npm 包与站点索引
npm test               # 运行 Vitest 单元测试
npm run preview:sheet  # 生成 16/24/32px 亮暗双色总览图
npm run site:dev       # 启动交互式图标展示官网
```

---

## English

**FPI Icons** is an MIT-licensed open-source icon library distilled from production systems including **FPI Admin Template**.

- **v0.1 Scope**: **420 monochrome (`currentColor`), solid-fill, static (non-animated)** vector icons on a unified `32×32` `viewBox`.
- **Packages**: `fpi-icons-react`, `fpi-icons-vue`, `fpi-icons` (vanilla JS + `<fpi-icon>` Web Component), and `fpi-icons-static`.
- **Domain Coverage**: General admin UI, navigation, charts, GIS map badges, water & hydrology, air quality & emissions, industrial facilities, ecology, weather, and smart city services organized into 12 categories and 7 curated Icon Sets.
- **Design Spec & Agent Skill**: See [`docs/DESIGN_SPEC.md`](./docs/DESIGN_SPEC.md) and [`SKILL.md`](./SKILL.md).

## License

[MIT](./LICENSE) © FPI Icons Contributors
