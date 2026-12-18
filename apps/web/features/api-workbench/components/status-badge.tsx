import { cn } from "@/core/lib/utils"

function tone(status: number | null): string {
	if (status === null || status >= 500) return "bg-red-500/15 text-red-700 dark:text-red-300"
	if (status >= 400) return "bg-amber-500/15 text-amber-800 dark:text-amber-300"
	if (status >= 300) return "bg-sky-500/15 text-sky-800 dark:text-sky-300"
	return "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
}

export function StatusBadge({ status, text }: { status: number | null; text?: string }) {
	return (
		<span
			className={cn("shrink-0 rounded px-1.5 py-0.5 font-mono text-xs font-semibold", tone(status))}
		>
			{status === null ? "No response" : `${status}${text ? ` ${text}` : ""}`}
		</span>
	)
}
