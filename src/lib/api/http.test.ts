import { describe, it, expect, vi } from 'vitest';
import { ApiClient, ApiError } from './http';
const tokens = { access_token: 'old', refresh_token: 'refresh' };
const next = { access_token: 'fresh', refresh_token: 'new' };
const unauthorized = () =>
	Response.json({ code: 'unauthorized', error: 'Invalid token' }, { status: 401 });
describe('ApiClient', () => {
	it('shares refresh across concurrent 401s, then replays each write exactly once', async () => {
		const send = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
			if (url === '/auth/refresh') {
				expect(init?.body).toBe(JSON.stringify({ refresh_token: 'refresh' }));
				expect(new Headers(init?.headers).has('Authorization')).toBe(false);
				return Response.json(next);
			}
			expect(init?.method).toBe('POST');
			expect(init?.body).toBe('{"name":"Run"}');
			return new Headers(init?.headers).get('Authorization') === 'Bearer fresh'
				? Response.json({ ok: true })
				: unauthorized();
		});
		const api = new ApiClient('', send);
		api.setTokens(tokens);
		const results = await Promise.all(
			['/a', '/b', '/c'].map((path) =>
				api.request(path, { method: 'POST', body: { name: 'Run' } }),
			),
		);
		expect(results).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
		expect(send.mock.calls.filter(([url]) => url === '/auth/refresh')).toHaveLength(1);
		expect(send).toHaveBeenCalledTimes(7);
	});
	it('does not resurrect an invalid session or loop on rejected refresh', async () => {
		const send = vi.fn(async () => unauthorized());
		const expired = vi.fn();
		const client = new ApiClient('', send, expired);
		client.setTokens(tokens);
		await expect(client.request('/me')).rejects.toMatchObject({
			status: 401,
			code: 'unauthorized',
		});
		expect(expired).toHaveBeenCalledOnce();
		expect(client.authenticated).toBe(false);
		expect(send).toHaveBeenCalledTimes(2);
	});
	it('preserves status, code and message on API errors', async () => {
		const client = new ApiClient('', async () =>
			Response.json({ error: 'Taken', code: 'username_taken' }, { status: 409 }),
		);
		const request = client.request('/auth/user', { public: true });
		await expect(request).rejects.toBeInstanceOf(ApiError);
		await expect(request).rejects.toMatchObject({
			status: 409,
			code: 'username_taken',
			message: 'Taken',
		});
	});
	it.each([502, 200])('handles non-JSON responses (%i) without exposing markup', async (status) => {
		const client = new ApiClient(
			'',
			async () => new Response('<html>gateway failure</html>', { status }),
		);
		await expect(client.request('/program')).rejects.toMatchObject({
			status,
			code: 'invalid_response',
			message: expect.not.stringContaining('html'),
		});
	});
	it('supports 204 and cancellation', async () => {
		const send = vi.fn(async () => new Response(null, { status: 204 }));
		const client = new ApiClient('', send);
		await expect(client.request('/workout/4', { method: 'DELETE' })).resolves.toBeUndefined();
		await expect(client.request('/program', { signal: AbortSignal.abort() })).rejects.toMatchObject(
			{ name: 'AbortError' },
		);
		expect(send).toHaveBeenCalledOnce();
	});
});

it('allows one caller to abort during refresh without interrupting other callers', async () => {
	const controller = new AbortController();
	const refresh = Promise.withResolvers<Response>();
	const started = Promise.withResolvers<void>();
	const send = vi.fn(async (path: RequestInfo | URL, init?: RequestInit) => {
		if (path === '/auth/refresh') {
			started.resolve();
			return refresh.promise;
		}
		return new Headers(init?.headers).get('Authorization') === 'Bearer fresh'
			? Response.json('ok')
			: unauthorized();
	});
	const client = new ApiClient('', send);
	client.setTokens(tokens);
	const canceled = client.request('/program', { signal: controller.signal });
	const active = client.request('/exercise');
	await started.promise;
	controller.abort();
	await expect(canceled).rejects.toMatchObject({ name: 'AbortError' });
	refresh.resolve(Response.json(next));
	await expect(active).resolves.toBe('ok');
	expect(send.mock.calls.filter(([path]) => path === '/auth/refresh')).toHaveLength(1);
});

it('rejects responses from a previous session after sign out', async () => {
	const pending = Promise.withResolvers<Response>();
	const client = new ApiClient('', async () => pending.promise);
	client.setTokens(tokens);
	const request = client.request('/program');
	client.setTokens();
	pending.resolve(Response.json([]));
	await expect(request).rejects.toMatchObject({ name: 'AbortError' });
});
