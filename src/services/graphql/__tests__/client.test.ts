import { describe, it, expect, vi } from 'vitest';
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';

import { createClient } from '@/services/graphql/client';
import { createFetchWithRetry } from '@/services/graphql/fetchWithRetry';

const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });

const document = <TResult, TVariables>(query: string) =>
    ({ toString: () => query }) as DocumentTypeDecoration<TResult, TVariables>;

const NoVarsDocument = document<{ __typename: string }, { [key: string]: never }>('{ __typename }');
const VarsDocument = document<{ node: { id: string } }, { id: string }>(
    'query Q($id: ID!) { node(id: $id) { id } }'
);
const OptionalVarsDocument = document<{ posts: { id: string }[] }, { first?: number | null }>(
    'query Q($first: Int = 10) { posts(first: $first) { id } }'
);

const url = 'https://x.test/graphql';

describe('@/services/graphql/client', () => {
    it('should POST query and variables as JSON and return data', async () => {
        const fetch = vi.fn().mockResolvedValue(json({ data: { node: { id: '1' } } }));
        const client = createClient({ url, fetch, headers: { 'User-Agent': 'Test' } });
        expect(await client.query(VarsDocument, { id: '1' })).toEqual({ node: { id: '1' } });
        expect(fetch).toHaveBeenCalledOnce();
        const [calledUrl, init] = fetch.mock.calls[0];
        expect(calledUrl).toBe(url);
        expect(init.method).toBe('POST');
        expect(init.headers).toMatchObject({
            'Content-Type': 'application/json',
            'User-Agent': 'Test',
        });
        expect(JSON.parse(init.body)).toEqual({
            query: VarsDocument.toString(),
            variables: { id: '1' },
        });
    });

    it('should require variables only when the query has required variables', async () => {
        const fetch = vi.fn().mockImplementation(() => json({ data: {} }));
        const client = createClient({ url, fetch });
        await client.query(NoVarsDocument);
        await client.query(OptionalVarsDocument);
        await client.query(OptionalVarsDocument, { first: 5 });
        await client.query(VarsDocument, { id: '1' });
        // @ts-expect-error required variables are missing
        await client.query(VarsDocument);
        // @ts-expect-error variables have the wrong type
        await client.query(VarsDocument, { id: 1 });
        expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({
            query: OptionalVarsDocument.toString(),
        });
    });

    it('should merge headers and keep fetch with `with`', async () => {
        const fetch = vi.fn().mockResolvedValue(json({ data: { __typename: 'Q' } }));
        const client = createClient({ url, fetch, headers: { 'User-Agent': 'Test' } });
        await client.with({ headers: { Authorization: 'Basic x' } }).query(NoVarsDocument);
        expect(fetch.mock.calls[0][1].headers).toMatchObject({
            'User-Agent': 'Test',
            Authorization: 'Basic x',
        });
    });

    it('should use the fetch passed to `with`', async () => {
        const fetch = vi.fn();
        const otherFetch = vi.fn().mockResolvedValue(json({ data: { __typename: 'Q' } }));
        const client = createClient({ url, fetch }).with({ fetch: otherFetch });
        expect(await client.query(NoVarsDocument)).toEqual({ __typename: 'Q' });
        expect(fetch).not.toHaveBeenCalled();
        expect(otherFetch).toHaveBeenCalledOnce();
    });

    it('should throw on GraphQL errors, even with partial data', async () => {
        const fetch = vi
            .fn()
            .mockResolvedValue(json({ data: { __typename: 'Q' }, errors: [{ message: 'boom' }] }));
        const promise = createClient({ url, fetch }).query(NoVarsDocument);
        await expect(promise).rejects.toThrow(AggregateError);
        await expect(promise).rejects.toThrow('[GraphQL] boom');
    });

    it('should throw on non-JSON and HTTP error responses', async () => {
        const html = vi
            .fn()
            .mockResolvedValue(new Response('<html>Bad Gateway</html>', { status: 502 }));
        await expect(createClient({ url, fetch: html }).query(NoVarsDocument)).rejects.toThrow(
            '[GraphQL] HTTP 502: invalid response'
        );
        const status = vi.fn().mockResolvedValue(json({}, 429));
        await expect(createClient({ url, fetch: status }).query(NoVarsDocument)).rejects.toThrow(
            '[GraphQL] HTTP 429: invalid response'
        );
    });

    it('should retry when using fetchWithRetry', async () => {
        const fetch = vi
            .fn()
            .mockResolvedValueOnce(json({}, 429))
            .mockResolvedValueOnce(json({}, 429))
            .mockResolvedValueOnce(json({ data: { __typename: 'Q' } }));
        const client = createClient({ url }).with({
            fetch: createFetchWithRetry({ fetch, baseDelay: 0, maxDelay: 0 }),
        });
        expect(await client.query(NoVarsDocument)).toEqual({ __typename: 'Q' });
        expect(fetch).toHaveBeenCalledTimes(3);
    });
});
