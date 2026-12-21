import type { Tokens } from './dto';
import { readTokens, storeTokens } from './token-storage';

export class ApiError extends Error {
	constructor(
		public status: number,
		public code: string,
		message: string,
	) {
		super(message);
		this.name = 'ApiError';
	}
}
type Options = {
	method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
	body?: unknown;
	signal?: AbortSignal;
	public?: boolean;
};
const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8082';

// A canceled page must not cancel the refresh shared by other pages.
async function waitForRefresh(refresh: Promise<void>, signal?: AbortSignal) {
	if (!signal) return refresh;
	signal.throwIfAborted();
	let abort: () => void;
	const canceled = new Promise<never>((_, reject) => {
		abort = () => reject(signal.reason);
		signal.addEventListener('abort', abort, { once: true });
	});
	try {
		await Promise.race([refresh, canceled]);
	} finally {
		signal.removeEventListener('abort', abort!);
	}
}

export class ApiClient {
	private tokens = readTokens();
	private generation = 0;
	private refreshing?: Promise<void>;
	constructor(
		private readonly host = baseUrl,
		private readonly send: typeof fetch = fetch,
		private readonly onExpired?: () => void,
	) {}
	get authenticated() {
		return !!this.tokens;
	}
	setTokens(tokens?: Tokens) {
		this.generation++;
		this.refreshing = undefined;
		this.tokens = tokens;
		storeTokens(tokens);
	}
	private expire() {
		this.setTokens();
		this.onExpired?.();
	}
	private async refresh(previous: Tokens) {
		try {
			const next = await this.request<Tokens>('/auth/refresh', {
				method: 'POST',
				public: true,
				body: { refresh_token: previous.refresh_token },
			});
			if (this.tokens === previous) {
				this.tokens = next;
				storeTokens(next);
			}
		} catch (error) {
			if (
				this.tokens === previous &&
				error instanceof ApiError &&
				[400, 401, 403].includes(error.status)
			)
				this.expire();
			throw error;
		}
	}
	async request<T>(path: string, options: Options = {}): Promise<T> {
		const { signal, body, method = 'GET' } = options;
		const generation = this.generation;
		for (let attempt = 0; ; attempt++) {
			signal?.throwIfAborted();
			const tokens = options.public ? undefined : this.tokens;
			let response: Response;
			try {
				response = await this.send(this.host + path, {
					method,
					signal,
					headers: {
						...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
						...(tokens ? { Authorization: 'Bearer ' + tokens.access_token } : {}),
					},
					body: JSON.stringify(body),
				});
			} catch (error) {
				if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) throw error;
				throw new ApiError(
					0,
					'network_error',
					'Cannot reach the training API. Check your connection and try again.',
				);
			}
			signal?.throwIfAborted();
			if (tokens && generation !== this.generation)
				throw new DOMException('Session changed', 'AbortError');
			if (response.status === 401 && tokens) {
				if (attempt === 0) {
					// A late 401 can arrive after another request already rotated the tokens.
					if (this.tokens === tokens) {
						this.refreshing ??= this.refresh(tokens).finally(() => {
							if (this.generation === generation) this.refreshing = undefined;
						});
						await waitForRefresh(this.refreshing, signal);
					}
					if (this.generation === generation) continue;
				} else if (this.tokens === tokens) this.expire();
			}
			if (response.status === 204) return undefined as T;
			let data;
			try {
				data = await response.json();
			} catch {
				signal?.throwIfAborted();
				throw new ApiError(
					response.status,
					'invalid_response',
					`Unexpected API response (${response.status}). Please try again.`,
				);
			}
			if (!response.ok)
				throw new ApiError(
					response.status,
					data?.code ?? 'request_failed',
					data?.error || `Request failed (${response.status}).`,
				);
			return data as T;
		}
	}
}
