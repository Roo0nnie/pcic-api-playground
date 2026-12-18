import { oc } from "@orpc/contract"

import {
	UpsertWorkbenchEndpointSchema,
	UpsertWorkbenchEnvironmentSchema,
	UpsertWorkbenchPresetSchema,
	WorkbenchDeleteResponseSchema,
	WorkbenchEndpointSchema,
	WorkbenchEnvironmentSchema,
	WorkbenchIdSchema,
	WorkbenchPresetSchema,
	WorkbenchStateSchema,
} from "./workbench.schema.js"

/**
 * API Workbench shared state. Administrators only (enforced by the backend
 * RbacGuard). Saves are upserts keyed by a client-minted id.
 */
export const workbenchContract = {
		state: oc
			.route({
				method: "GET",
				path: "/workbench/state",
				summary: "Get shared workbench state",
				description: "Get shared workbench state. Administrators only.",
				tags: ["Workbench"],
			})
			.output(WorkbenchStateSchema),
		saveEnvironment: oc
			.route({
				method: "PUT",
				path: "/workbench/environments/{id}",
				summary: "Save environment",
				description: "Save environment. Administrators only.",
				tags: ["Workbench"],
			})
			.input(UpsertWorkbenchEnvironmentSchema)
			.output(WorkbenchEnvironmentSchema),
		deleteEnvironment: oc
			.route({
				method: "DELETE",
				path: "/workbench/environments/{id}",
				summary: "Delete environment",
				description: "Delete environment. Administrators only.",
				tags: ["Workbench"],
			})
			.input(WorkbenchIdSchema)
			.output(WorkbenchDeleteResponseSchema),
		saveEndpoint: oc
			.route({
				method: "PUT",
				path: "/workbench/endpoints/{id}",
				summary: "Save custom endpoint",
				description: "Save custom endpoint. Administrators only.",
				tags: ["Workbench"],
			})
			.input(UpsertWorkbenchEndpointSchema)
			.output(WorkbenchEndpointSchema),
		deleteEndpoint: oc
			.route({
				method: "DELETE",
				path: "/workbench/endpoints/{id}",
				summary: "Delete custom endpoint",
				description: "Delete custom endpoint. Administrators only.",
				tags: ["Workbench"],
			})
			.input(WorkbenchIdSchema)
			.output(WorkbenchDeleteResponseSchema),
		savePreset: oc
			.route({
				method: "PUT",
				path: "/workbench/presets/{id}",
				summary: "Save preset",
				description: "Save preset. Administrators only.",
				tags: ["Workbench"],
			})
			.input(UpsertWorkbenchPresetSchema)
			.output(WorkbenchPresetSchema),
		deletePreset: oc
			.route({
				method: "DELETE",
				path: "/workbench/presets/{id}",
				summary: "Delete preset",
				description: "Delete preset. Administrators only.",
				tags: ["Workbench"],
			})
			.input(WorkbenchIdSchema)
			.output(WorkbenchDeleteResponseSchema),
}
