import { sendViaProxy } from "@/features/api-workbench/lib/send"
import { isFresh, parseTokenResponse } from "@/features/api-workbench/lib/token"
import { useSession } from "@/features/api-workbench/store/session"
import { useWorkbench } from "@/features/api-workbench/store/workbench"

export type TokenOutcome = { token: string } | { error: string }

let inflight: Promise<TokenOutcome> | null = null

async function fetchToken(): Promise<TokenOutcome> {
	const { tokenUrl } = useWorkbench.getState().auth
	useSession.setState({ tokenStatus: "loading", tokenError: "" })

	const response = await sendViaProxy(
		{
			url: tokenUrl,
			method: "GET",
			headers: { Accept: "application/json" },
			timeoutMs: 15_000,
		},
		new AbortController().signal
	)

	let error = response.error ?? ""
	if (!error && response.status !== 200) {
		error = `The token service answered ${response.status ?? "nothing"}`
	}
	if (!error) {
		const parsed = parseTokenResponse(response.body, Date.now())
		if ("error" in parsed) {
			error = parsed.error
		} else {
			useWorkbench.getState().setAuth(parsed)
			useSession.setState({ tokenStatus: "idle", tokenError: "" })
			return { token: parsed.accessToken }
		}
	}

	useSession.setState({ tokenStatus: "error", tokenError: error })
	return { error: `Could not get a token: ${error}` }
}

/**
 * The automatic bearer token: the saved one while it is still fresh, otherwise a new one.
 * Concurrent callers share one request.
 */
export function ensureToken({ force = false }: { force?: boolean } = {}): Promise<TokenOutcome> {
	const { auth } = useWorkbench.getState()
	if (!force && isFresh(auth, Date.now())) {
		return Promise.resolve({ token: auth.accessToken })
	}
	inflight ??= fetchToken().finally(() => {
		inflight = null
	})
	return inflight
}
