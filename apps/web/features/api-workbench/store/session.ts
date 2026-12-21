// In-memory only: drafts and responses are gone on reload.
import { endpoints as builtIn } from "@/features/api-workbench/config/endpoints"
import { newId } from "@/features/api-workbench/lib/environments"
import { parseJsonObject } from "@/features/api-workbench/lib/json"
import {
	buildBody,
	buildRequest,
	endpointAuth,
	defaultDraft,
	validateBody,
	type Draft,
	type Issue,
} from "@/features/api-workbench/lib/request"
import { sendViaProxy } from "@/features/api-workbench/lib/send"
import { createStore } from "@/features/api-workbench/lib/store"
import type { Endpoint, Environment, ProxyResponse } from "@/features/api-workbench/lib/types"

import { ensureToken } from "./token"
import { useWorkbench } from "./workbench"

export type Mode = "form" | "raw"

export interface ResponseState extends ProxyResponse {
	requestId: string
}

interface SessionState {
	ready: boolean
	mode: Mode
	drafts: Record<string, Draft>
	responses: Record<string, ResponseState>
	pending: Record<string, AbortController>
	/** Validation problems shown after a blocked send. */
	blocked: Record<string, Issue[]>
	tokenStatus: "idle" | "loading" | "error"
	tokenError: string
	setMode: (mode: Mode) => void
	setDraft: (endpointId: string, draft: Draft) => void
	send: (options?: { force?: boolean }) => Promise<void>
	cancel: (endpointId: string) => void
}

const routeKey = (e: Endpoint) => `${e.method} ${e.path}`

/** True when `endpoint` is a custom endpoint that stands in for a built-in one. */
export function isBuiltInPath(endpoint: Endpoint): boolean {
	return Boolean(endpoint.custom) && builtIn.some(b => routeKey(b) === routeKey(endpoint))
}

/**
 * Built-in endpoints are read-only, so editing one saves a custom copy. That copy
 * replaces the built-in rather than sitting beside it; deleting the copy brings the
 * built-in back.
 */
export function allEndpoints(custom: Endpoint[]): Endpoint[] {
	const taken = new Set(custom.map(routeKey))
	return [...builtIn.filter(e => !taken.has(routeKey(e))), ...custom]
}

export function findEndpoint(id: string, custom: Endpoint[]): Endpoint {
	return allEndpoints(custom).find(e => e.id === id) ?? builtIn[0]!
}

export function activeEnvironment(
	environments: Environment[],
	id: string
): Environment | undefined {
	return environments.find(e => e.id === id) ?? environments[0]
}

const without = <T>(record: Record<string, T>, key: string) => {
	const rest = { ...record }
	delete rest[key]
	return rest
}

export const useSession = createStore<SessionState>((set, get) => ({
	ready: false,
	mode: "form",
	drafts: {},
	responses: {},
	pending: {},
	blocked: {},
	tokenStatus: "idle",
	tokenError: "",
	setMode: mode => set({ mode }),
	setDraft: (endpointId, draft) =>
		set(s => ({
			drafts: { ...s.drafts, [endpointId]: draft },
			blocked: without(s.blocked, endpointId),
		})),
	cancel: endpointId => get().pending[endpointId]?.abort(),
	send: async ({ force = false } = {}) => {
		const workbench = useWorkbench.getState()
		const endpoint = findEndpoint(workbench.selectedId, workbench.customEndpoints)
		const env = activeEnvironment(workbench.environments, workbench.activeEnvId)
		const { drafts, mode, pending } = get()
		if (!env || pending[endpoint.id]) {
			return
		}

		const draft = drafts[endpoint.id] ?? defaultDraft(endpoint)
		const block = (issues: Issue[]) =>
			set(s => ({ blocked: { ...s.blocked, [endpoint.id]: issues } }))
		if (mode === "raw" && draft.rawText !== null) {
			const parsed = parseJsonObject(draft.rawText)
			if (!parsed.ok) {
				return block([{ field: "JSON", message: parsed.error }])
			}
		}
		const body = buildBody(endpoint, draft, workbench.region)
		const issues = validateBody(endpoint, body)
		if (issues.length && !force) {
			return block(issues)
		}
		if (!env.baseUrl.trim()) {
			return block([{ field: "Base URL", message: "is empty. Edit the environment." }])
		}

		const controller = new AbortController()
		set(s => ({
			pending: { ...s.pending, [endpoint.id]: controller },
			blocked: without(s.blocked, endpoint.id),
		}))
		const finish = () => set(s => ({ pending: without(s.pending, endpoint.id) }))

		// A token typed into the environment wins over the automatic one.
		let token = env.token
		let automatic = false
		// generate_token and refresh_token do not use a bearer token: never fetch one for them.
		const needsBearer = endpointAuth(endpoint) === "bearer-api-key"
		if (needsBearer && !token.trim() && workbench.auth.auto) {
			const outcome = await ensureToken()
			if ("token" in outcome) {
				token = outcome.token
				automatic = true
			} else if (!force) {
				finish()
				return block([{ field: "Token", message: outcome.error }])
			}
		}

		const run = (bearer: string) =>
			sendViaProxy(buildRequest(endpoint, { ...env, token: bearer }, body), controller.signal)
		let response = await run(token)
		if (needsBearer && automatic && response.status === 401) {
			// The server may reject a token the clock still calls fresh: renew once and retry.
			const outcome = await ensureToken({ force: true })
			if ("token" in outcome) {
				response = await run(outcome.token)
			}
		}

		set(s => ({
			pending: without(s.pending, endpoint.id),
			responses: { ...s.responses, [endpoint.id]: { ...response, requestId: newId() } },
		}))
		useWorkbench.getState().addHistory({
			endpointId: endpoint.id,
			method: endpoint.method,
			path: endpoint.path,
			environmentName: env.name,
			timestamp: Date.now(),
			status: response.status,
			latencyMs: response.latencyMs,
			body: JSON.stringify(body, null, 2),
		})
	},
}))
