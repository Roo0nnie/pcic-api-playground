import { useSyncExternalStore } from "react"

type Listener = () => void
type Patch<T> = Partial<T> | ((state: T) => Partial<T>)

export interface Store<T> {
	<S>(selector: (state: T) => S): S
	getState: () => T
	setState: (patch: Patch<T>) => void
	subscribe: (listener: Listener) => () => void
}

/**
 * A minimal external store. Selectors must return values that are stable
 * between renders (state slices or primitives), never freshly built objects.
 */
export function createStore<T extends object>(
	init: (set: (patch: Patch<T>) => void, get: () => T) => T
): Store<T> {
	const listeners = new Set<Listener>()
	let state: T

	const getState = () => state
	const setState = (patch: Patch<T>) => {
		state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) }
		for (const listener of listeners) {
			listener()
		}
	}
	const subscribe = (listener: Listener) => {
		listeners.add(listener)
		return () => {
			listeners.delete(listener)
		}
	}

	state = init(setState, getState)

	function useStore<S>(selector: (state: T) => S): S {
		return useSyncExternalStore(
			subscribe,
			() => selector(state),
			() => selector(state)
		)
	}

	return Object.assign(useStore, { getState, setState, subscribe })
}
