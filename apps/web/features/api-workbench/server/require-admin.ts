import "server-only"

import { ADMIN_ROLE } from "@repo/contracts"

import { getSession, SessionUnavailableError } from "@/services/better-auth/auth-server"
import { canAccess } from "@/features/dashboard/lib/access"
import { getAccess } from "@/features/dashboard/server/get-access"

export type AdminCheck =
	| { ok: true }
	| { ok: false; reason: "signed-out" | "forbidden" | "unavailable" }

/**
 * The workbench makes this server call arbitrary URLs, so it is limited to administrators.
 * A failed lookup is "unavailable", never a pass.
 */
export async function checkAdmin(): Promise<AdminCheck> {
	try {
		if (!(await getSession())) {
			return { ok: false, reason: "signed-out" }
		}
	} catch (error) {
		if (error instanceof SessionUnavailableError) {
			return { ok: false, reason: "unavailable" }
		}
		throw error
	}

	const access = await getAccess()
	if (access.status === "error") {
		return { ok: false, reason: "unavailable" }
	}
	return canAccess(access, { requiredRole: ADMIN_ROLE })
		? { ok: true }
		: { ok: false, reason: "forbidden" }
}
