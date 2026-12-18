import { z } from "zod"

const dateField = z
	.union([z.date(), z.string()])
	.transform(val => (typeof val === "string" ? new Date(val) : val))

/** Ids are minted by the client, so a save is an idempotent upsert. */
export const WorkbenchIdSchema = z.object({
	id: z.string().min(1).max(100),
})

const HttpMethodSchema = z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"])

export const WorkbenchFieldSchema = z.object({
	name: z.string().min(1).max(100),
	type: z.enum(["string", "number", "boolean", "date", "json"]),
	required: z.boolean(),
	nullable: z.boolean(),
	example: z.unknown(),
})

// ============================================================================
// ENVIRONMENTS
// ============================================================================
const HeaderSchema = z.object({
	name: z.string().max(200),
	value: z.string().max(4000),
})

const environmentFields = {
	name: z.string().trim().min(1, "Name is required").max(100),
	baseUrl: z.string().trim().min(1, "Base URL is required").max(500),
	apiKey: z.string().max(4000),
	token: z.string().max(8000),
	headers: z.array(HeaderSchema).max(50),
	timeoutMs: z.number().int().positive().max(600_000),
}

export const WorkbenchEnvironmentSchema = z.object({
	id: z.string(),
	...environmentFields,
	updatedAt: dateField,
})

export const UpsertWorkbenchEnvironmentSchema = WorkbenchIdSchema.extend(environmentFields)

// ============================================================================
// CUSTOM ENDPOINTS
// ============================================================================
const endpointFields = {
	method: HttpMethodSchema,
	path: z.string().trim().min(1, "Path is required").max(500),
	category: z.string().trim().min(1, "Category is required").max(100),
	summary: z.string().max(500),
	fields: z.array(WorkbenchFieldSchema).max(200),
}

export const WorkbenchEndpointSchema = z.object({
	id: z.string(),
	...endpointFields,
	updatedAt: dateField,
})

export const UpsertWorkbenchEndpointSchema = WorkbenchIdSchema.extend(endpointFields)

// ============================================================================
// PRESETS
// ============================================================================
const presetFields = {
	endpointId: z.string().min(1).max(100),
	name: z.string().trim().min(1, "Name is required").max(100),
	body: z.record(z.string(), z.unknown()),
	regionOverridden: z.boolean(),
}

export const WorkbenchPresetSchema = z.object({
	id: z.string(),
	...presetFields,
})

export const UpsertWorkbenchPresetSchema = WorkbenchIdSchema.extend(presetFields)

// ============================================================================
// STATE
// ============================================================================
/** Everything shared across browsers, in one read. */
export const WorkbenchStateSchema = z.object({
	environments: z.array(WorkbenchEnvironmentSchema),
	endpoints: z.array(WorkbenchEndpointSchema),
	presets: z.array(WorkbenchPresetSchema),
})

export const WorkbenchDeleteResponseSchema = z.object({
	success: z.boolean(),
})

export type WorkbenchEnvironment = z.infer<typeof WorkbenchEnvironmentSchema>
export type WorkbenchEndpoint = z.infer<typeof WorkbenchEndpointSchema>
export type WorkbenchPreset = z.infer<typeof WorkbenchPresetSchema>
export type WorkbenchState = z.infer<typeof WorkbenchStateSchema>
export type UpsertWorkbenchEnvironment = z.infer<typeof UpsertWorkbenchEnvironmentSchema>
export type UpsertWorkbenchEndpoint = z.infer<typeof UpsertWorkbenchEndpointSchema>
export type UpsertWorkbenchPreset = z.infer<typeof UpsertWorkbenchPresetSchema>
