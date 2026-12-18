"use client"

import { useState } from "react"
import { ArrowRight01Icon, PlusSignIcon, Search01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import { cn } from "@/core/lib/utils"
import { CustomEndpointDialog } from "@/features/api-workbench/components/custom-endpoint-dialog"
import { Icon } from "@/features/api-workbench/components/icon"
import { MethodBadge } from "@/features/api-workbench/components/method-badge"
import type { Endpoint } from "@/features/api-workbench/lib/types"
import { allEndpoints } from "@/features/api-workbench/store/session"
import { useWorkbench } from "@/features/api-workbench/store/workbench"

export function Sidebar({ onSelect }: { onSelect?: () => void }) {
	const selectedId = useWorkbench(s => s.selectedId)
	const select = useWorkbench(s => s.select)
	const custom = useWorkbench(s => s.customEndpoints)
	const collapsed = useWorkbench(s => s.collapsed)
	const toggle = useWorkbench(s => s.toggleCategory)
	const [query, setQuery] = useState("")
	const [adding, setAdding] = useState(false)

	const needle = query.trim().toLowerCase()
	const groups = new Map<string, Endpoint[]>()
	for (const endpoint of allEndpoints(custom)) {
		if (
			needle &&
			!`${endpoint.path} ${endpoint.summary} ${endpoint.category}`.toLowerCase().includes(needle)
		)
			continue
		groups.set(endpoint.category, [...(groups.get(endpoint.category) ?? []), endpoint])
	}

	return (
		<div className="flex h-full flex-col">
			<div className="flex gap-2 p-2">
				<div className="relative flex-1">
					<Icon
						icon={Search01Icon}
						className="text-muted-foreground absolute top-2.5 left-2.5 size-3.5"
					/>
					<Input
						type="search"
						value={query}
						onChange={e => setQuery(e.target.value)}
						placeholder="Search endpoints"
						aria-label="Search endpoints"
						className="h-8 pl-8 text-sm"
					/>
				</div>
				<Button
					variant="outline"
					size="icon-sm"
					aria-label="Add custom endpoint"
					title="Add custom endpoint"
					onClick={() => setAdding(true)}
				>
					<Icon icon={PlusSignIcon} />
				</Button>
			</div>
			<nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-4" aria-label="Endpoints">
				{groups.size === 0 && (
					<p className="text-muted-foreground px-2 py-4 text-sm">No endpoint matches “{query}”.</p>
				)}
				{[...groups].map(([category, items]) => {
					const open = needle !== "" || !collapsed.includes(category)
					return (
						<div key={category}>
							<button
								type="button"
								aria-expanded={open}
								onClick={() => toggle(category)}
								className="text-muted-foreground hover:text-foreground flex w-full items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left text-xs font-semibold"
							>
								<Icon
									icon={ArrowRight01Icon}
									className={cn("size-3.5 transition-transform", open && "rotate-90")}
								/>
								<span className="flex-1 truncate">{category}</span>
								<span className="bg-muted rounded px-1.5 font-mono text-[10px]">
									{items.length}
								</span>
							</button>
							{open &&
								items.map(endpoint => (
									<button
										type="button"
										key={endpoint.id}
										title={`${endpoint.method} ${endpoint.path}`}
										aria-current={endpoint.id === selectedId ? "page" : undefined}
										onClick={() => {
											select(endpoint.id)
											onSelect?.()
										}}
										className={cn(
											"hover:bg-accent flex w-full items-center gap-1 rounded-md py-1.5 pr-2 pl-5 text-left",
											endpoint.id === selectedId && "bg-accent font-medium"
										)}
									>
										<MethodBadge method={endpoint.method} />
										<span className="truncate font-mono text-xs">
											{endpoint.path.replace(/^\/api\//, "")}
										</span>
									</button>
								))}
						</div>
					)
				})}
			</nav>
			{adding && <CustomEndpointDialog onClose={() => setAdding(false)} />}
		</div>
	)
}
