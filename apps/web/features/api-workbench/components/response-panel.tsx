"use client"

import { useDeferredValue, useMemo, useState } from "react"
import { Copy01Icon, Download01Icon, Loading03Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/core/components/ui/tabs"
import { Icon } from "@/features/api-workbench/components/icon"
import { JsonTree, subtreeMatches } from "@/features/api-workbench/components/json-tree"
import { StatusBadge } from "@/features/api-workbench/components/status-badge"
import { TableView } from "@/features/api-workbench/components/table-view"
import { copyText, downloadText } from "@/features/api-workbench/lib/download"
import { findRows, toCsv } from "@/features/api-workbench/lib/table"
import type { Endpoint, JsonValue } from "@/features/api-workbench/lib/types"
import { useSession, type ResponseState } from "@/features/api-workbench/store/session"

const MAX_RAW_CHARS = 500_000

export function ResponsePanel({ endpoint }: { endpoint: Endpoint }) {
	const response = useSession(s => s.responses[endpoint.id])
	const pending = useSession(s => Boolean(s.pending[endpoint.id]))

	return (
		<section
			aria-label="Response"
			aria-busy={pending}
			className="flex min-h-96 shrink-0 flex-col xl:min-h-0"
		>
			{pending ? (
				<div role="status" className="text-muted-foreground grid flex-1 place-items-center text-sm">
					<span className="flex items-center gap-2">
						<Icon icon={Loading03Icon} className="size-4 animate-spin" /> Waiting for response…
					</span>
				</div>
			) : response ? (
				<ResponseView key={response.requestId} endpoint={endpoint} response={response} />
			) : (
				<div className="text-muted-foreground grid flex-1 place-items-center p-6 text-center text-sm">
					Send the request to see status, timing and body here.
				</div>
			)}
		</section>
	)
}

function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
	return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function ResponseView({ endpoint, response }: { endpoint: Endpoint; response: ResponseState }) {
	const json = useMemo((): { value: JsonValue } | null => {
		try {
			return { value: JSON.parse(response.body) as JsonValue }
		} catch {
			return null
		}
	}, [response.body])
	const rows = useMemo(() => (json ? findRows(json.value) : null), [json])
	const [tab, setTab] = useState("pretty")
	const [query, setQuery] = useState("")
	const needle = useDeferredValue(query.trim().toLowerCase())
	const pretty = json ? JSON.stringify(json.value, null, 2) : response.body
	const filename = `${endpoint.id}-${response.status ?? "error"}`

	return (
		<>
			<div className="grid gap-2 border-b p-3">
				<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
					<StatusBadge status={response.status} text={response.statusText} />
					<span>
						<span className="text-muted-foreground">Time </span>
						{response.latencyMs} ms
					</span>
					<span>
						<span className="text-muted-foreground">Size </span>
						{formatBytes(response.sizeBytes)}
					</span>
					<div className="ml-auto flex flex-wrap gap-1.5">
						<Button
							variant="outline"
							size="xs"
							disabled={!response.body}
							onClick={() => copyText(pretty, "Response copied")}
						>
							<Icon icon={Copy01Icon} /> Copy JSON
						</Button>
						<Button
							variant="outline"
							size="xs"
							disabled={!json}
							onClick={() => downloadText(`${filename}.json`, pretty, "application/json")}
						>
							<Icon icon={Download01Icon} /> JSON
						</Button>
						<Button
							variant="outline"
							size="xs"
							disabled={!rows}
							// The BOM makes Excel read the file as UTF-8.
							onClick={() =>
								rows && downloadText(`${filename}.csv`, `﻿${toCsv(rows)}`, "text/csv;charset=utf-8")
							}
						>
							<Icon icon={Download01Icon} /> CSV
						</Button>
					</div>
				</div>
				{response.error && (
					<p
						role="alert"
						className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border p-2 text-xs break-words"
					>
						{response.error}
					</p>
				)}
				{response.status !== null && response.status >= 300 && response.status < 400 && (
					<p className="text-muted-foreground text-xs">
						Redirects are not followed. Point the Base URL at{" "}
						{response.headers.location ?? "the target"} if that is intended.
					</p>
				)}
				<div className="flex flex-wrap items-center gap-2">
					<Tabs value={tab} onValueChange={setTab}>
						<TabsList>
							<TabsTrigger value="pretty">Pretty</TabsTrigger>
							<TabsTrigger value="raw">Raw</TabsTrigger>
							{rows && <TabsTrigger value="table">Table</TabsTrigger>}
							<TabsTrigger value="headers">Headers</TabsTrigger>
						</TabsList>
					</Tabs>
					{tab === "pretty" && json && (
						<Input
							type="search"
							value={query}
							onChange={e => setQuery(e.target.value)}
							placeholder="Search keys and values"
							aria-label="Search response"
							className="h-8 min-w-40 flex-1 text-xs"
						/>
					)}
				</div>
			</div>

			<div className="min-h-0 flex-1 overflow-auto">
				{tab === "table" && rows ? (
					<TableView rows={rows} />
				) : (
					<div className="p-3 font-mono text-xs leading-5">
						{tab === "headers" ? (
							Object.entries(response.headers).length ? (
								<dl className="grid grid-cols-[max-content_1fr] gap-x-4">
									{Object.entries(response.headers).map(([name, value]) => (
										<div key={name} className="contents">
											<dt className="text-muted-foreground">{name}</dt>
											<dd className="break-all">{value}</dd>
										</div>
									))}
								</dl>
							) : (
								<p className="text-muted-foreground">No headers.</p>
							)
						) : !response.body ? (
							<p className="text-muted-foreground">Empty body.</p>
						) : tab === "pretty" && json ? (
							needle && !subtreeMatches("", json.value, needle) ? (
								<p className="text-muted-foreground">No matches.</p>
							) : (
								<JsonTree value={json.value} needle={needle} />
							)
						) : (
							<>
								{tab === "pretty" && (
									<p className="text-muted-foreground mb-2">Body is not JSON.</p>
								)}
								<pre className="break-all whitespace-pre-wrap">
									{response.body.slice(0, MAX_RAW_CHARS)}
								</pre>
								{response.body.length > MAX_RAW_CHARS && (
									<p className="text-muted-foreground">Truncated. Use Copy to get the full body.</p>
								)}
							</>
						)}
					</div>
				)}
			</div>
		</>
	)
}
