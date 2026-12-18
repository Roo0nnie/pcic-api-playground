import { fieldsFromExample } from "./schema"
import type { Endpoint, EndpointAuth, HttpMethod } from "./types"

/**
 * Parses the API user guide: `## Category`, then ``### `METHOD /path` `` blocks.
 * An endpoint can declare its credentials with a line `**Auth:** none` or
 * `**Auth:** api-key` before its request example; otherwise it uses the API key and bearer token.
 */
const AUTH_VALUES: EndpointAuth[] = ["none", "api-key", "bearer-api-key"]

export function parseGuide(markdown: string): Endpoint[] {
	const endpoints: Endpoint[] = []
	const sections = markdown.replace(/\r\n/g, "\n").split(/^## /m).slice(1)

	for (const section of sections) {
		const category = section.slice(0, section.indexOf("\n")).trim()
		for (const block of section.split(/^### /m).slice(1)) {
			const heading = /^`(GET|POST|PUT|PATCH|DELETE) (\S+)`/.exec(block)
			if (!heading) continue
			const [, method, path] = heading as unknown as [string, HttpMethod, string]

			const summary =
				block
					.split("\n")
					.slice(1)
					.find(line => line.trim() !== "")
					?.trim() ?? path
			const example = /```jsonc\n([\s\S]*?)```/.exec(block)?.[1]
			if (example === undefined) throw new Error(`${path}: no jsonc request example`)

			const result = fieldsFromExample(example)
			if ("error" in result) throw new Error(`${path}: ${result.error}`)

			const authLine = /^\*\*Auth:\*\*\s*(\S+)\s*$/m.exec(block.slice(0, block.indexOf(example)))?.[1]
			if (authLine !== undefined && !AUTH_VALUES.includes(authLine as EndpointAuth)) {
				throw new Error(`${path}: unknown Auth "${authLine}"`)
			}
			const auth = authLine as EndpointAuth | undefined

			endpoints.push({
				id: path.replace(/^\/(?:api\/)?/, ""),
				method,
				path,
				category,
				summary,
				fields: result.fields,
				...(auth && auth !== "bearer-api-key" ? { auth } : {}),
			})
		}
	}
	return endpoints
}
