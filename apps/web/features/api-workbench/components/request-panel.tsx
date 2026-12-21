"use client"

import { useState } from "react"
import {
	ArrowReloadHorizontalIcon,
	Cancel01Icon,
	CodeIcon,
	Copy01Icon,
	Copy02Icon,
	Delete02Icon,
	Edit02Icon,
	SentIcon,
	SparklesIcon,
	StopIcon,
} from "@hugeicons/core-free-icons"

import { Button } from "@/core/components/ui/button"
import { Switch } from "@/core/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/core/components/ui/tabs"
import { Textarea } from "@/core/components/ui/textarea"
import { CustomEndpointDialog } from "@/features/api-workbench/components/custom-endpoint-dialog"
import { FieldInput } from "@/features/api-workbench/components/field-input"
import { Icon } from "@/features/api-workbench/components/icon"
import { MethodBadge } from "@/features/api-workbench/components/method-badge"
import { PresetsMenu } from "@/features/api-workbench/components/presets-menu"
import { copyText } from "@/features/api-workbench/lib/download"
import { parseJsonObject, stripJsonComments } from "@/features/api-workbench/lib/json"
import {
	buildBody,
	buildRequest,
	defaultDraft,
	draftFromBody,
	exampleDraft,
	joinUrl,
	REGION,
	toCurl,
	type Draft,
} from "@/features/api-workbench/lib/request"
import type { Endpoint, Environment, JsonValue } from "@/features/api-workbench/lib/types"
import { isBuiltInPath, useSession, type Mode } from "@/features/api-workbench/store/session"
import { useWorkbench } from "@/features/api-workbench/store/workbench"

