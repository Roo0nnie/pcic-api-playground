import type { Endpoint, Environment, JsonObject, Preset } from "@/features/api-workbench/lib/types"
import { env } from "@/env"

/**
 * The workbench's shared state (environments, custom endpoints, presets) lives in
 * the database, behind the administrators-only `/workbench` API, so it follows an
 * admin across browsers and is shared by the team.
 */
const BASE = `${env.NEXT_PUBLIC_API_BASE_URL}/${env.NEXT_PUBLIC_API_VERSION}/workbench`

export interface SharedState {
	environments: Environment[]
	endpoints: Endpoint[]
	presets: Preset[]
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`${BASE}${path}`, {
		...init,
		credentials: "include",
		headers: { "Content-Type": "application/json", ...init?.headers },
	})
	if (!response.ok) {
		let message = `Request failed (${response.status})`
		try {
			const body = (await response.json()) as { message?: string; error?: { message?: string } }
			message = body.message ?? body.error?.message ?? message
		} catch {
			// Non-JSON error body: keep the status message.
		}
		throw new Error(message)
	}
	return (await response.json()) as T
}

const put = (path: string, body: unknown) =>
	call<unknown>(path, { method: "PUT", body: JSON.stringify(body) })
const del = (path: string) => call<unknown>(path, { method: "DELETE" })

type ServerState = {
	environments: Array<Environment & { updatedAt?: string }>
	endpoints: Array<Omit<Endpoint, "custom"> & { updatedAt?: string }>
	presets: Array<Omit<Preset, "body"> & { body: unknown }>
}

export async function loadShared(): Promise<SharedState> {
	const state = await call<ServerState>("/state")
	return {
		environments: state.environments.map(({ updatedAt: _updatedAt, ...e }) => e),
		endpoints: state.endpoints.map(({ updatedAt: _updatedAt, ...e }) => ({ ...e, custom: true })),
		presets: state.presets.map(p => ({ ...p, body: p.body as JsonObject })),
	}
}

export const saveEnvironmentRemote = (e: Environment) =>
	put(`/environments/${encodeURIComponent(e.id)}`, e)
export const deleteEnvironmentRemote = (id: string) =>
	del(`/environments/${encodeURIComponent(id)}`)

export const saveEndpointRemote = (e: Endpoint) => {
	const { custom: _custom, ...rest } = e
	return put(`/endpoints/${encodeURIComponent(e.id)}`, rest)
}
export const deleteEndpointRemote = (id: string) => del(`/endpoints/${encodeURIComponent(id)}`)

export const savePresetRemote = (p: Preset) => put(`/presets/${encodeURIComponent(p.id)}`, p)
export const deletePresetRemote = (id: string) => del(`/presets/${encodeURIComponent(id)}`)
