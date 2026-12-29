import { messages, syncLanguage, setLanguage } from '../../utils/i18n';
import type { LanguageData, Locale } from '../../utils/i18n';
import { NoDataError, searchSpecies } from '../../utils/pokeapi';
import type { SpeciesItem } from '../../utils/pokeapi';
import { createDebounce } from '../../utils/debounce';

interface HomeData extends LanguageData {
  welcome: boolean;
  input: string;
  keyword: string;
  status: 'loading' | 'results' | 'empty' | 'error' | 'noData';
  items: SpeciesItem[];
  hasMore: boolean;
  loadingMore: boolean;
  pageError: 'error' | 'noData' | null;
}

interface HomePage {
  searchDebounce: ReturnType<typeof createDebounce> | null;
  searchVersion: number;
  openingDetail: boolean;
  dismissWelcome(): void;
  ignoreTouch(): void;
  selectLanguage(event: WechatMiniprogram.BaseEvent<{ locale: Locale }>): void;
  onInput(event: WechatMiniprogram.Input): void;
  clearSearch(): void;
  updateSearch(input: string): void;
  retrySearch(): void;
  loadNextPage(): void;
  loadPage(offset: number): void;
  openPokemon(event: WechatMiniprogram.BaseEvent<{ id: number }>): void;
}

const WELCOME_KEY = 'pokedex.welcomeSeen';
const SEARCH_DELAY_MS = 350;

Page<HomeData, HomePage>({
  searchDebounce: null,
  searchVersion: 0,
  openingDetail: false,

  data: {
    locale: 'en',
    copy: messages.en,
    welcome: false,
    input: '',
    keyword: '',
    status: 'loading',
    items: [],
    hasMore: false,
    loadingMore: false,
    pageError: null
  },

  onLoad() {
    this.searchDebounce = createDebounce(SEARCH_DELAY_MS);
    this.setData({ welcome: wx.getStorageSync(WELCOME_KEY) !== true });
    this.loadPage(0);
  },

  onShow() {
    syncLanguage(this, 'appTitle');
  },

  selectLanguage(event: WechatMiniprogram.BaseEvent<{ locale: Locale }>) {
    setLanguage(this, 'appTitle', event.currentTarget.dataset.locale);
  },

  onUnload() {
    if (this.searchDebounce) {
      this.searchDebounce.cancel();
      this.searchDebounce = null;
    }
    this.searchVersion += 1;
  },

  dismissWelcome() {
    wx.setStorageSync(WELCOME_KEY, true);
    this.setData({ welcome: false });
  },

  ignoreTouch() {
    // The welcome overlay intercepts scrolling gestures.
  },

  onInput(event: WechatMiniprogram.Input) {
    this.updateSearch(event.detail.value);
  },

  clearSearch() {
    this.updateSearch('');
  },

  updateSearch(input: string) {
    const keyword = input.trim().toLowerCase().replace(/\s+/g, '-');
    if (keyword === this.data.keyword) {
      this.setData({ input });
      return;
    }

    this.searchVersion += 1;
    this.setData({
      input,
      keyword,
      status: 'loading',
      items: [],
      hasMore: false,
      loadingMore: false,
      pageError: null
    });

    if (!this.searchDebounce) {
      return;
    }
    if (keyword) {
      this.searchDebounce.schedule(() => this.loadPage(0));
    } else {
      this.searchDebounce.cancel();
      this.loadPage(0);
    }
  },

  retrySearch() {
    if (this.data.status === 'error' || this.data.status === 'noData') {
      this.setData({ status: 'loading' });
      this.loadPage(0);
    }
  },

  onReachBottom() {
    if (!this.data.pageError) {
      this.loadNextPage();
    }
  },

  loadNextPage() {
    const { status, hasMore, loadingMore, items } = this.data;
    if (status === 'results' && hasMore && !loadingMore) {
      this.setData({ loadingMore: true, pageError: null });
      this.loadPage(items.length);
    }
  },

  loadPage(offset: number) {
    const version = this.searchVersion;
    searchSpecies(this.data.keyword, offset).then(result => {
      if (version !== this.searchVersion) {
        return;
      }
      if (offset === 0) {
        this.setData({
          items: result.items,
          hasMore: result.hasMore,
          status: result.items.length ? 'results' : 'empty'
        });
        return;
      }

      const items: Record<`items[${number}]`, SpeciesItem> = {};
      result.items.forEach((species, index) => {
        items[`items[${offset + index}]`] = species;
      });
      this.setData(Object.assign(items, { hasMore: result.hasMore, loadingMore: false }));
    }).catch(error => {
      if (version === this.searchVersion) {
        const status = error instanceof NoDataError ? 'noData' : 'error';
        if (offset === 0) {
          this.setData({ status });
        } else {
          this.setData({ loadingMore: false, pageError: status });
        }
      }
    });
  },

  openPokemon(event: WechatMiniprogram.BaseEvent<{ id: number }>) {
    if (this.openingDetail) {
      return;
    }
    this.openingDetail = true;
    wx.navigateTo({
      url: '/pages/detail/index?id=' + event.currentTarget.dataset.id,
      fail: () => {
        wx.showToast({ title: this.data.copy.error, icon: 'none' });
      },
      complete: () => {
        this.openingDetail = false;
      }
    });
  }
});