export function RequestPanel({
	endpoint,
	env,
	region,
}: {
	endpoint: Endpoint
	env: Environment
	region: number | null
}) {
	const stored = useSession(s => s.drafts[endpoint.id])
	const mode = useSession(s => s.mode)
	const setMode = useSession(s => s.setMode)
	const setDraft = useSession(s => s.setDraft)
	const pending = useSession(s => Boolean(s.pending[endpoint.id]))
	const blocked = useSession(s => s.blocked[endpoint.id])
	const send = useSession(s => s.send)
	const cancel = useSession(s => s.cancel)
	const removeCustom = useWorkbench(s => s.removeCustomEndpoint)
	const [maskSecrets, setMaskSecrets] = useState(true)
	const [dialog, setDialog] = useState<"edit" | "copy" | null>(null)
	const replacesBuiltIn = isBuiltInPath(endpoint)

	const draft = stored ?? defaultDraft(endpoint)
	const body = buildBody(endpoint, draft, region)
	const update = (next: Draft) => setDraft(endpoint.id, next)

	// Keep the typed text while it matches the body; otherwise (form edit, new global Region) reformat.
	const parsedRaw = draft.rawText === null ? null : parseJsonObject(draft.rawText)
	const rawError = parsedRaw && !parsedRaw.ok ? parsedRaw.error : null
	const keepRaw =
		parsedRaw && (!parsedRaw.ok || JSON.stringify(parsedRaw.value) === JSON.stringify(body))
	const rawText = keepRaw ? draft.rawText! : JSON.stringify(body, null, 2)

	const onRawChange = (text: string) => {
		const parsed = parseJsonObject(text)
		update(parsed.ok ? draftFromBody(parsed.value, region, text) : { ...draft, rawText: text })
	}

	// Pasting the guide's JSONC: drop the comments straight away.
	const onRawPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
		const { value, selectionStart, selectionEnd } = event.currentTarget
		const next =
			value.slice(0, selectionStart) +
			event.clipboardData.getData("text") +
			value.slice(selectionEnd)
		const parsed = parseJsonObject(next)
		if (!parsed.ok || stripJsonComments(next) === next) return
		event.preventDefault()
		update(draftFromBody(parsed.value, region, null))
	}

	const setValue = (name: string, value: JsonValue) =>
		update({
			values: { ...body, [name]: value },
			regionOverridden: draft.regionOverridden || name === REGION,
			rawText: null,
		})

	const removeKey = (name: string) => {
		const values = { ...body }
		delete values[name]
		update({ values, regionOverridden: true, rawText: null })
	}

	const fieldNames = new Set(endpoint.fields.map(f => f.name))
	const extras = Object.keys(body).filter(key => !fieldNames.has(key))
	const invalid = new Set(blocked?.map(issue => issue.field))
	const copyCurl = () =>
		copyText(
			toCurl(buildRequest(endpoint, env, body), maskSecrets),
			maskSecrets ? "cURL copied (secrets masked)" : "cURL copied with secrets"
		)

	return (
		<section
			aria-label="Request"
			className="flex min-h-0 shrink-0 flex-col border-b xl:border-r xl:border-b-0"
		>
			<div className="grid gap-2 border-b p-3">
				<div className="flex items-start gap-2">
					<div className="min-w-0 flex-1">
						<div className="flex items-center gap-1.5">
							<MethodBadge method={endpoint.method} className="w-auto text-xs" />
							<h2 className="truncate font-mono text-sm font-semibold">{endpoint.path}</h2>
						</div>
						<p className="text-muted-foreground text-xs">
							{endpoint.category} · {endpoint.summary}
						</p>
					</div>
					{endpoint.custom ? (
						<>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label="Edit endpoint"
								title="Edit endpoint"
								onClick={() => setDialog("edit")}
							>
								<Icon icon={Edit02Icon} />
							</Button>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label={replacesBuiltIn ? "Reset to built-in endpoint" : "Delete endpoint"}
								title={replacesBuiltIn ? "Reset to built-in endpoint" : "Delete endpoint"}
								onClick={() =>
									window.confirm(
										replacesBuiltIn
											? `Discard your changes to ${endpoint.path} and restore the built-in version? Its presets are deleted.`
											: `Delete ${endpoint.path} and its presets?`
									) && removeCustom(endpoint.id)
								}
							>
								<Icon icon={Delete02Icon} />
							</Button>
						</>
					) : (
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label="Copy as custom endpoint"
							title="Copy as custom endpoint"
							onClick={() => setDialog("copy")}
						>
							<Icon icon={Copy02Icon} />
						</Button>
					)}
				</div>

				<p
					className="bg-muted text-muted-foreground truncate rounded-md px-2 py-1 font-mono text-xs"
					title={joinUrl(env.baseUrl, endpoint.path)}
				>
					{env.baseUrl
						? joinUrl(env.baseUrl, endpoint.path)
						: "No Base URL set for this environment"}
				</p>

				<div className="flex gap-2">
					{pending ? (
						<Button variant="outline" className="flex-1" onClick={() => cancel(endpoint.id)}>
							<Icon icon={StopIcon} /> Cancel
						</Button>
					) : (
						<Button className="flex-1" onClick={() => void send()}>
							<Icon icon={SentIcon} /> Send
							<kbd className="ml-1 hidden rounded border border-current/30 px-1 font-mono text-[10px] opacity-80 sm:inline">
								Ctrl/⌘ ↵
							</kbd>
						</Button>
					)}
					<Button variant="outline" onClick={copyCurl}>
						<Icon icon={Copy01Icon} /> Copy as cURL
					</Button>
				</div>
				<label className="text-muted-foreground flex items-center gap-2 justify-self-end text-xs">
					<Switch size="sm" checked={maskSecrets} onCheckedChange={setMaskSecrets} />
					Mask secrets in cURL
				</label>

				{blocked && (
					<div
						role="alert"
						className="border-destructive/40 bg-destructive/5 rounded-md border p-2 text-xs"
					>
						<p className="text-destructive font-medium">Not sent</p>
						<ul className="mt-1 max-h-24 overflow-y-auto">
							{blocked.map(issue => (
								<li key={issue.field + issue.message}>
									<span className="font-mono">{issue.field}</span> {issue.message}
								</li>
							))}
						</ul>
						{!blocked.some(issue => issue.field === "JSON" || issue.field === "Base URL") && (
							<Button
								size="xs"
								variant="outline"
								className="mt-2"
								onClick={() => void send({ force: true })}
							>
								Send anyway
							</Button>
						)}
					</div>
				)}

				<div className="flex flex-wrap items-center gap-1.5">
					<Tabs value={mode} onValueChange={value => setMode(value as Mode)}>
						<TabsList>
							<TabsTrigger value="form">Form</TabsTrigger>
							<TabsTrigger value="raw">Raw JSON</TabsTrigger>
						</TabsList>
					</Tabs>
					<div className="ml-auto flex flex-wrap gap-1.5">
						<Button variant="outline" size="sm" onClick={() => update(exampleDraft(endpoint))}>
							<Icon icon={SparklesIcon} /> Fill Example Data
						</Button>
						<Button variant="outline" size="sm" onClick={() => update(defaultDraft(endpoint))}>
							<Icon icon={ArrowReloadHorizontalIcon} /> Reset to Defaults
						</Button>
						<PresetsMenu
							endpointId={endpoint.id}
							body={body}
							regionOverridden={draft.regionOverridden}
							disabled={rawError !== null}
							onLoad={preset =>
								update({
									values: preset.body,
									regionOverridden: preset.regionOverridden,
									rawText: null,
								})
							}
						/>
					</div>
				</div>
			</div>

			<div className="min-h-0 flex-1 p-3 xl:overflow-y-auto">
				{mode === "form" ? (
					<div className="grid gap-3">
						{rawError && (
							<p role="alert" className="text-destructive text-xs">
								Raw JSON has a syntax error. The form shows the last valid version; editing here
								discards the raw text.
							</p>
						)}
						<div className="grid grid-cols-1 gap-x-3 gap-y-3 sm:grid-cols-2">
							{endpoint.fields.map(field => (
								<FieldInput
									key={field.name}
									field={field}
									value={body[field.name]}
									invalid={invalid.has(field.name)}
									onChange={value => setValue(field.name, value)}
									hint={
										field.name === REGION && (
											<p className="text-muted-foreground text-[11px]">
												{draft.regionOverridden ? (
													<button
														type="button"
														className="underline underline-offset-2"
														onClick={() =>
															// Not overridden: the global Region replaces the value when sending.
															update({ values: body, regionOverridden: false, rawText: null })
														}
													>
														Overridden. Use global Region{region === null ? "" : ` (${region})`}
													</button>
												) : region === null ? (
													"Not set. Enter a Region in the header."
												) : (
													"From the global Region"
												)}
											</p>
										)
									}
								/>
							))}
						</div>
						{extras.length > 0 && (
							<div className="rounded-md border p-2 text-xs">
								<p className="text-muted-foreground mb-1">
									Extra properties from raw JSON (sent as they are)
								</p>
								<div className="flex flex-wrap gap-1.5">
									{extras.map(key => (
										<Button
											key={key}
											size="xs"
											variant="secondary"
											onClick={() => removeKey(key)}
											aria-label={`Remove ${key}`}
										>
											<span className="font-mono">{key}</span> <Icon icon={Cancel01Icon} />
										</Button>
									))}
								</div>
							</div>
						)}
					</div>
				) : (
					<div className="flex h-full min-h-80 flex-col gap-2">
						<div className="flex items-center gap-2 text-xs">
							<span
								role="status"
								className={rawError ? "text-destructive min-w-0" : "text-muted-foreground"}
							>
								{rawError ?? "Valid JSON. // comments are stripped before sending."}
							</span>
							<Button
								variant="ghost"
								size="xs"
								className="ml-auto"
								disabled={rawError !== null}
								onClick={() => update({ ...draft, rawText: null })}
							>
								<Icon icon={CodeIcon} /> Format
							</Button>
						</div>
						<Textarea
							aria-label="Request body JSON"
							aria-invalid={rawError !== null || undefined}
							value={rawText}
							onChange={e => onRawChange(e.target.value)}
							onPaste={onRawPaste}
							spellCheck={false}
							className="[field-sizing:fixed] min-h-72 flex-1 resize-none font-mono text-xs leading-5"
						/>
					</div>
				)}
			</div>

			{dialog && (
				<CustomEndpointDialog
					existing={dialog === "edit" ? endpoint : undefined}
					template={dialog === "copy" ? endpoint : undefined}
					onClose={() => setDialog(null)}
				/>
			)}
		</section>
	)
}
