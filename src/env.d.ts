/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

interface ImportMetaEnv {
    readonly GRAPHQL_API_URL: string;
    readonly GRAPHQL_API_TOKEN?: string;
}

interface ImportMeta {
    readonly env: ImportMetaEnv;
}
