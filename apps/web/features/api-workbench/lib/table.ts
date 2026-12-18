import { isJsonObject } from "./json"
import type { JsonObject, JsonValue } from "./types"

function asRows(value: JsonValue | undefined): JsonObject[] | null {
	return Array.isArray(value) && value.length > 0 && value.every(isJsonObject)
		? (value as JsonObject[])
		: null
}

/** Finds rows in an array of objects, or in the first such array nested one level down. */
export function findRows(data: JsonValue): JsonObject[] | null {
	const direct = asRows(data)
	if (direct) return direct
	const children = Array.isArray(data) ? data : isJsonObject(data) ? Object.values(data) : []
	for (const child of children) {
		const rows = asRows(child)
		if (rows) return rows
	}
	return null
}

export function columnsOf(rows: JsonObject[]): string[] {
	const columns = new Set<string>()
	for (const row of rows) for (const key of Object.keys(row)) columns.add(key)
	return [...columns]
}

export function cellText(value: JsonValue | undefined): string {
	if (value === undefined) return ""
	return typeof value === "string" ? value : JSON.stringify(value)
}

function csvCell(value: JsonValue | undefined): string {
	let text = value === null ? "" : cellText(value)
	// Spreadsheets run cells that start like a formula.
	if (typeof value === "string" && /^[=+\-@\t\r]/.test(text) && Number.isNaN(Number(text)))
		text = `'${text}`
	return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function toCsv(rows: JsonObject[]): string {
	const columns = columnsOf(rows)
	const lines = [columns.map(csvCell).join(",")]
	for (const row of rows) lines.push(columns.map(column => csvCell(row[column])).join(","))
	return lines.join("\r\n")
}
