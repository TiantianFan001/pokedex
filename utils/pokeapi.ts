/// <reference types="miniprogram-api-typings" />

const ENDPOINT = 'https://graphql.pokeapi.co/v1beta2';
const PAGE_SIZE = 10;
const DEFAULT_BACKGROUND = '#e6eee5';
const SIMPLIFIED_CHINESE_ID = 12;
const responseCache = new Map<string, Promise<unknown>>();
const CACHE_LIMIT = 60;

interface PokemonName {
  id: number;
  name: string;
}

interface PokemonColor {
  pokemoncolor: { name: string } | null;
}

interface SpeciesResponse extends PokemonName, PokemonColor {
  capture_rate: number | null;
  pokemons: PokemonName[];
}

interface PokemonResponse {
  name: string;
  pokemonspecy: PokemonColor | null;
  pokemonabilities: { ability: { name: string } | null }[];
}

type ResultField = 'pokemonspecies' | 'pokemon';

interface GraphQLResponse {
  data?: Partial<Record<ResultField, unknown>> | null;
  errors?: { message: string }[];
}

export class NoDataError extends Error {}

export interface SpeciesItem {
  id: number;
  label: string;
  captureRate: number | null;
  background: string;
  pokemon: { id: number; label: string }[];
}

interface SpeciesPage {
  hasMore: boolean;
  items: SpeciesItem[];
}

export interface PokemonDetails {
  label: string;
  background: string;
  abilities: { key: string; label: string }[];
}

// v1beta2 exposes pokemoncolor without the older pokemon_v2_ prefix.
const SEARCH_QUERY = `
  query SearchSpecies($where: pokemonspecies_bool_exp!, $offset: Int!, $limit: Int!) {
    pokemonspecies(
      where: $where
      order_by: { id: asc }
      offset: $offset
      limit: $limit
    ) {
      id
      name
      capture_rate
      pokemoncolor { name }
      pokemons(order_by: [{ is_default: desc }, { id: asc }]) { id name }
    }
  }
`;

const DETAILS_QUERY = `
  query PokemonDetails($id: Int!) {
    pokemon(where: { id: { _eq: $id } }) {
      name
      pokemonspecy { pokemoncolor { name } }
      pokemonabilities(order_by: { slot: asc }) { ability { name } }
    }
  }
`;

function request<T>(query: string, variables: Record<string, unknown>, field: ResultField): Promise<T[]> {
  const cacheKey = JSON.stringify([query, variables, field]);
  const cached = responseCache.get(cacheKey);
  if (cached) {
    return cached as Promise<T[]>;
  }

  const pending = new Promise<T[]>((resolve, reject) => {
    wx.request<GraphQLResponse>({
      url: ENDPOINT,
      method: 'POST',
      header: { 'content-type': 'application/json' },
      data: { query, variables },
      timeout: 10000,
      success(response) {
        const body = response.data;
        if (response.statusCode !== 200 || (body && body.errors && body.errors.length > 0)) {
          reject(new Error('PokéAPI request failed'));
          return;
        }

        const rows = body && body.data && body.data[field];
        if (!Array.isArray(rows)) {
          reject(new NoDataError('Missing PokéAPI result: ' + field));
          return;
        }
        resolve(rows as T[]);
      },
      fail: reject
    });
  }).catch(error => {
    if (responseCache.get(cacheKey) === pending) {
      responseCache.delete(cacheKey);
    }
    throw error;
  });

  responseCache.set(cacheKey, pending);
  if (responseCache.size > CACHE_LIMIT) {
    const oldest = responseCache.keys().next();
    if (!oldest.done) {
      responseCache.delete(oldest.value);
    }
  }
  return pending;
}

export async function searchSpecies(keyword: string, offset: number): Promise<SpeciesPage> {
  let where: Record<string, unknown> = {};
  if (/^#?[0-9]+$/.test(keyword)) {
    const numericId = Number(keyword.replace(/^#/, ''));
    where = { id: { _eq: numericId <= 2147483647 ? numericId : 0 } };
  } else if (keyword) {
    const pattern = '%' + keyword.replace(/[\\%_]/g, '\\$&') + '%';
    where = {
      _or: [
        { name: { _ilike: pattern } },
        { pokemonspeciesnames: { language_id: { _eq: SIMPLIFIED_CHINESE_ID }, name: { _ilike: pattern } } }
      ]
    };
  }

  const speciesRows = await request<SpeciesResponse>(SEARCH_QUERY, {
    where,
    offset,
    limit: PAGE_SIZE + 1
  }, 'pokemonspecies');
  return {
    hasMore: speciesRows.length > PAGE_SIZE,
    items: speciesRows.slice(0, PAGE_SIZE).map(species => ({
      id: species.id,
      label: species.name,
      captureRate: species.capture_rate,
      background: (species.pokemoncolor && species.pokemoncolor.name) || DEFAULT_BACKGROUND,
      pokemon: species.pokemons.map(pokemon => ({ id: pokemon.id, label: pokemon.name }))
    }))
  };
}

export async function getPokemon(id: number): Promise<PokemonDetails | null> {
  const [pokemon] = await request<PokemonResponse>(DETAILS_QUERY, { id }, 'pokemon');
  if (!pokemon) {
    return null;
  }
  const color = pokemon.pokemonspecy && pokemon.pokemonspecy.pokemoncolor;
  return {
    label: pokemon.name,
    background: (color && color.name) || DEFAULT_BACKGROUND,
    abilities: pokemon.pokemonabilities.filter(
      (entry): entry is { ability: { name: string } } => Boolean(entry.ability)
    ).map(({ ability }) => ({
      key: ability.name,
      label: ability.name
    }))
  };
}
