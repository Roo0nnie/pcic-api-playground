"use client"

import { useState } from "react"
import { FilePasteIcon, ViewIcon, ViewOffIcon } from "@hugeicons/core-free-icons"
import { toast } from "sonner"

import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import { Icon } from "@/features/api-workbench/components/icon"

export function SecretInput({
	id,
	value,
	onChange,
	paste,
}: {
	id: string
	value: string
	onChange: (value: string) => void
	paste?: boolean
}) {
	const [visible, setVisible] = useState(false)

	const pasteFromClipboard = async () => {
		try {
			const text = (await navigator.clipboard.readText()).trim().replace(/^Bearer\s+/i, "")
			if (text) onChange(text)
			else toast.error("Clipboard is empty")
		} catch {
			toast.error("Clipboard access was blocked. Paste into the field instead.")
		}
	}

	return (
		<div className="flex gap-1.5">
			<Input
				id={id}
				type={visible ? "text" : "password"}
				value={value}
				onChange={e => onChange(e.target.value)}
				autoComplete="off"
				spellCheck={false}
				className="font-mono text-xs"
			/>
			<Button
				type="button"
				variant="outline"
				size="icon"
				onClick={() => setVisible(!visible)}
				aria-label={visible ? "Hide value" : "Show value"}
			>
				{visible ? <Icon icon={ViewOffIcon} /> : <Icon icon={ViewIcon} />}
			</Button>
			{paste && (
				<Button
					type="button"
					variant="outline"
					size="icon"
					onClick={pasteFromClipboard}
					aria-label="Paste token from clipboard"
					title="Paste from clipboard"
				>
					<Icon icon={FilePasteIcon} />
				</Button>
			)}
		</div>
	)
}
