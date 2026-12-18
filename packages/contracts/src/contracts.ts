/**
 * Central contract registry
 * Re-exports version routers
 */

// V1 contracts (routers)
export { v1Contract } from "./modules/v1/v1.contract.js"
export type { V1Contract } from "./modules/v1/v1.contract.js"

// API Workbench schemas + types
export { workbenchContract } from "./modules/v1/workbench/workbench.contract.js"
export {
	WorkbenchEnvironmentSchema,
	WorkbenchEndpointSchema,
	WorkbenchPresetSchema,
	WorkbenchStateSchema,
	WorkbenchFieldSchema,
	UpsertWorkbenchEnvironmentSchema,
	UpsertWorkbenchEndpointSchema,
	UpsertWorkbenchPresetSchema,
	WorkbenchIdSchema,
	WorkbenchDeleteResponseSchema,
} from "./modules/v1/workbench/workbench.schema.js"
export type {
	WorkbenchEnvironment,
	WorkbenchEndpoint,
	WorkbenchPreset,
	WorkbenchState,
	UpsertWorkbenchEnvironment,
	UpsertWorkbenchEndpoint,
	UpsertWorkbenchPreset,
} from "./modules/v1/workbench/workbench.schema.js"

// RBAC catalog (shared constants, enums, types)
export * from "./modules/v1/rbac/rbac.catalog.js"

// RBAC administration contract + schemas
export { rbacContract } from "./modules/v1/rbac/rbac.contract.js"
export {
	RoleSchema,
	CreateRoleSchema,
	UpdateRoleRequestSchema,
	SetRolePermissionsRequestSchema,
	RoleIdSchema,
	DeleteRoleResponseSchema,
	PermissionSchema,
	UserWithRolesSchema,
	AssignRoleRequestSchema,
	RemoveRoleRequestSchema,
	UserRoleMutationResponseSchema,
	AuditOutcomeSchema,
	AuditLogEntrySchema,
	ListAuditLogRequestSchema,
	ListAuditLogResponseSchema,
} from "./modules/v1/rbac/rbac.schema.js"
export type {
	Role,
	CreateRoleInput,
	UpdateRoleRequest,
	SetRolePermissionsRequest,
	PermissionCatalogEntry,
	UserWithRoles,
	AssignRoleRequest,
	RemoveRoleRequest,
	AuditOutcome,
	AuditLogEntry,
	ListAuditLogRequest,
	ListAuditLogResponse,
} from "./modules/v1/rbac/rbac.schema.js"

// Current-user access schemas
export { meContract } from "./modules/v1/me/me.contract.js"
export { MePermissionsSchema } from "./modules/v1/me/me.schema.js"
export type { MePermissions } from "./modules/v1/me/me.schema.js"

// Mobile app version policy
export { mobileContract } from "./modules/v1/mobile/mobile.contract.js"
export {
	MobileVersionPolicySchema,
	PlatformVersionPolicySchema,
} from "./modules/v1/mobile/mobile.schema.js"
export type {
	MobileVersionPolicy,
	PlatformVersionPolicy,
} from "./modules/v1/mobile/mobile.schema.js"

// Future versions:
// export { v2Contract, type V2Contract } from "./modules/v2/v2.contract.js"
// export const v2 = { ... }
// export type { Todo as V2Todo, ... } from "./modules/v2/..."
