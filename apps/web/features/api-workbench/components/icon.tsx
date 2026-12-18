import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"

export function Icon({ icon, className }: { icon: IconSvgElement; className?: string }) {
	return <HugeiconsIcon icon={icon} strokeWidth={2} className={className} />
}
