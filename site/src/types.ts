export type Lang = 'zh' | 'en';
export type Theme = 'light' | 'dark';
export type PageTab = 'home' | 'icons' | 'sets' | 'docs' | 'skill';

export interface Category {
  id: string;
  zh: string;
  en: string;
  description: string;
}

export interface IconSet {
  id: string;
  zh: string;
  en: string;
  descriptionZh?: string;
  description: string;
  icons: string[];
}

export interface IconItem {
  slug: string;
  componentName: string;
  zh: string;
  en: string;
  category: string;
  sets: string[];
  keywords: string[];
  viewBox: string;
  body: string;
}

export interface CatalogData {
  version: string;
  style: string;
  total: number;
  categories: Category[];
  sets: IconSet[];
  icons: IconItem[];
}
