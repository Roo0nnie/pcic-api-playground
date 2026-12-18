import { oc } from "@orpc/contract"

import { featurePreviewContract } from "./feature-preview/feature-preview.contract.js"

/**
 * V1 contract router (versioned paths: /v1/example)
 * Assembles all v1 feature contracts and applies the /example prefix
 */
export const v1Example = oc.prefix("/example").router(
	oc.router({
		featurePreview: featurePreviewContract,
	})
)
