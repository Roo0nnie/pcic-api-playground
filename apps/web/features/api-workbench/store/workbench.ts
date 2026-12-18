import { toast } from "sonner"

import { endpoints as builtIn } from "@/features/api-workbench/config/endpoints"
import { createEnvironment, newId } from "@/features/api-workbench/lib/environments"
import { createStore } from "@/features/api-workbench/lib/store"
import { defaultAuth, type AuthState } from "@/features/api-workbench/lib/token"
import type {
	Endpoint,
	Environment,
	HistoryEntry,
	Preset,
} from "@/features/api-workbench/lib/types"

import {
	deleteEndpointRemote,
	deleteEnvironmentRemote,
	deletePresetRemote,
	loadShared,
	saveEndpointRemote,
	saveEnvironmentRemote,
	savePresetRemote,
} from "./remote"

export const HISTORY_LIMIT = 50
const STORAGE_KEY = "pcic-api-workbench"

interface PersistedState {
	environments: Environment[]
	activeEnvId: string
	/** Applied to every request's `Region`; `null` until the user sets it. */
	region: number | null
	/** The bearer token source shared by every environment. */
	auth: AuthState
	selectedId: string
	presets: Preset[]
	history: HistoryEntry[]
	customEndpoints: Endpoint[]
	collapsed: string[]
}

interface WorkbenchState extends PersistedState {
	select: (id: string) => void
	setRegion: (region: number | null) => void
	setAuth: (patch: Partial<AuthState>) => void
	setActiveEnv: (id: string) => void
	saveEnvironment: (env: Environment) => void
	addEnvironments: (envs: Environment[]) => void
	removeEnvironment: (id: string) => void
	savePreset: (preset: Omit<Preset, "id">) => void
	removePreset: (id: string) => void
	addHistory: (entry: Omit<HistoryEntry, "id">) => void
	clearHistory: () => void
	saveCustomEndpoint: (endpoint: Endpoint) => void
	removeCustomEndpoint: (id: string) => void
	toggleCategory: (category: string) => void
}


// ---------------------------------------------------------------------------
// Server sync
// ---------------------------------------------------------------------------
const SAVE_DELAY_MS = 600
const timers = new Map<string, ReturnType<typeof setTimeout>>()
let warned = false

function reportFailure(error: unknown) {
	// One toast per outage: a dead server would otherwise toast on every keystroke.
	if (warned) return
	warned = true
	toast.error(
		`Could not save to the server, so this change is not shared. ${
			error instanceof Error ? error.message : ""
		}`.trim()
	)
}

function run(task: Promise<unknown>) {
	task.then(
		() => {
			warned = false
		},
		reportFailure
	)
}

/** Saves after typing pauses, so editing an environment is one request, not one per key. */
function saveLater(key: string, task: () => Promise<unknown>) {
	const existing = timers.get(key)
	if (existing) clearTimeout(existing)
	timers.set(
		key,
		setTimeout(() => {
			timers.delete(key)
			run(task())
		}, SAVE_DELAY_MS)
	)
}

function cancelSave(key: string) {
	const existing = timers.get(key)
	if (existing) clearTimeout(existing)
	timers.delete(key)
}

const PERSISTED_KEYS = [
	"environments",
	"activeEnvId",
	"region",
	"auth",
	"selectedId",
	"presets",
	"history",
	"customEndpoints",
	"collapsed",
] as const satisfies readonly (keyof PersistedState)[]

