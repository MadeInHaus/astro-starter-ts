import { afterEach, describe, it, expect, vi } from 'vitest';

import { createFetchWithRetry } from '@/services/graphql/fetchWithRetry';

const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });

const mockFetch = (...responses: (Response | Error)[]) => {
    const fn = vi.fn();
    for (const response of responses) {
        if (response instanceof Error) {
            fn.mockRejectedValueOnce(response);
        } else {
            fn.mockResolvedValueOnce(response);
        }
    }
    return fn;
};

const options = { baseDelay: 0, maxDelay: 0 };

const spyConsole = () => ({
    warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
    error: vi.spyOn(console, 'error').mockImplementation(() => {}),
});

describe('@/services/graphql/fetchWithRetry', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should retry HTTP 429 and 5xx until success', async () => {
        const log = spyConsole();
        const fetch = mockFetch(json({}, 429), json({}, 503), json({ ok: true }));
        const response = await createFetchWithRetry({ fetch, ...options })('https://x.test');
        expect(response.status).toBe(200);
        expect(fetch).toHaveBeenCalledTimes(3);
        expect(log.warn).not.toHaveBeenCalled();
        expect(log.error).not.toHaveBeenCalled();
    });

    it('should retry network errors', async () => {
        const fetch = mockFetch(new Error('ECONNRESET'), json({ ok: true }));
        const response = await createFetchWithRetry({ fetch, ...options })('https://x.test');
        expect(response.status).toBe(200);
        expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('should give up after 5 retries, log once and return the last response', async () => {
        const log = spyConsole();
        const fetch = mockFetch(...Array.from({ length: 7 }, () => json({}, 429)));
        const response = await createFetchWithRetry({ fetch, ...options })('https://x.test');
        expect(response.status).toBe(429);
        expect(fetch).toHaveBeenCalledTimes(6);
        expect(log.error).toHaveBeenCalledOnce();
        expect(log.error).toHaveBeenCalledWith('[GraphQL] HTTP 429 after 5 retries');
    });

    it('should log once and throw the last network error after 5 retries', async () => {
        const log = spyConsole();
        const fetch = mockFetch(...Array.from({ length: 6 }, (_, i) => new Error(`fail ${i}`)));
        await expect(createFetchWithRetry({ fetch, ...options })('https://x.test')).rejects.toThrow(
            'fail 5'
        );
        expect(fetch).toHaveBeenCalledTimes(6);
        expect(log.error).toHaveBeenCalledOnce();
        expect(log.error).toHaveBeenCalledWith(
            '[GraphQL] Request failed after 5 retries:',
            'fail 5'
        );
    });

    it('should not retry other statuses', async () => {
        const fetch = mockFetch(json({}, 400));
        const response = await createFetchWithRetry({ fetch, ...options })('https://x.test');
        expect(response.status).toBe(400);
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('should back off exponentially and honor Retry-After', async () => {
        vi.useFakeTimers();
        vi.spyOn(Math, 'random').mockReturnValue(1);
        const fetch = mockFetch(
            json({}, 429),
            json({}, 429),
            new Response(null, { status: 429, headers: { 'Retry-After': '10' } }),
            json({ ok: true })
        );
        const promise = createFetchWithRetry({ fetch })('https://x.test');
        const calledAfter = async (ms: number, times: number) => {
            await vi.advanceTimersByTimeAsync(ms - 1);
            expect(fetch).toHaveBeenCalledTimes(times - 1);
            await vi.advanceTimersByTimeAsync(1);
            expect(fetch).toHaveBeenCalledTimes(times);
        };
        await calledAfter(1000, 2);
        await calledAfter(2000, 3);
        await calledAfter(10000, 4);
        expect((await promise).status).toBe(200);
        vi.useRealTimers();
    });
});
