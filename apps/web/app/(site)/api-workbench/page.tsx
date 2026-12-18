import type { Metadata } from "next"

import { Workbench } from "@/features/api-workbench/components/workbench"
import type { Environment } from "@/features/api-workbench/lib/types"
import { env } from "@/env"

export const metadata: Metadata = {
	title: "API Workbench",
}

const positiveInt = (value: string | undefined) => {
	const parsed = Number.parseInt(value ?? "", 10)
	return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}

export default function ApiWorkbenchPage() {
	// Read per request (the layout is dynamic), so credentials are never baked into the build.
	const defaults: Partial<Environment> = {
		name: env.PCIC_WORKBENCH_ENV_NAME || "Local",
		baseUrl: env.PCIC_WORKBENCH_BASE_URL || "http://127.0.0.1:8082",
		apiKey: env.PCIC_WORKBENCH_API_KEY ?? "",
		timeoutMs: positiveInt(env.PCIC_WORKBENCH_TIMEOUT_MS) ?? 30_000,
	}

	return <Workbench defaults={defaults} />
}
