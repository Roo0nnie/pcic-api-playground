"use client"

import { useState } from "react"

import { Button } from "@/core/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/core/components/ui/dialog"
import { Input } from "@/core/components/ui/input"
import { Label } from "@/core/components/ui/label"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/core/components/ui/select"
import { Textarea } from "@/core/components/ui/textarea"
import { newId } from "@/features/api-workbench/lib/environments"
import { fieldsFromExample, fieldsToExample } from "@/features/api-workbench/lib/schema"
import type { Endpoint, HttpMethod } from "@/features/api-workbench/lib/types"
import { allEndpoints, useSession } from "@/features/api-workbench/store/session"
import { useWorkbench } from "@/features/api-workbench/store/workbench"

const TEMPLATE = `{
  "Region": 3, // Required
  "FarmersID": 12345
}`

/** Creates a custom endpoint, edits `existing`, or copies the one passed as `template`. */
export function CustomEndpointDialog({
	existing,
	template,
	onClose,
}: {
	existing?: Endpoint
	template?: Endpoint
	onClose: () => void
}) {
	const source = existing ?? template
	const save = useWorkbench(s => s.saveCustomEndpoint)
	const [method, setMethod] = useState<HttpMethod>(source?.method ?? "POST")
	const [path, setPath] = useState(source?.path ?? "/api/")
	const [category, setCategory] = useState(source?.category ?? "Custom")
	const [summary, setSummary] = useState(source?.summary ?? "")
	const [example, setExample] = useState(source ? fieldsToExample(source.fields) : TEMPLATE)
	const [error, setError] = useState("")
	const categories = [...new Set(allEndpoints([]).map(e => e.category)), "Custom"]

	const submit = (event: React.FormEvent) => {
		event.preventDefault()
		const cleanPath = path.trim()
		if (!/^\/\S+$/.test(cleanPath)) return setError("Path must start with / and contain no spaces.")
		const result = fieldsFromExample(example)
		if ("error" in result) return setError(result.error)

		const id = existing?.id ?? `custom-${newId()}`
		// Drop the old draft so the form picks up the new fields.
		useSession.setState(s => {
			const drafts = { ...s.drafts }
			delete drafts[id]
			return { drafts }
		})
		save({
			id,
			method,
			path: cleanPath,
			category: category.trim() || "Custom",
			summary: summary.trim() || cleanPath,
			fields: result.fields,
			custom: true,
		})
		onClose()
	}

	return (
		<Dialog open onOpenChange={open => !open && onClose()}>
			<DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>{existing ? "Edit endpoint" : "Add custom endpoint"}</DialogTitle>
					<DialogDescription>Saved in this browser only.</DialogDescription>
				</DialogHeader>
				<form onSubmit={submit} className="grid gap-3">
					<div className="grid grid-cols-[7rem_1fr] gap-2">
						<div className="grid gap-1.5">
							<Label htmlFor="ce-method">Method</Label>
							<Select
								value={method}
								onValueChange={v => {
									if (v) {
										setMethod(v as HttpMethod)
									}
								}}
							>
								<SelectTrigger id="ce-method" className="w-full">
									<SelectValue>{method}</SelectValue>
								</SelectTrigger>
								<SelectContent>
									{["GET", "POST", "PUT", "PATCH", "DELETE"].map(m => (
										<SelectItem key={m} value={m}>
											{m}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="grid gap-1.5">
							<Label htmlFor="ce-path">Path</Label>
							<Input
								id="ce-path"
								value={path}
								onChange={e => setPath(e.target.value)}
								className="font-mono"
							/>
						</div>
					</div>
					<div className="grid grid-cols-2 gap-2">
						<div className="grid gap-1.5">
							<Label htmlFor="ce-category">Category</Label>
							<Input
								id="ce-category"
								list="ce-categories"
								value={category}
								onChange={e => setCategory(e.target.value)}
							/>
							<datalist id="ce-categories">
								{categories.map(c => (
									<option key={c} value={c} />
								))}
							</datalist>
						</div>
						<div className="grid gap-1.5">
							<Label htmlFor="ce-summary">Description</Label>
							<Input id="ce-summary" value={summary} onChange={e => setSummary(e.target.value)} />
						</div>
					</div>
					<div className="grid gap-1.5">
						<Label htmlFor="ce-example">Example body</Label>
						<Textarea
							id="ce-example"
							value={example}
							onChange={e => setExample(e.target.value)}
							spellCheck={false}
							className="min-h-48 font-mono text-xs"
						/>
						<p className="text-muted-foreground text-xs">
							Form fields come from this JSON. Put <code>{"// Required"}</code> after required
							properties, one per line.
						</p>
					</div>
					{error && (
						<p role="alert" className="text-destructive text-sm">
							{error}
						</p>
					)}
					<DialogFooter>
						<Button type="button" variant="ghost" onClick={onClose}>
							Cancel
						</Button>
						<Button type="submit">Save endpoint</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}
