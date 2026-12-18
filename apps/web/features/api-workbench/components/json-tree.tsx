"use client"

import { useState } from "react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"

import { cn } from "@/core/lib/utils"
import { Icon } from "@/features/api-workbench/components/icon"
import type { JsonValue } from "@/features/api-workbench/lib/types"

const PAGE = 100

/** True when a key or primitive value anywhere in the subtree contains `needle` (lower case). */
export function subtreeMatches(name: string, value: JsonValue, needle: string): boolean {
	if (name.toLowerCase().includes(needle)) return true
	if (value === null || typeof value !== "object")
		return String(value).toLowerCase().includes(needle)
	return Object.entries(value).some(([key, child]) =>
		subtreeMatches(key, child as JsonValue, needle)
	)
}

function Highlight({ text, needle }: { text: string; needle: string }) {
	const at = needle ? text.toLowerCase().indexOf(needle) : -1
	if (at < 0) return <>{text}</>
	return (
		<>
			{text.slice(0, at)}
			<mark className="rounded-sm bg-amber-300/70 text-inherit dark:bg-amber-500/40">
				{text.slice(at, at + needle.length)}
			</mark>
			{text.slice(at + needle.length)}
		</>
	)
}

function Primitive({ value, needle }: { value: string | number | boolean | null; needle: string }) {
	const color =
		typeof value === "string"
			? "text-emerald-700 dark:text-emerald-400"
			: typeof value === "number"
				? "text-sky-700 dark:text-sky-400"
				: "text-violet-700 dark:text-violet-400"
	const text = typeof value === "string" ? JSON.stringify(value) : String(value)
	return (
		<span className={cn("break-all", color)}>
			<Highlight text={text} needle={needle} />
		</span>
	)
}

export function JsonTree({
	value,
	needle,
	name,
	depth = 0,
}: {
	value: JsonValue
	needle: string
	name?: string
	depth?: number
}) {
	const [toggled, setToggled] = useState<boolean | null>(null)
	const [limit, setLimit] = useState(PAGE)

	const label = name !== undefined && (
		<span className="text-muted-foreground">
			<Highlight text={name} needle={needle} />:{" "}
		</span>
	)

	if (value === null || typeof value !== "object") {
		return (
			<div className="pl-4">
				{label}
				<Primitive value={value} needle={needle} />
			</div>
		)
	}

	const isArray = Array.isArray(value)
	const all = Object.entries(value) as [string, JsonValue][]
	// A match on this node's own key keeps all of its children.
	const selfMatches = needle !== "" && name?.toLowerCase().includes(needle)
	const entries =
		needle && !selfMatches ? all.filter(([key, child]) => subtreeMatches(key, child, needle)) : all
	const open = needle ? (toggled ?? true) : (toggled ?? depth < 2)
	const [start, end] = isArray ? ["[", "]"] : ["{", "}"]

	return (
		<div>
			<button
				type="button"
				aria-expanded={open}
				onClick={() => setToggled(!open)}
				className="hover:bg-accent flex items-center text-left"
			>
				<Icon
					icon={ArrowRight01Icon}
					className={cn("mr-0.5 size-3.5 shrink-0", open && "rotate-90")}
				/>
				{label}
				<span>
					{start}
					{!open && `…${end}`}
				</span>
				<span className="text-muted-foreground ml-2">
					{all.length} {isArray ? "items" : "keys"}
				</span>
			</button>
			{open && (
				<>
					<div className="ml-1.5 border-l pl-2">
						{entries.slice(0, limit).map(([key, child]) => (
							<JsonTree key={key} name={key} value={child} needle={needle} depth={depth + 1} />
						))}
						{entries.length > limit && (
							<button
								type="button"
								className="pl-4 underline"
								onClick={() => setLimit(limit + PAGE)}
							>
								Show more ({entries.length - limit} hidden)
							</button>
						)}
					</div>
					<div className="pl-4">{end}</div>
				</>
			)}
		</div>
	)
}
