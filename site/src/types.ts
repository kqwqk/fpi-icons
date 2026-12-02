export type Lang = 'zh' | 'en';
export type Theme = 'light' | 'dark';
export type PageTab = 'home' | 'icons' | 'sets' | 'docs' | 'skill';
export type IconStyle = 'fill' | 'line';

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
  styles?: IconStyle[];
  viewBox: string;
  body: string;
  lineBody?: string;
  lineRenderMode?: 'stroke' | 'fill';
}

export interface CatalogData {
  version: string;
  style: string;
  total: number;
  lineTotal?: number;
  categories: Category[];
  sets: IconSet[];
  icons: IconItem[];
}
