import Link from "next/link"
import {
	ApiIcon,
	ArrowRight01Icon,
	Globe02Icon,
	Key01Icon,
	SentIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"

import { Badge } from "@/core/components/ui/badge"
import { buttonVariants } from "@/core/components/ui/button"
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/core/components/ui/card"
import { endpoints } from "@/features/api-workbench/config/endpoints"
import { canAccess, type AccessProfile } from "@/features/dashboard/lib/access"

interface DashboardOverviewProps {
	user: {
		name: string | null
		email: string
	}
	access: AccessProfile
}

interface CategorySummary {
	name: string
	count: number
	examples: string[]
}

/** Built-in endpoints grouped by category, in catalog order. */
function summarizeCategories(): CategorySummary[] {
	const byName = new Map<string, CategorySummary>()
	for (const endpoint of endpoints) {
		const entry = byName.get(endpoint.category) ?? {
			name: endpoint.category,
			count: 0,
			examples: [],
		}
		entry.count += 1
		if (entry.examples.length < 2) {
			entry.examples.push(endpoint.path)
		}
		byName.set(endpoint.category, entry)
	}
	return [...byName.values()]
}

const categories = summarizeCategories()

const steps = [
	{
		icon: Globe02Icon,
		title: "Set the Region",
		body: "Enter it once in the header. It applies to every request, and any request can override it.",
	},
	{
		icon: Key01Icon,
		title: "Token is automatic",
		body: "A bearer token is fetched from the token service and renewed when it expires.",
	},
	{
		icon: SentIcon,
		title: "Send and inspect",
		body: "Fill example data, press Ctrl/Cmd+Enter, then view the response as JSON, raw or a table.",
	},
] as const satisfies readonly { icon: IconSvgElement; title: string; body: string }[]

export function DashboardOverview({ user, access }: DashboardOverviewProps) {
	const firstName = user.name?.trim().split(/\s+/)[0] || "there"
	const canUseWorkbench = canAccess(access, { requiredRole: "Admin" })

	return (
		<div className="flex w-full flex-col gap-8">
			<header className="flex flex-wrap items-end justify-between gap-4">
				<div className="min-w-0">
					<h1 className="text-2xl font-bold tracking-tight">Welcome back, {firstName}</h1>
					<p className="text-muted-foreground text-sm">
						Test the PCIC Mobile App API without leaving the browser.
					</p>
				</div>
				{access.roles.length ? (
					<div className="flex flex-wrap gap-1">
						{access.roles.map(role => (
							<Badge key={role} variant="secondary">
								{role}
							</Badge>
						))}
					</div>
				) : null}
			</header>

			<Card>
				<CardContent className="flex flex-wrap items-center justify-between gap-4">
					<div className="flex min-w-0 items-center gap-4">
						<div className="bg-primary text-primary-foreground flex size-12 shrink-0 items-center justify-center rounded-lg">
							<HugeiconsIcon icon={ApiIcon} strokeWidth={2} className="size-6" />
						</div>
						<div className="min-w-0">
							<p className="font-semibold">PCIC API Workbench</p>
							<p className="text-muted-foreground text-sm">
								{endpoints.length} endpoints in {categories.length} categories, ready to send.
							</p>
						</div>
					</div>
					{canUseWorkbench ? (
						<Link href="/api-workbench" className={buttonVariants({ size: "lg" })}>
							Open workbench
							<HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="size-4" />
						</Link>
					) : (
						<p className="text-muted-foreground text-sm">
							The workbench is limited to administrators.
						</p>
					)}
				</CardContent>
			</Card>

			<div className="grid gap-4 md:grid-cols-3">
				{steps.map((step, index) => (
					<Card key={step.title} size="sm">
						<CardHeader>
							<div className="flex items-center gap-3">
								<div className="bg-muted flex size-8 shrink-0 items-center justify-center rounded-md">
									<HugeiconsIcon icon={step.icon} strokeWidth={2} className="size-4" />
								</div>
								<CardTitle>
									{index + 1}. {step.title}
								</CardTitle>
							</div>
							<CardDescription>{step.body}</CardDescription>
						</CardHeader>
					</Card>
				))}
			</div>

			<section className="flex flex-col gap-3" aria-labelledby="api-categories">
				<h2 id="api-categories" className="text-lg font-semibold tracking-tight">
					API categories
				</h2>
				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{categories.map(category => {
						const body = (
							<>
								<div className="flex items-center justify-between gap-2">
									<span className="truncate text-sm font-medium">{category.name}</span>
									<Badge variant="secondary">{category.count}</Badge>
								</div>
								<ul className="text-muted-foreground mt-2 space-y-0.5 font-mono text-xs">
									{category.examples.map(path => (
										<li key={path} className="truncate">
											{path}
										</li>
									))}
								</ul>
							</>
						)
						const className = "border-border flex flex-col rounded-lg border p-3 transition-colors"
						return canUseWorkbench ? (
							<Link
								key={category.name}
								href="/api-workbench"
								className={`${className} hover:bg-muted/60 hover:border-ring/40 focus-visible:ring-ring/50 outline-none focus-visible:ring-[3px]`}
							>
								{body}
							</Link>
						) : (
							<div key={category.name} className={className}>
								{body}
							</div>
						)
					})}
				</div>
			</section>
		</div>
	)
}
