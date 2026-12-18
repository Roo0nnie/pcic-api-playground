"use client"

import { Key01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/core/components/ui/button"
import { Icon } from "@/features/api-workbench/components/icon"
import { describeExpiry, isFresh } from "@/features/api-workbench/lib/token"
import type { Environment } from "@/features/api-workbench/lib/types"
import { useNow } from "@/features/api-workbench/lib/use-now"
import { useSession } from "@/features/api-workbench/store/session"
import { ensureToken } from "@/features/api-workbench/store/token"
import { useWorkbench } from "@/features/api-workbench/store/workbench"

export function TokenStatus({ env }: { env: Environment }) {
	const auth = useWorkbench(s => s.auth)
	const status = useSession(s => s.tokenStatus)
	const error = useSession(s => s.tokenError)
	const now = useNow(15_000)

	if (env.token.trim()) {
		return (
			<span
				className="text-muted-foreground hidden items-center gap-1 text-xs lg:inline-flex"
				title="This environment has its own token, so the automatic one is not used."
			>
				<Icon icon={Key01Icon} /> Environment token
			</span>
		)
	}
	if (!auth.auto) {
		return (
			<span className="text-muted-foreground hidden text-xs lg:inline">Automatic token off</span>
		)
	}

	const fresh = isFresh(auth, now)
	const label =
		status === "loading"
			? "Getting token…"
			: status === "error"
				? "Token failed"
				: describeExpiry(auth, now)
	return (
		<Button
			variant="ghost"
			size="sm"
			className={
				status === "error" || (!fresh && auth.accessToken) ? "text-destructive" : undefined
			}
			disabled={status === "loading"}
			onClick={() => void ensureToken({ force: true })}
			title={
				error ||
				"Click to get a new token now. A new one is also fetched automatically when it expires."
			}
			aria-label={`Bearer token: ${label}. Get a new token`}
		>
			<Icon icon={Key01Icon} /> <span className="hidden lg:inline">{label}</span>
		</Button>
	)
}
