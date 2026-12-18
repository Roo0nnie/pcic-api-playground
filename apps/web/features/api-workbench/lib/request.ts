import { isJsonObject } from "./json"
import type { Endpoint, Environment, Field, JsonObject, JsonValue, ProxyRequest } from "./types"

export interface Draft {
	values: JsonObject
	/** When false, `Region` follows the global Region. */
	regionOverridden: boolean
	/** Text being edited in raw JSON mode; `null` when the form is the latest source. */
	rawText: string | null
}

export const REGION = "Region"

export function defaultDraft(endpoint: Endpoint): Draft {
	const values: JsonObject = {}
	for (const field of endpoint.fields) values[field.name] = field.required ? "" : null
	return { values, regionOverridden: false, rawText: null }
}

export function exampleDraft(endpoint: Endpoint): Draft {
	const values: JsonObject = {}
	for (const field of endpoint.fields) values[field.name] = field.example
	return { values, regionOverridden: false, rawText: null }
}

export function buildBody(
	endpoint: Endpoint,
	draft: Draft,
	defaultRegion: number | null
): JsonObject {
	const usesRegion = endpoint.fields.some(field => field.name === REGION)
	if (draft.regionOverridden || !usesRegion) {
		return draft.values
	}
	if (defaultRegion === null) {
		// No global Region yet: leave it out so validation reports it.
		const rest = { ...draft.values }
		delete rest[REGION]
		return rest
	}
	if (REGION in draft.values) return { ...draft.values, [REGION]: defaultRegion }
	return { [REGION]: defaultRegion, ...draft.values }
}

/** A body typed or loaded by the user overrides the default only when its Region differs. */
export function draftFromBody(
	body: JsonObject,
	defaultRegion: number | null,
	rawText: string | null
): Draft {
	return { values: body, regionOverridden: body[REGION] !== (defaultRegion ?? undefined), rawText }
}

export interface Issue {
	field: string
	message: string
}

function typeError(field: Field, value: JsonValue): string | null {
	if (field.type === "number" && typeof value !== "number") return "must be a number"
	if (field.type === "boolean" && typeof value !== "boolean") return "must be true or false"
	if (field.type === "date" && !(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))) {
		return "must be a date (YYYY-MM-DD)"
	}
	return null
}

export function validateBody(endpoint: Endpoint, body: JsonObject): Issue[] {
	const issues: Issue[] = []
	for (const field of endpoint.fields) {
		const value = body[field.name]
		if (value === undefined || value === null || value === "") {
			if (field.required) issues.push({ field: field.name, message: "is required" })
			continue
		}
		const message = typeError(field, value)
		if (message) issues.push({ field: field.name, message })
	}
	return issues
}

export function joinUrl(baseUrl: string, path: string): string {
	return `${baseUrl.trim().replace(/\/+$/, "")}${path}`
}

/** Credentials an endpoint needs; endpoints without `Auth` in the guide use the API key and bearer token. */
export function endpointAuth(endpoint: Endpoint): NonNullable<Endpoint["auth"]> {
	return endpoint.auth ?? "bearer-api-key"
}

export function buildRequest(endpoint: Endpoint, env: Environment, body: JsonObject): ProxyRequest {
	const auth = endpointAuth(endpoint)
	const headers: Record<string, string> = {
		"Accept": "application/json",
	}
	// GET requests carry no body, so they get no Content-Type.
	if (endpoint.method !== "GET") headers["Content-Type"] = "application/json"
	const token = env.token.trim().replace(/^Bearer\s+/i, "")
	if (token && auth === "bearer-api-key") headers.Authorization = `Bearer ${token}`
	if (env.apiKey.trim() && auth !== "none") headers["x-api-key"] = env.apiKey.trim()
	for (const { name, value } of env.headers) {
		const key = name.trim()
		if (!key) continue
		// Header names are case-insensitive: a custom header replaces the built-in one.
		for (const existing of Object.keys(headers)) {
			if (existing.toLowerCase() === key.toLowerCase()) delete headers[existing]
		}
		headers[key] = value
	}
	return {
		url: joinUrl(env.baseUrl, endpoint.path),
		method: endpoint.method,
		headers,
		body: endpoint.method === "GET" ? undefined : JSON.stringify(body),
		timeoutMs: env.timeoutMs,
	}
}

const SECRET_HEADER = /authorization|key|token|secret|cookie|password/i

function shellQuote(value: string): string {
	return `'${value.replace(/'/g, `'\\''`)}'`
}

export function toCurl(request: ProxyRequest, maskSecrets: boolean): string {
	const lines = [`curl -X ${request.method} ${shellQuote(request.url)}`]
	for (const [name, value] of Object.entries(request.headers)) {
		let shown = value
		if (maskSecrets && SECRET_HEADER.test(name)) {
			shown = /^Bearer /i.test(value) ? "Bearer <token>" : "<secret>"
		}
		lines.push(`-H ${shellQuote(`${name}: ${shown}`)}`)
	}
	if (request.body !== undefined) {
		const parsed: unknown = JSON.parse(request.body)
		lines.push(
			`--data-raw ${shellQuote(isJsonObject(parsed) ? JSON.stringify(parsed, null, 2) : request.body)}`
		)
	}
	return lines.join(" \\\n  ")
}
