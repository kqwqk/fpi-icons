import type { Lang } from './types';

export const copy = {
  zh: {
    brand: 'FPI Icons',
    nav: {
      overviewGroup: '概览',
      home: '首页',
      icons: '全部图标',
      sets: '行业套装',
      docs: '文档',
      skill: 'Agent Skill',
      toggleSidebar: '切换侧边栏',
    },
    hero: {
      title: 'FPI Icons',
      subtitle: '420 枚开源 32×32 单色图标，支持 React、Vue、JS 与 SVG。',
      browseBtn: '浏览图标',
      docsBtn: '文档',
      setsHeading: '行业套装',
      viewAllSets: '全部',
    },
    browser: {
      allIcons: '全部图标',
      setsTitle: '行业套装',
      categoriesTitle: '分类',
      searchPlaceholder: '搜索图标...',
      resetFilters: '重置',
      emptyTitle: '未找到图标',
      copySvg: '复制 SVG',
      copyReact: '复制 React',
      copySlug: '复制名称',
      downloadSvg: '下载 SVG',
      copied: '已复制',
    },
    modal: {
      previewAuto: '自动',
      previewLight: '浅色',
      previewDark: '深色',
      copySvg: '复制 SVG',
      downloadSvg: '下载 SVG',
      downloadPng: '下载 PNG',
      copyCode: '复制',
    },
    sets: {
      title: '行业套装',
      openInBrowser: '查看',
    },
    docs: {
      title: '文档',
      quickStartTitle: '快速开始',
      specTitle: '规范',
      specPoints: [
        '统一 32×32 viewBox，默认渲染 24px',
        'currentColor 单色实心填充，无描边无动效',
        'ESM / CJS 按需引入，支持 SSR 与 Tree-shaking',
      ],
    },
    skill: {
      title: 'Agent Skill',
      catalogTitle: '索引',
      promptTitle: 'Prompt',
      copyPrompt: '复制',
      installTitle: '安装',
    },
    footer: {
      license: 'FPI Icons · MIT',
      desc: 'Built with Glisse',
    },
  },
  en: {
    brand: 'FPI Icons',
    nav: {
      overviewGroup: 'Overview',
      home: 'Home',
      icons: 'All Icons',
      sets: 'Icon Sets',
      docs: 'Docs',
      skill: 'Agent Skill',
      toggleSidebar: 'Toggle sidebar',
    },
    hero: {
      title: 'FPI Icons',
      subtitle: '420 open-source 32×32 monochrome icons for React, Vue, JS, and SVG.',
      browseBtn: 'Browse Icons',
      docsBtn: 'Docs',
      setsHeading: 'Icon Sets',
      viewAllSets: 'All',
    },
    browser: {
      allIcons: 'All Icons',
      setsTitle: 'Icon Sets',
      categoriesTitle: 'Categories',
      searchPlaceholder: 'Search icons...',
      resetFilters: 'Reset',
      emptyTitle: 'No icons found',
      copySvg: 'Copy SVG',
      copyReact: 'Copy React',
      copySlug: 'Copy slug',
      downloadSvg: 'Download SVG',
      copied: 'Copied',
    },
    modal: {
      previewAuto: 'Auto',
      previewLight: 'Light',
      previewDark: 'Dark',
      copySvg: 'Copy SVG',
      downloadSvg: 'Download SVG',
      downloadPng: 'Download PNG',
      copyCode: 'Copy',
    },
    sets: {
      title: 'Icon Sets',
      openInBrowser: 'View',
    },
    docs: {
      title: 'Docs',
      quickStartTitle: 'Quick Start',
      specTitle: 'Spec',
      specPoints: [
        'Unified 32×32 viewBox, default size 24px',
        'currentColor solid fill, no strokes or animations',
        'Tree-shakable ESM / CJS modules with SSR support',
      ],
    },
    skill: {
      title: 'Agent Skill',
      catalogTitle: 'Index',
      promptTitle: 'Prompt',
      copyPrompt: 'Copy',
      installTitle: 'Install',
    },
    footer: {
      license: 'FPI Icons · MIT',
      desc: 'Built with Glisse',
    },
  },
} as const;

export function getCopy(lang: Lang) {
  return copy[lang];
}
