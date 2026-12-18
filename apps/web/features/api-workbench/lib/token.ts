export const DEFAULT_TOKEN_URL = "https://pcic-api.duckdns.org/generate_token"

/** Renew this long before the token expires, so a request never leaves with a dying token. */
export const REFRESH_MARGIN_MS = 30_000
const FALLBACK_LIFETIME_MS = 3_600_000

export interface AuthState {
	/** Fetch the bearer token from `tokenUrl` instead of using one typed into an environment. */
	auto: boolean
	tokenUrl: string
	accessToken: string
	/** Epoch milliseconds, or `null` when unknown. */
	expiresAt: number | null
}

export const defaultAuth: AuthState = {
	auto: true,
	tokenUrl: DEFAULT_TOKEN_URL,
	accessToken: "",
	expiresAt: null,
}

/** The `exp` claim of a JWT in epoch milliseconds, without verifying the signature. */
export function jwtExpiry(token: string): number | null {
	const payload = token.split(".")[1]
	if (!payload) {
		return null
	}
	try {
		const base64 = payload.replace(/-/g, "+").replace(/_/g, "/")
		const claims: unknown = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")))
		const exp =
			typeof claims === "object" && claims !== null ? (claims as { exp?: unknown }).exp : null
		return typeof exp === "number" ? exp * 1000 : null
	} catch {
		return null
	}
}

export type TokenResult = { accessToken: string; expiresAt: number } | { error: string }

export function parseTokenResponse(body: string, now: number): TokenResult {
	let data: unknown
	try {
		data = JSON.parse(body)
	} catch {
		return { error: "The token service did not return JSON" }
	}
	const token =
		typeof data === "object" && data !== null
			? (data as { access_token?: unknown }).access_token
			: null
	if (typeof token !== "string" || token === "") {
		return { error: "The token response has no access_token" }
	}
	return { accessToken: token, expiresAt: jwtExpiry(token) ?? now + FALLBACK_LIFETIME_MS }
}

export function isFresh(auth: AuthState, now: number): boolean {
	return (
		auth.accessToken !== "" && auth.expiresAt !== null && auth.expiresAt - REFRESH_MARGIN_MS > now
	)
}

export function describeExpiry(auth: AuthState, now: number): string {
	if (!auth.accessToken) {
		return "No token yet"
	}
	if (auth.expiresAt === null) {
		return "Expiry unknown"
	}
	const minutes = Math.round((auth.expiresAt - now) / 60_000)
	if (auth.expiresAt <= now) {
		return "Expired"
	}
	return minutes < 1 ? "Expires in under a minute" : `Expires in ${minutes} min`
}