export const useWorkbench = createStore<WorkbenchState>((set, get) => ({
	environments: [],
	activeEnvId: "",
	region: null,
	auth: defaultAuth,
	selectedId: builtIn[0]?.id ?? "",
	presets: [],
	history: [],
	customEndpoints: [],
	collapsed: [],
	select: selectedId => set({ selectedId }),
	setRegion: region => set({ region }),
	setAuth: patch => set(s => ({ auth: { ...s.auth, ...patch } })),
	setActiveEnv: activeEnvId => set({ activeEnvId }),
	saveEnvironment: env => {
		set(s => ({ environments: s.environments.map(e => (e.id === env.id ? env : e)) }))
		saveLater(`env:${env.id}`, () => saveEnvironmentRemote(env))
	},
	addEnvironments: envs => {
		set(s => ({
			environments: [...s.environments, ...envs],
			activeEnvId: envs[0]?.id ?? s.activeEnvId,
		}))
		for (const env of envs) run(saveEnvironmentRemote(env))
	},
	removeEnvironment: id => {
		cancelSave(`env:${id}`)
		run(deleteEnvironmentRemote(id))
		const remaining = get().environments.filter(e => e.id !== id)
		// The workbench always needs one environment: a blank one replaces the last.
		const replacement = remaining.length ? undefined : createEnvironment({ name: "Local" })
		const environments = replacement ? [replacement] : remaining
		const first = environments[0]
		set(s => ({
			environments,
			activeEnvId: s.activeEnvId === id && first ? first.id : s.activeEnvId,
		}))
		if (replacement) run(saveEnvironmentRemote(replacement))
	},
	savePreset: preset => {
		const saved: Preset = { ...preset, id: newId() }
		set(s => ({
			// Saving under an existing name for the same endpoint replaces it.
			presets: [
				...s.presets.filter(p => p.endpointId !== preset.endpointId || p.name !== preset.name),
				saved,
			],
		}))
		run(savePresetRemote(saved))
	},
	removePreset: id => {
		set(s => ({ presets: s.presets.filter(p => p.id !== id) }))
		run(deletePresetRemote(id))
	},
	addHistory: entry =>
		set(s => ({ history: [{ ...entry, id: newId() }, ...s.history].slice(0, HISTORY_LIMIT) })),
	clearHistory: () => set({ history: [] }),
	saveCustomEndpoint: endpoint => {
		set(s => ({
			customEndpoints: [...s.customEndpoints.filter(e => e.id !== endpoint.id), endpoint],
			selectedId: endpoint.id,
		}))
		run(saveEndpointRemote(endpoint))
	},
	removeCustomEndpoint: id => {
		set(s => ({
			customEndpoints: s.customEndpoints.filter(e => e.id !== id),
			presets: s.presets.filter(p => p.endpointId !== id),
			selectedId: s.selectedId === id ? (builtIn[0]?.id ?? "") : s.selectedId,
		}))
		// The server removes the endpoint's presets with it.
		run(deleteEndpointRemote(id))
	},
	toggleCategory: category =>
		set(s => ({
			collapsed: s.collapsed.includes(category)
				? s.collapsed.filter(c => c !== category)
				: [...s.collapsed, category],
		})),
}))

/**
 * Pulls the shared state (environments, custom endpoints, presets) from the server.
 *
 * The server wins once it holds anything. When it is still empty, whatever this
 * browser had saved is uploaded, so a workbench used before sharing existed keeps its
 * data. If the server cannot be reached the browser's own copy is used and the admin
 * is told that changes will not be shared.
 */
async function syncFromServer(): Promise<void> {
	try {
		const shared = await loadShared()
		const hasShared =
			shared.environments.length > 0 || shared.endpoints.length > 0 || shared.presets.length > 0
		if (hasShared) {
			const state = useWorkbench.getState()
			const activeEnvId = shared.environments.some(e => e.id === state.activeEnvId)
				? state.activeEnvId
				: (shared.environments[0]?.id ?? "")
			useWorkbench.setState({
				environments: shared.environments,
				customEndpoints: shared.endpoints,
				presets: shared.presets,
				activeEnvId,
			})
			return
		}
		const local = useWorkbench.getState()
		await Promise.all([
			...local.environments.map(saveEnvironmentRemote),
			...local.customEndpoints.map(saveEndpointRemote),
		])
		// Presets last: they point at endpoints by id.
		await Promise.all(local.presets.map(savePresetRemote))
	} catch (error) {
		toast.error(
			`Could not load shared workbench data. Showing this browser's copy; changes will not be shared. ${
				error instanceof Error ? error.message : ""
			}`.trim()
		)
	}
}

/** Loads saved state, then starts saving every change. Call once, in the browser. */
export async function hydrateWorkbench(): Promise<void> {
	try {
		const raw = localStorage.getItem(STORAGE_KEY)
		const saved: unknown = raw ? JSON.parse(raw) : null
		if (typeof saved === "object" && saved !== null) {
			const patch: Record<string, unknown> = {}
			for (const key of PERSISTED_KEYS) {
				const value = (saved as Record<string, unknown>)[key]
				const current = useWorkbench.getState()[key]
				const valid =
					key === "region"
						? value === null || typeof value === "number"
						: Array.isArray(current)
							? Array.isArray(value)
							: typeof value === typeof current
				if (valid) {
					// Saved auth may predate newer fields: keep their defaults.
					patch[key] = key === "auth" ? { ...defaultAuth, ...(value as object) } : value
				}
			}
			useWorkbench.setState(patch)
		}
	} catch {
		// Corrupt saved data: start clean rather than block the app.
	}

	await syncFromServer()

	useWorkbench.subscribe(() => {
		const state = useWorkbench.getState()
		const snapshot = Object.fromEntries(PERSISTED_KEYS.map(key => [key, state[key]]))
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
		} catch {
			toast.error("Browser storage is full. Clear history or presets.")
		}
	})

	// Keep this browser's copy current: it is the fallback when the server is unreachable.
	useWorkbench.setState({})
}
