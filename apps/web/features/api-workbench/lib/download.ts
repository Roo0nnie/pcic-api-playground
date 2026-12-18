import { toast } from "sonner"

export async function copyText(text: string, label = "Copied") {
	try {
		await navigator.clipboard.writeText(text)
		toast.success(label)
	} catch {
		toast.error("Clipboard is not available")
	}
}

export function downloadText(filename: string, text: string, type: string) {
	const url = URL.createObjectURL(new Blob([text], { type }))
	const link = document.createElement("a")
	link.href = url
	link.download = filename
	link.click()
	URL.revokeObjectURL(url)
}
