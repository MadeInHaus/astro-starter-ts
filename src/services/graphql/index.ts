import { createClient } from './client';
import { createFetchWithRetry } from './fetchWithRetry';

const { GRAPHQL_API_URL, GRAPHQL_API_TOKEN } = import.meta.env;

/** Single attempt, for error pages that must not stall on a failing backend. */
export const clientNoRetry = createClient({
    url: GRAPHQL_API_URL,
    headers: GRAPHQL_API_TOKEN ? { Authorization: `Bearer ${GRAPHQL_API_TOKEN}` } : {},
});

/** Default client: retries rate-limited (429), failing (5xx) and network-errored requests. */
export const client = clientNoRetry.with({ fetch: createFetchWithRetry() });
