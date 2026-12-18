import { cn } from "@/core/lib/utils"
import type { HttpMethod } from "@/features/api-workbench/lib/types"

const COLORS: Record<HttpMethod, string> = {
	GET: "text-sky-700 dark:text-sky-400",
	POST: "text-emerald-700 dark:text-emerald-400",
	PUT: "text-amber-700 dark:text-amber-400",
	PATCH: "text-violet-700 dark:text-violet-400",
	DELETE: "text-red-700 dark:text-red-400",
}

export function MethodBadge({ method, className }: { method: HttpMethod; className?: string }) {
	return (
		<span
			className={cn("w-11 shrink-0 font-mono text-[10px] font-bold", COLORS[method], className)}
		>
			{method}
		</span>
	)
}
