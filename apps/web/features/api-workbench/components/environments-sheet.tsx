"use client"

import { useRef, useState } from "react"
import {
	Cancel01Icon,
	Copy01Icon,
	Delete02Icon,
	Download01Icon,
	PlusSignIcon,
	Upload01Icon,
} from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import { Label } from "@/core/components/ui/label"
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/core/components/ui/sheet"
import { Switch } from "@/core/components/ui/switch"
import { cn } from "@/core/lib/utils"
import { Icon } from "@/features/api-workbench/components/icon"
import { SecretInput } from "@/features/api-workbench/components/secret-input"
import { downloadText } from "@/features/api-workbench/lib/download"
import {
	createEnvironment,
	exportEnvironments,
	importEnvironments,
	newId,
} from "@/features/api-workbench/lib/environments"
import { describeExpiry, jwtExpiry } from "@/features/api-workbench/lib/token"
import type { Environment, Header } from "@/features/api-workbench/lib/types"
import { useNow } from "@/features/api-workbench/lib/use-now"
import { activeEnvironment, useSession } from "@/features/api-workbench/store/session"
import { ensureToken } from "@/features/api-workbench/store/token"
import { useWorkbench } from "@/features/api-workbench/store/workbench"

export function EnvironmentsSheet({
	open,
	onOpenChange,
}: {
	open: boolean
	onOpenChange: (open: boolean) => void
}) {
	const environments = useWorkbench(s => s.environments)
	const activeEnvId = useWorkbench(s => s.activeEnvId)
	const setActiveEnv = useWorkbench(s => s.setActiveEnv)
	const saveEnvironment = useWorkbench(s => s.saveEnvironment)
	const addEnvironments = useWorkbench(s => s.addEnvironments)
	const removeEnvironment = useWorkbench(s => s.removeEnvironment)
	const [includeSecrets, setIncludeSecrets] = useState(false)
	const fileInput = useRef<HTMLInputElement>(null)
	const env = activeEnvironment(environments, activeEnvId)
	if (!env) return null

	const update = (patch: Partial<Environment>) => saveEnvironment({ ...env, ...patch })
	const updateHeader = (index: number, patch: Partial<Header>) =>
		update({ headers: env.headers.map((h, i) => (i === index ? { ...h, ...patch } : h)) })
	const duplicate = () =>
		addEnvironments([
			createEnvironment({
				...env,
				id: newId(),
				name: `${env.name} copy`,
				headers: env.headers.map(h => ({ ...h })),
			}),
		])

	const importFile = async (file: File | undefined) => {
		if (!file) return
		try {
			const imported = importEnvironments(await file.text())
			addEnvironments(imported)
			toast.success(`Imported ${imported.length} environment(s)`)
		} catch (error) {
			toast.error(error instanceof Error ? `Import failed: ${error.message}` : "Import failed")
		}
	}

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-lg">
				<SheetHeader className="border-b">
					<SheetTitle>Environments</SheetTitle>
					<SheetDescription>
						Changes save as you type. Secrets stay in this browser.
					</SheetDescription>
				</SheetHeader>

				<AuthSection />
				<div className="flex flex-wrap gap-1.5 border-b p-4">
					{environments.map(item => (
						<button
							type="button"
							key={item.id}
							onClick={() => setActiveEnv(item.id)}
							aria-pressed={item.id === env.id}
							className={cn(
								"hover:bg-accent max-w-48 truncate rounded-md border px-2.5 py-1 text-sm",
								item.id === env.id && "border-primary bg-primary/10 font-medium"
							)}
						>
							{item.name || "(unnamed)"}
						</button>
					))}
					<Button size="sm" variant="ghost" onClick={() => addEnvironments([createEnvironment()])}>
						<Icon icon={PlusSignIcon} /> New
					</Button>
				</div>

				<div className="grid gap-4 p-4">
					<Field id="env-name" label="Name">
						<Input
							id="env-name"
							value={env.name}
							onChange={e => update({ name: e.target.value })}
						/>
					</Field>
					<Field id="env-url" label="Base URL">
						<Input
							id="env-url"
							type="url"
							value={env.baseUrl}
							onChange={e => update({ baseUrl: e.target.value })}
							placeholder="http://127.0.0.1:8082"
							spellCheck={false}
							className="font-mono text-xs"
						/>
					</Field>
					<Field id="env-key" label="x-api-key">
						<SecretInput
							key={`key-${env.id}`}
							id="env-key"
							value={env.apiKey}
							onChange={apiKey => update({ apiKey })}
						/>
					</Field>
					<Field id="env-token" label="Bearer token override (optional)">
						<SecretInput
							key={`token-${env.id}`}
							id="env-token"
							value={env.token}
							onChange={token => update({ token })}
							paste
						/>
						<p className="text-muted-foreground text-xs">
							Leave empty to use the automatic token from the section above.
						</p>
					</Field>
					<div className="grid grid-cols-2 gap-3">
						<Field id="env-timeout" label="Timeout (ms)">
							<Input
								id="env-timeout"
								type="number"
								min={100}
								step={1000}
								value={env.timeoutMs}
								onChange={e => update({ timeoutMs: Number(e.target.value) })}
							/>
						</Field>
					</div>

					<div className="grid gap-2">
						<Label>Extra headers</Label>
						{env.headers.map((header, index) => (
							<div key={index} className="flex gap-1.5">
								<Input
									value={header.name}
									onChange={e => updateHeader(index, { name: e.target.value })}
									placeholder="Header"
									aria-label="Header name"
									className="font-mono text-xs"
								/>
								<Input
									value={header.value}
									onChange={e => updateHeader(index, { value: e.target.value })}
									placeholder="Value"
									aria-label="Header value"
									className="font-mono text-xs"
								/>
								<Button
									variant="ghost"
									size="icon"
									aria-label="Remove header"
									onClick={() => update({ headers: env.headers.filter((_, i) => i !== index) })}
								>
									<Icon icon={Cancel01Icon} />
								</Button>
							</div>
						))}
						<Button
							variant="outline"
							size="sm"
							className="justify-self-start"
							onClick={() => update({ headers: [...env.headers, { name: "", value: "" }] })}
						>
							<Icon icon={PlusSignIcon} /> Add header
						</Button>
					</div>

					<div className="flex gap-2 border-t pt-4">
						<Button variant="outline" size="sm" onClick={duplicate}>
							<Icon icon={Copy01Icon} /> Duplicate
						</Button>
						<Button
							variant="outline"
							size="sm"
							className="text-destructive"
							onClick={() =>
								window.confirm(`Delete environment "${env.name}"?`) && removeEnvironment(env.id)
							}
						>
							<Icon icon={Delete02Icon} /> Delete
						</Button>
					</div>

					<div className="grid gap-2 border-t pt-4">
						<h3 className="text-sm font-medium">Share configuration</h3>
						<label className="flex items-center gap-2 text-sm">
							<Switch checked={includeSecrets} onCheckedChange={setIncludeSecrets} />
							Include API keys, tokens and header values
						</label>
						<div className="flex gap-2">
							<Button
								variant="outline"
								size="sm"
								onClick={() =>
									downloadText(
										"pcic-environments.json",
										exportEnvironments(environments, includeSecrets),
										"application/json"
									)
								}
							>
								<Icon icon={Download01Icon} /> Export all
							</Button>
							<Button variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
								<Icon icon={Upload01Icon} /> Import
							</Button>
							<input
								ref={fileInput}
								type="file"
								accept="application/json,.json"
								hidden
								onChange={e => {
									void importFile(e.target.files?.[0])
									e.target.value = ""
								}}
							/>
						</div>
					</div>
				</div>
			</SheetContent>
		</Sheet>
	)
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
	return (
		<div className="grid gap-1.5">
			<Label htmlFor={id}>{label}</Label>
			{children}
		</div>
	)
}

