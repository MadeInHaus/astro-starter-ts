# Astro Starter (TypeScript)

A skeleton Astro app to quickly get started: TypeScript, CSS Modules, a typed GraphQL client,
linting, tests and a component scaffolder.

## Getting started

Requires Node 24 (see `.nvmrc`).

```sh
nvm use
npm install
cp .env.example .env
npm run dev
```

The dev server runs at `localhost:4321`.

## Project structure

```text
docs/                  # Guides, e.g. graphql.md
scripts/               # clean, scaffold, check-node-version
src/
├── components/
│   ├── pages/         # Page components, one per route
│   └── ui/            # Reusable UI components (Carousel, Header, Theme, ...)
├── layouts/           # Page layouts
├── pages/             # Routes
├── services/          # Data and API services (graphql/, store/)
├── styles/            # Global styles and breakpoints
└── utils/             # Decorators, text splitter, helpers
```

## Commands

| Command                  | Action                                                    |
| :----------------------- | :-------------------------------------------------------- |
| `npm run dev`            | Start the dev server                                      |
| `npm run build`          | Type-check (`astro check`) and build to `./dist/`         |
| `npm run preview`        | Preview the build locally                                 |
| `npm run lint`           | ESLint, Stylelint and Prettier checks                     |
| `npm run prettier-fix`   | Format all files                                          |
| `npm run stylelint-fix`  | Fix CSS lint issues                                       |
| `npm test`               | Run tests with Vitest (`test:watch`, `test:coverage`)     |
| `npm run scaffold`       | Create a UI, block or page component from a template      |
| `npm run generate-types` | Generate GraphQL types, see [GraphQL](#graphql)           |
| `npm run clean`          | Remove `.astro`, `dist`, `node_modules` and the lockfile  |

Use `npm run clean -- -y && npm i` for a fresh install without prompts.

## Environment

See `.env.example`:

- `SITE_DOMAIN`: used for `site` in `astro.config.mjs` (canonical URLs, sitemap, robots.txt)
- `GRAPHQL_API_URL`, `GRAPHQL_API_TOKEN`: GraphQL endpoint and Bearer token (required for Contentful)

## GraphQL

A typed GraphQL client for Contentful, WPGraphQL or any other GraphQL backend lives in
`src/services/graphql/`. See [docs/graphql.md](docs/graphql.md) for setup.
