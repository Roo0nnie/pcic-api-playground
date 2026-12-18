import { isJsonObject, parseJsonObject } from "./json"
import type { Environment, Header } from "./types"

export const DEFAULT_TIMEOUT_MS = 30_000

export function newId(): string {
	// crypto.randomUUID is unavailable on plain-HTTP origins other than localhost.
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function createEnvironment(overrides: Partial<Environment> = {}): Environment {
	return {
		id: newId(),
		name: "New environment",
		baseUrl: "",
		apiKey: "",
		token: "",
		headers: [],
		timeoutMs: DEFAULT_TIMEOUT_MS,
		...overrides,
	}
}

export function exportEnvironments(environments: Environment[], includeSecrets: boolean): string {
	const items = environments.map(source => {
		const env: Partial<Environment> = { ...source }
		delete env.id
		return includeSecrets
			? env
			: {
					...env,
					apiKey: "",
					token: "",
					headers: source.headers.map(({ name }) => ({ name, value: "" })),
				}
	})
	return JSON.stringify({ version: 1, environments: items }, null, 2)
}

const text = (value: unknown, fallback = "") => (typeof value === "string" ? value : fallback)
const num = (value: unknown, fallback: number) =>
	typeof value === "number" && Number.isFinite(value) ? value : fallback

export function importEnvironments(json: string): Environment[] {
	const parsed = parseJsonObject(json)
	if (!parsed.ok) throw new Error(parsed.error)
	const list = parsed.value.environments
	if (!Array.isArray(list) || list.length === 0) throw new Error('No "environments" array in file')

	return list.map(item => {
		if (!isJsonObject(item)) throw new Error("Each environment must be an object")
		const headers: Header[] = Array.isArray(item.headers)
			? item.headers.filter(isJsonObject).map(h => ({ name: text(h.name), value: text(h.value) }))
			: []
		return createEnvironment({
			name: text(item.name, "Imported"),
			baseUrl: text(item.baseUrl),
			apiKey: text(item.apiKey),
			token: text(item.token),
			timeoutMs: num(item.timeoutMs, DEFAULT_TIMEOUT_MS),
			headers,
		})
	})
}