/** The bearer token source shared by every environment. */
function AuthSection() {
	const auth = useWorkbench(s => s.auth)
	const setAuth = useWorkbench(s => s.setAuth)
	const status = useSession(s => s.tokenStatus)
	const error = useSession(s => s.tokenError)
	const now = useNow(15_000)

	return (
		<div className="grid gap-3 border-b p-4">
			<div className="flex items-center justify-between gap-3">
				<div>
					<h3 className="text-sm font-medium">Bearer token (all environments)</h3>
					<p className="text-muted-foreground text-xs">
						Fetched when missing or about to expire, and again if a request is rejected with 401.
					</p>
				</div>
				<Switch
					checked={auth.auto}
					onCheckedChange={auto => setAuth({ auto })}
					aria-label="Get the bearer token automatically"
				/>
			</div>
			{auth.auto && (
				<>
					<Field id="auth-url" label="Token URL">
						<Input
							id="auth-url"
							type="url"
							value={auth.tokenUrl}
							onChange={e => setAuth({ tokenUrl: e.target.value })}
							spellCheck={false}
							className="font-mono text-xs"
						/>
					</Field>
					<Field id="auth-token" label="Current token">
						<SecretInput
							id="auth-token"
							value={auth.accessToken}
							onChange={accessToken => setAuth({ accessToken, expiresAt: jwtExpiry(accessToken) })}
						/>
					</Field>
					<div className="flex items-center gap-3">
						<Button
							variant="outline"
							size="sm"
							disabled={status === "loading" || !auth.tokenUrl.trim()}
							onClick={() => void ensureToken({ force: true })}
						>
							Get new token
						</Button>
						<span
							role="status"
							className={cn(
								"text-xs",
								status === "error" ? "text-destructive" : "text-muted-foreground"
							)}
						>
							{status === "loading"
								? "Getting token…"
								: status === "error"
									? error
									: describeExpiry(auth, now)}
						</span>
					</div>
				</>
			)}
		</div>
	)
}
