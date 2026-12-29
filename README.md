# Pokédex

A Pokémon encyclopedia built as a WeChat Mini Program, written in TypeScript, with data from [PokéAPI GraphQL](https://graphql.pokeapi.co/v1beta2).

## Features

- Search by species name (English / Simplified Chinese) or Pokédex number
- Paginated Pokédex list (10 entries per page)
- Pokémon detail page: name, type color, abilities list
- English / Chinese language switch (EN / ZH)
- Welcome page on first launch

## Run Locally

1. Install [WeChat DevTools](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. Import the project, select this repository's root directory, and use AppID `wx166e34bb1eaaf20f`
3. Preview in the simulator (`project.private.config.json` already disables domain checking)

## Project Structure

```
├── app.json / app.ts / app.wxss   # Mini Program entry and global config
├── pages/
│   ├── home/                      # Home: search, list, pagination
│   └── detail/                    # Detail: Pokémon info
└── utils/
    ├── pokeapi.ts                 # PokéAPI GraphQL requests and caching
    ├── i18n.ts                    # English / Chinese copy
    └── debounce.ts                # Search debounce
```
