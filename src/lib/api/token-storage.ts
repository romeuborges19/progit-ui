import type { Tokens } from './dto';

const key = 'progit.tokens';
export function readTokens(): Tokens | undefined {
	try {
		const value = JSON.parse(sessionStorage.getItem(key) ?? 'null');
		if (
			typeof value?.access_token === 'string' &&
			value.access_token &&
			typeof value.refresh_token === 'string' &&
			value.refresh_token
		)
			return value;
	} catch {
		/* Private browsing may disable storage. */
	}
}
export function storeTokens(tokens?: Tokens) {
	try {
		if (tokens) sessionStorage.setItem(key, JSON.stringify(tokens));
		else sessionStorage.removeItem(key);
	} catch {
		/* The client can still use its in-memory session. */
	}
}
