/// <reference types="miniprogram-api-typings" />

const LOCALE_KEY = 'pokedex.locale';

export const messages = {
  en: {
    appTitle: 'Pokédex',
    detailTitle: 'Pokémon Details',
    searchHint: 'Species name or number',
    clear: 'Clear search',
    catalog: 'Pokédex',
    results: 'Search results',
    captureRate: 'Capture rate',
    loading: 'Loading…',
    loadMore: 'Load more',
    error: 'Could not load',
    retry: 'Try again',
    notFound: 'No results found',
    noData: 'No data',
    welcome: 'Welcome to Pokédex',
    welcomeDescription: 'Discover Pokémon and learn about their abilities.',
    start: 'Start',
    abilities: 'Abilities',
    noAbilities: 'No abilities listed'
  },
  zh: {
    appTitle: '宝可梦图鉴',
    detailTitle: '宝可梦详情',
    searchHint: '输入物种名称或图鉴编号',
    clear: '清空搜索',
    catalog: '图鉴列表',
    results: '搜索结果',
    captureRate: '捕获率',
    loading: '加载中…',
    loadMore: '加载更多',
    error: '加载失败',
    retry: '重试',
    notFound: '未找到结果',
    noData: '暂无数据',
    welcome: '欢迎使用宝可梦图鉴',
    welcomeDescription: '认识不同的宝可梦，了解它们的特性。',
    start: '开始',
    abilities: '特性',
    noAbilities: '暂无特性'
  }
};

export type Locale = keyof typeof messages;
type TitleKey = 'appTitle' | 'detailTitle';

export interface LanguageData {
  locale: Locale;
  copy: typeof messages.en;
}

interface LanguagePage {
  data: LanguageData;
  setData(data: LanguageData): void;
}

export function syncLanguage(page: LanguagePage, titleKey: TitleKey) {
  const locale = wx.getStorageSync(LOCALE_KEY) === 'zh' ? 'zh' : 'en';
  const copy = messages[locale];
  if (page.data.locale !== locale) {
    page.setData({ locale, copy });
  }
  wx.setNavigationBarTitle({ title: copy[titleKey] });
}

export function setLanguage(page: LanguagePage, titleKey: TitleKey, locale: Locale) {
  if (page.data.locale !== locale) {
    wx.setStorageSync(LOCALE_KEY, locale);
    syncLanguage(page, titleKey);
  }
}
