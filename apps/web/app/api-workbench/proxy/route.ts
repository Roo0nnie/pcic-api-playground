import { forward, parseProxyRequest } from "@/features/api-workbench/lib/proxy"
import { checkAdmin } from "@/features/api-workbench/server/require-admin"
import { env } from "@/env"

export const dynamic = "force-dynamic"

const reject = (status: number, error: string) => Response.json({ error }, { status })

export async function POST(request: Request) {
	const admin = await checkAdmin()
	if (!admin.ok) {
		return admin.reason === "unavailable"
			? reject(503, "Could not verify your session. Try again.")
			: admin.reason === "signed-out"
				? reject(401, "Sign in again.")
				: reject(403, "The API Workbench is for administrators.")
	}

	// Browsers label cross-site requests; refuse them even though the session cookie would ride along.
	const site = request.headers.get("sec-fetch-site")
	if (site && site !== "same-origin" && site !== "none") {
		return reject(403, "Cross-site requests are not allowed")
	}
	// Requiring JSON forces a CORS preflight on other origins, which this route never approves.
	if (!request.headers.get("content-type")?.startsWith("application/json")) {
		return reject(415, "Expected application/json")
	}

	const input: unknown = await request.json().catch(() => null)
	const parsed = parseProxyRequest(input, env.PCIC_WORKBENCH_ALLOWED_TARGETS)
	if (typeof parsed === "string") {
		return reject(400, parsed)
	}

	return Response.json(await forward(parsed, request.signal), {
		headers: { "Cache-Control": "no-store" },
	})
}
