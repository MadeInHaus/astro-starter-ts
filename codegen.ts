import type { CodegenConfig } from '@graphql-codegen/cli';
import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const { GRAPHQL_API_URL, GRAPHQL_API_TOKEN } = process.env;

if (!GRAPHQL_API_URL) {
    throw new Error('GRAPHQL_API_URL is not set (see .env.example and docs/graphql.md)');
}

const config: CodegenConfig = {
    schema: [
        {
            [GRAPHQL_API_URL]: {
                headers: GRAPHQL_API_TOKEN ? { Authorization: `Bearer ${GRAPHQL_API_TOKEN}` } : {},
            },
        },
    ],
    overwrite: true,
    documents: 'src/**/*.{graphql,gql}',
    ignoreNoDocuments: true,
    generates: {
        'src/services/graphql/types.ts': {
            config: {
                maybeValue: 'T',
                avoidOptionals: true,
                useTypeImports: true,
                inlineFragmentTypes: 'combine',
                printFieldsOnNewLines: true,
                documentMode: 'string',
            },
            plugins: ['typescript', 'typescript-operations', 'typed-document-node'],
        },
    },
};

export default config;
