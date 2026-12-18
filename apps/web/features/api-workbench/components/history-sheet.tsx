"use client"

import { useState } from "react"
import { ArrowReloadHorizontalIcon, ArrowRight01Icon, SentIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/core/components/ui/button"
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/core/components/ui/sheet"
import { cn } from "@/core/lib/utils"
import { Icon } from "@/features/api-workbench/components/icon"
import { MethodBadge } from "@/features/api-workbench/components/method-badge"
import { StatusBadge } from "@/features/api-workbench/components/status-badge"
import { parseJsonObject } from "@/features/api-workbench/lib/json"
import { draftFromBody } from "@/features/api-workbench/lib/request"
import type { HistoryEntry } from "@/features/api-workbench/lib/types"
import { activeEnvironment, allEndpoints, useSession } from "@/features/api-workbench/store/session"
import { useWorkbench } from "@/features/api-workbench/store/workbench"

export function HistorySheet({
	open,
	onOpenChange,
}: {
	open: boolean
	onOpenChange: (open: boolean) => void
}) {
	const history = useWorkbench(s => s.history)
	const clear = useWorkbench(s => s.clearHistory)
	const [expanded, setExpanded] = useState("")

	// Replay uses the active environment, which may differ from the recorded one.
	const load = (entry: HistoryEntry, sendNow: boolean) => {
		const workbench = useWorkbench.getState()
		const env = activeEnvironment(workbench.environments, workbench.activeEnvId)
		const parsed = parseJsonObject(entry.body)
		if (!allEndpoints(workbench.customEndpoints).some(e => e.id === entry.endpointId)) {
			toast.error("That endpoint no longer exists")
			return
		}
		if (!env || !parsed.ok) {
			toast.error("Could not load this request")
			return
		}

		workbench.select(entry.endpointId)
		useSession
			.getState()
			.setDraft(entry.endpointId, draftFromBody(parsed.value, workbench.region, null))
		onOpenChange(false)
		// The recorded body was already sent once, so validation is not repeated.
		if (sendNow) void useSession.getState().send({ force: true })
	}

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent className="w-full gap-0 sm:max-w-lg">
				<SheetHeader className="border-b">
					<SheetTitle>History</SheetTitle>
					<SheetDescription>Last 50 requests. Bodies are stored in this browser.</SheetDescription>
					{history.length > 0 && (
						<Button
							variant="outline"
							size="sm"
							className="self-start"
							onClick={() => window.confirm("Clear all history?") && clear()}
						>
							Clear history
						</Button>
					)}
				</SheetHeader>
				<div className="min-h-0 flex-1 overflow-y-auto">
					{history.length === 0 && (
						<p className="text-muted-foreground p-4 text-sm">Send a request and it appears here.</p>
					)}
					{history.map(entry => {
						const isOpen = expanded === entry.id
						return (
							<div key={entry.id} className="border-b">
								<button
									type="button"
									aria-expanded={isOpen}
									onClick={() => setExpanded(isOpen ? "" : entry.id)}
									className="hover:bg-accent grid w-full gap-1 px-4 py-2.5 text-left"
								>
									<span className="flex min-w-0 items-center gap-1.5">
										<Icon
											icon={ArrowRight01Icon}
											className={cn("size-3.5 shrink-0", isOpen && "rotate-90")}
										/>
										<MethodBadge method={entry.method} />
										<span className="truncate font-mono text-xs">{entry.path}</span>
									</span>
									<span className="text-muted-foreground flex min-w-0 items-center gap-2 pl-5 text-xs">
										<StatusBadge status={entry.status} />
										<span className="shrink-0">{entry.latencyMs} ms</span>
										<span className="truncate">{entry.environmentName}</span>
										<time className="ml-auto shrink-0">
											{new Date(entry.timestamp).toLocaleString()}
										</time>
									</span>
								</button>
								{isOpen && (
									<div className="grid gap-2 px-4 pb-3">
										<pre className="bg-muted max-h-64 overflow-auto rounded-md p-2 font-mono text-xs">
											{entry.body}
										</pre>
										<div className="flex gap-2">
											<Button size="sm" variant="outline" onClick={() => load(entry, false)}>
												<Icon icon={ArrowReloadHorizontalIcon} /> Load into builder
											</Button>
											<Button size="sm" onClick={() => load(entry, true)}>
												<Icon icon={SentIcon} /> Replay now
											</Button>
										</div>
									</div>
								)}
							</div>
						)
					})}
				</div>
			</SheetContent>
		</Sheet>
	)
}
