import { messages, syncLanguage } from '../../utils/i18n';
import type { LanguageData } from '../../utils/i18n';
import { getPokemon, NoDataError } from '../../utils/pokeapi';
import type { PokemonDetails } from '../../utils/pokeapi';

interface DetailData extends LanguageData {
  status: 'loading' | 'ready' | 'missing' | 'error' | 'noData';
  pokemon: PokemonDetails | null;
}

interface DetailPage {
  pokemonId: number;
  disposed: boolean;
  retry(): void;
  loadPokemon(): void;
}

Page<DetailData, DetailPage>({
  pokemonId: 0,
  disposed: false,

  data: {
    locale: 'en',
    copy: messages.en,
    status: 'loading',
    pokemon: null
  },

  onLoad(options) {
    if (!/^[1-9][0-9]*$/.test(options.id || '')) {
      this.setData({ status: 'missing' });
      return;
    }
    this.pokemonId = Number(options.id);
    this.loadPokemon();
  },

  onShow() {
    syncLanguage(this, 'detailTitle');
  },

  onUnload() {
    this.disposed = true;
  },

  retry() {
    if (this.data.status === 'error' || this.data.status === 'noData') {
      this.loadPokemon();
    }
  },

  loadPokemon() {
    this.setData({ status: 'loading' });
    getPokemon(this.pokemonId).then(pokemon => {
      if (!this.disposed) {
        this.setData({ pokemon, status: pokemon ? 'ready' : 'missing' });
      }
    }).catch(error => {
      if (!this.disposed) {
        this.setData({ status: error instanceof NoDataError ? 'noData' : 'error' });
      }
    });
  }
});
