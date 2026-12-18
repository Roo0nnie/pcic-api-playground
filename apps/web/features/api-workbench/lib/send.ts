import type { ProxyRequest, ProxyResponse } from "./types"

const failure = (error: string, latencyMs: number): ProxyResponse => ({
	status: null,
	statusText: "",
	latencyMs,
	sizeBytes: 0,
	headers: {},
	body: "",
	error,
})

export async function sendViaProxy(
	request: ProxyRequest,
	signal: AbortSignal
): Promise<ProxyResponse> {
	const started = performance.now()
	const elapsed = () => Math.round(performance.now() - started)
	try {
		const response = await fetch("/api-workbench/proxy", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(request),
			signal,
		})
		const data = (await response.json()) as ProxyResponse | { error: string }
		return response.ok
			? (data as ProxyResponse)
			: failure(data.error ?? `Proxy error ${response.status}`, elapsed())
	} catch (error) {
		if (signal.aborted) return failure("Request cancelled", elapsed())
		return failure(
			error instanceof Error ? `Proxy unreachable: ${error.message}` : "Proxy unreachable",
			elapsed()
		)
	}
}
