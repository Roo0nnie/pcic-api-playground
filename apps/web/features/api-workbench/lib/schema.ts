import { parseJsonObject } from "./json"
import type { Field, FieldType, JsonValue } from "./types"

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Field names are used to type the fields whose example is `null`. */
export function inferType(name: string, example: JsonValue): FieldType {
	if (typeof example === "number") return "number"
	if (typeof example === "boolean") return "boolean"
	if (typeof example === "string") return DATE.test(example) ? "date" : "string"
	if (example !== null) return "json"
	if (/^(Dt[A-Z]|Date)|(Date|Birthday)$/.test(name)) return "date"
	if (
		/(ID|Amount|Count|Days|Heads|Balance|Discount|Deductible|Value|Insured)$|^(Is[A-Z]|NumberOf)/.test(
			name
		)
	) {
		// "PWDIDNo" and similar document numbers are text.
		return "number"
	}
	return "string"
}

/** Builds fields from a JSONC example, where `// Required` marks required properties. */
export function fieldsFromExample(source: string): { fields: Field[] } | { error: string } {
	const parsed = parseJsonObject(source)
	if (!parsed.ok) return { error: parsed.error }

	const required = new Set<string>()
	for (const match of source.matchAll(/^\s*"([^"]+)"\s*:.*\/\/\s*Required\b/gm)) {
		required.add(match[1]!)
	}

	const fields = Object.entries(parsed.value).map(([name, example]) => ({
		name,
		type: inferType(name, example),
		required: required.has(name),
		nullable: !required.has(name),
		example,
	}))
	return { fields }
}

export function fieldsToExample(fields: Field[]): string {
	const lines = fields.map((field, index) => {
		const comma = index < fields.length - 1 ? "," : ""
		const comment = field.required ? " // Required" : ""
		return `  ${JSON.stringify(field.name)}: ${JSON.stringify(field.example)}${comma}${comment}`
	})
	return `{\n${lines.join("\n")}\n}`
}
