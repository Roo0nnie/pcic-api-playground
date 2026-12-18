"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
	ArrowLeft01Icon,
	Clock01Icon,
	Menu01Icon,
	Settings02Icon,
} from "@hugeicons/core-free-icons"

import { ThemeToggle } from "@/core/components/theme-toggle"
import { Button, buttonVariants } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/core/components/ui/select"
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/core/components/ui/sheet"
import { EnvironmentsSheet } from "@/features/api-workbench/components/environments-sheet"
import { HistorySheet } from "@/features/api-workbench/components/history-sheet"
import { Icon } from "@/features/api-workbench/components/icon"
import { LogoutButton } from "@/features/api-workbench/components/logout-button"
import { RequestPanel } from "@/features/api-workbench/components/request-panel"
import { ResponsePanel } from "@/features/api-workbench/components/response-panel"
import { Sidebar } from "@/features/api-workbench/components/sidebar"
import { TokenStatus } from "@/features/api-workbench/components/token-status"
import { createEnvironment } from "@/features/api-workbench/lib/environments"
import type { Environment } from "@/features/api-workbench/lib/types"
import { activeEnvironment, findEndpoint, useSession } from "@/features/api-workbench/store/session"
import { hydrateWorkbench, useWorkbench } from "@/features/api-workbench/store/workbench"

export function Workbench({ defaults }: { defaults: Partial<Environment> }) {
	const ready = useSession(s => s.ready)
	const environments = useWorkbench(s => s.environments)
	const activeEnvId = useWorkbench(s => s.activeEnvId)
	const setActiveEnv = useWorkbench(s => s.setActiveEnv)
	const region = useWorkbench(s => s.region)
	const setRegion = useWorkbench(s => s.setRegion)
	const selectedId = useWorkbench(s => s.selectedId)
	const customEndpoints = useWorkbench(s => s.customEndpoints)

	const [navOpen, setNavOpen] = useState(false)
	const [envOpen, setEnvOpen] = useState(false)
	const [historyOpen, setHistoryOpen] = useState(false)

	useEffect(() => {
		let cancelled = false
		void hydrateWorkbench().then(() => {
			if (cancelled) return
			const state = useWorkbench.getState()
			if (state.environments.length === 0) {
				state.addEnvironments([createEnvironment(defaults)])
			}
			useSession.setState({ ready: true })
		})
		return () => {
			cancelled = true
		}
		// Hydrate once: later changes to `defaults` must not overwrite saved state.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || event.repeat) {
				return
			}
			// Dialogs and drawers have their own inputs: do not send from behind them.
			if (document.querySelector('[role="dialog"]')) {
				return
			}
			event.preventDefault()
			void useSession.getState().send()
		}
		window.addEventListener("keydown", onKeyDown)
		return () => window.removeEventListener("keydown", onKeyDown)
	}, [])

	const env = activeEnvironment(environments, activeEnvId)

	if (!ready || !env) {
		return (
			<div className="text-muted-foreground grid h-dvh place-items-center text-sm">
				Loading workbench…
			</div>
		)
	}

	const endpoint = findEndpoint(selectedId, customEndpoints)

	return (
		<div className="flex h-dvh flex-col">
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
				<Button
					variant="ghost"
					size="icon"
					className="md:hidden"
					aria-label="Show endpoints"
					onClick={() => setNavOpen(true)}
				>
					<Icon icon={Menu01Icon} />
				</Button>
				<Link
					href="/dashboard"
					className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
					aria-label="Back to dashboard"
					title="Back to dashboard"
				>
					<Icon icon={ArrowLeft01Icon} />
				</Link>
				<h1 className="truncate text-sm font-semibold">
					PCIC <span className="text-muted-foreground font-normal">API Workbench</span>
				</h1>
				<div className="ml-auto flex items-center gap-1.5">
					<label className="flex items-center gap-1.5 text-xs font-medium">
						<span className="hidden sm:inline">Region</span>
						<Input
							type="number"
							min={1}
							step={1}
							inputMode="numeric"
							value={region ?? ""}
							placeholder="Set"
							aria-label="Region for all requests"
							title="Region sent with every request. Change it in a request form to override it for that request."
							aria-invalid={region === null || undefined}
							onChange={e => {
								const value = Number.parseInt(e.target.value, 10)
								setRegion(Number.isFinite(value) ? value : null)
							}}
							className="h-7 w-16 text-center"
						/>
					</label>
					<TokenStatus env={env} />
					<Select
						value={env.id}
						onValueChange={value => {
							if (value) {
								setActiveEnv(value)
							}
						}}
					>
						<SelectTrigger size="sm" className="w-32 sm:w-48" aria-label="Active environment">
							<SelectValue>{env.name || "(unnamed)"}</SelectValue>
						</SelectTrigger>
						<SelectContent>
							{environments.map(item => (
								<SelectItem key={item.id} value={item.id}>
									{item.name || "(unnamed)"}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Button
						variant="outline"
						size="sm"
						onClick={() => setEnvOpen(true)}
						aria-label="Environments"
					>
						<Icon icon={Settings02Icon} /> <span className="hidden sm:inline">Environments</span>
					</Button>
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setHistoryOpen(true)}
						aria-label="History"
					>
						<Icon icon={Clock01Icon} /> <span className="hidden sm:inline">History</span>
					</Button>
					<ThemeToggle />
					<LogoutButton />
				</div>
			</header>

			<div className="flex min-h-0 flex-1">
				<aside className="bg-sidebar hidden w-72 shrink-0 border-r md:block">
					<Sidebar />
				</aside>
				<main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto xl:grid xl:grid-cols-2 xl:grid-rows-1 xl:overflow-hidden">
					<RequestPanel key={endpoint.id} endpoint={endpoint} env={env} region={region} />
					<ResponsePanel key={`response-${endpoint.id}`} endpoint={endpoint} />
				</main>
			</div>

			<Sheet open={navOpen} onOpenChange={setNavOpen}>
				<SheetContent side="left" className="w-80 gap-0 p-0">
					<SheetHeader className="border-b">
						<SheetTitle>Endpoints</SheetTitle>
						<SheetDescription className="sr-only">Choose an endpoint</SheetDescription>
					</SheetHeader>
					<div className="min-h-0 flex-1">
						<Sidebar onSelect={() => setNavOpen(false)} />
					</div>
				</SheetContent>
			</Sheet>
			<EnvironmentsSheet open={envOpen} onOpenChange={setEnvOpen} />
			<HistorySheet open={historyOpen} onOpenChange={setHistoryOpen} />
		</div>
	)
}
