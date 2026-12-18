"use client"

import { useState } from "react"
import { Bookmark01Icon, Delete02Icon, FloppyDiskIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/core/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/core/components/ui/dialog"
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/core/components/ui/dropdown-menu"
import { Input } from "@/core/components/ui/input"
import { Label } from "@/core/components/ui/label"
import { Icon } from "@/features/api-workbench/components/icon"
import type { JsonObject, Preset } from "@/features/api-workbench/lib/types"
import { useWorkbench } from "@/features/api-workbench/store/workbench"

export function PresetsMenu({
	endpointId,
	body,
	regionOverridden,
	onLoad,
	disabled,
}: {
	endpointId: string
	body: JsonObject
	regionOverridden: boolean
	onLoad: (preset: Preset) => void
	disabled?: boolean
}) {
	const allPresets = useWorkbench(s => s.presets)
	const savePreset = useWorkbench(s => s.savePreset)
	const removePreset = useWorkbench(s => s.removePreset)
	const [naming, setNaming] = useState(false)
	const [name, setName] = useState("")
	const presets = allPresets.filter(p => p.endpointId === endpointId)

	const submit = (event: React.FormEvent) => {
		event.preventDefault()
		if (!name.trim()) {
			return
		}
		savePreset({ name: name.trim(), endpointId, body, regionOverridden })
		toast.success(`Saved preset "${name.trim()}"`)
		setNaming(false)
		setName("")
	}

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
					<Icon icon={Bookmark01Icon} /> Presets
					{presets.length > 0 && <span className="text-muted-foreground">{presets.length}</span>}
				</DropdownMenuTrigger>
				<DropdownMenuContent align="start" className="max-w-80 min-w-56">
					<DropdownMenuGroup>
						<DropdownMenuItem disabled={disabled} onClick={() => setNaming(true)}>
							<Icon icon={FloppyDiskIcon} /> Save current payload…
						</DropdownMenuItem>
					</DropdownMenuGroup>
					<DropdownMenuSeparator />
					<DropdownMenuGroup>
						<DropdownMenuLabel>
							{presets.length ? "Load a preset" : "No presets for this endpoint"}
						</DropdownMenuLabel>
						{presets.map(preset => (
							<div key={preset.id} className="flex items-center gap-1">
								<DropdownMenuItem className="min-w-0 flex-1" onClick={() => onLoad(preset)}>
									<span className="truncate">{preset.name}</span>
								</DropdownMenuItem>
								<DropdownMenuItem
									aria-label={`Delete preset ${preset.name}`}
									onClick={() => {
										if (window.confirm(`Delete preset "${preset.name}"?`)) {
											removePreset(preset.id)
										}
									}}
								>
									<Icon icon={Delete02Icon} />
								</DropdownMenuItem>
							</div>
						))}
					</DropdownMenuGroup>
				</DropdownMenuContent>
			</DropdownMenu>

			<Dialog open={naming} onOpenChange={setNaming}>
				<DialogContent className="sm:max-w-sm">
					<DialogHeader>
						<DialogTitle>Save preset</DialogTitle>
						<DialogDescription>
							An existing preset with the same name is replaced.
						</DialogDescription>
					</DialogHeader>
					<form onSubmit={submit} className="grid gap-3">
						<div className="grid gap-1.5">
							<Label htmlFor="preset-name">Name</Label>
							<Input
								id="preset-name"
								autoFocus
								value={name}
								onChange={e => setName(e.target.value)}
								placeholder="Region 3 sample farmer"
							/>
						</div>
						<DialogFooter>
							<Button type="submit" disabled={!name.trim()}>
								Save
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</>
	)
}
