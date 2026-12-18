// Server-side forwarding. Nothing here logs or stores request data.
import type { HttpMethod, ProxyRequest, ProxyResponse } from "./types"

const METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"]
const BLOCKED_HEADERS = new Set([
	"host",
	"content-length",
	"connection",
	"transfer-encoding",
	"expect",
	"upgrade",
	"keep-alive",
])
const MAX_RESPONSE_BYTES = 10 * 1024 * 1024

function list(value: string | undefined): string[] {
	return (value ?? "")
		.split(",")
		.map(item => item.trim())
		.filter(Boolean)
}

/** `allowedTargets` is a comma-separated list of origins; empty allows any http(s) URL. */
export function parseProxyRequest(
	input: unknown,
	allowedTargets: string | undefined
): ProxyRequest | string {
	if (typeof input !== "object" || input === null) return "Invalid proxy payload"
	const { url, method, headers, body, timeoutMs } = input as Partial<ProxyRequest>

	if (typeof url !== "string") return "Missing URL"
	let target: URL
	try {
		target = new URL(url)
	} catch {
		return `Invalid URL "${url}". Check the environment's Base URL.`
	}
	if (target.protocol !== "http:" && target.protocol !== "https:")
		return "Only http and https URLs are supported"
	if (target.username || target.password) return "Credentials in the URL are not supported"

	const allowed = list(allowedTargets)
	if (
		allowed.length > 0 &&
		!allowed.some(entry => URL.canParse(entry) && new URL(entry).origin === target.origin)
	) {
		return `${target.origin} is not in PCIC_ALLOWED_TARGETS`
	}
	if (!method || !METHODS.includes(method)) return "Unsupported method"
	if (typeof headers !== "object" || headers === null) return "Missing headers"
	if (body !== undefined && typeof body !== "string") return "Body must be a string"

	return {
		url: target.toString(),
		method,
		headers: Object.fromEntries(
			Object.entries(headers).filter(
				([name, value]) => typeof value === "string" && !BLOCKED_HEADERS.has(name.toLowerCase())
			)
		),
		body: method === "GET" ? undefined : body,
		timeoutMs: Math.min(Math.max(Number(timeoutMs) || 30_000, 100), 300_000),
	}
}

async function readLimited(response: Response): Promise<Uint8Array[]> {
	const chunks: Uint8Array[] = []
	let size = 0
	if (!response.body) return chunks
	const reader = response.body.getReader()
	for (;;) {
		const { done, value } = await reader.read()
		if (done) return chunks
		size += value.byteLength
		if (size > MAX_RESPONSE_BYTES) {
			await reader.cancel()
			throw new Error("Response is larger than 10 MB")
		}
		chunks.push(value)
	}
}

function describeError(error: unknown): string {
	if (!(error instanceof Error)) return "Request failed"
	const cause = error.cause as { code?: string; message?: string } | undefined
	const detail = cause?.code ?? cause?.message
	return detail ? `${error.message}: ${detail}` : error.message
}

export async function forward(
	request: ProxyRequest,
	clientSignal?: AbortSignal
): Promise<ProxyResponse> {
	const timeout = AbortSignal.timeout(request.timeoutMs)
	const signal = clientSignal ? AbortSignal.any([timeout, clientSignal]) : timeout
	const started = performance.now()
	const elapsed = () => Math.round(performance.now() - started)
	let status: number | null = null
	let statusText = ""
	let headers: Record<string, string> = {}

	try {
		const response = await fetch(request.url, {
			method: request.method,
			headers: request.headers,
			body: request.body,
			// Never follow redirects: x-api-key would be sent on to the new host.
			redirect: "manual",
			cache: "no-store",
			signal,
		})
		status = response.status
		statusText = response.statusText
		headers = Object.fromEntries(response.headers)
		const bytes = Buffer.concat(await readLimited(response))
		return {
			status,
			statusText,
			headers,
			latencyMs: elapsed(),
			sizeBytes: bytes.byteLength,
			body: bytes.toString("utf8"),
		}
	} catch (error) {
		const message = timeout.aborted
			? `Timed out after ${request.timeoutMs} ms`
			: describeError(error)
		return {
			status,
			statusText,
			headers,
			latencyMs: elapsed(),
			sizeBytes: 0,
			body: "",
			error: message,
		}
	}
}
