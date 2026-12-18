import type { JsonObject, JsonValue } from "./types"

/** Removes `//` and `/* *\/` comments and trailing commas, leaving string contents untouched. */
export function stripJsonComments(input: string): string {
	const token = /"(?:\\.|[^"\\\n])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g
	const noComments = input.replace(token, match => (match.startsWith('"') ? match : ""))
	return noComments.replace(/"(?:\\.|[^"\\\n])*"|,(?=\s*[}\]])/g, match =>
		match === "," ? "" : match
	)
}

export type ParseResult = { ok: true; value: JsonObject } | { ok: false; error: string }

export function parseJsonObject(input: string): ParseResult {
	let value: JsonValue
	try {
		value = JSON.parse(stripJsonComments(input)) as JsonValue
	} catch (error) {
		return { ok: false, error: error instanceof Error ? error.message : "Invalid JSON" }
	}
	if (!isJsonObject(value)) return { ok: false, error: "Request body must be a JSON object" }
	return { ok: true, value }
}

export function isJsonObject(value: unknown): value is JsonObject {
	return typeof value === "object" && value !== null && !Array.isArray(value)
}
