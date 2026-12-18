import { describe, expect, it } from "vitest"

import { canAccess, permissionAvailability, type AccessProfile } from "./access"
import { getAccessibleNavItems, getDashboardRouteTitle, navItems } from "./nav-items"

const noAccess: AccessProfile = {
	roles: [],
	permissions: [],
}

describe("canAccess", () => {
	it("allows base items without requirements", () => {
		expect(canAccess(noAccess, {})).toBe(true)
	})

	it("allows the Admin role to satisfy permission requirements", () => {
		expect(
			canAccess({ roles: ["Admin"], permissions: [] }, { requiredPermission: "users:manage" })
		).toBe(true)
	})

	it("allows exact permission matches", () => {
		expect(
			canAccess({ roles: [], permissions: ["posts:read"] }, { requiredPermission: "posts:read" })
		).toBe(true)
	})

	it("allows resource wildcard permission matches", () => {
		expect(
			canAccess({ roles: [], permissions: ["posts:*"] }, { requiredPermission: "posts:delete" })
		).toBe(true)
	})

	it("allows any listed permission to match", () => {
		expect(
			canAccess(
				{ roles: [], permissions: ["users:manage"] },
				{ requiredPermission: ["users:read", "users:manage"] }
			)
		).toBe(true)
	})

	it("allows role requirements to match", () => {
		expect(canAccess({ roles: ["Manager"], permissions: [] }, { requiredRole: "Manager" })).toBe(
			true
		)
	})

	it("denies restricted items when no requirement matches", () => {
		expect(canAccess(noAccess, { requiredPermission: "users:read" })).toBe(false)
		expect(canAccess({ roles: ["User"], permissions: [] }, { requiredRole: "Manager" })).toBe(false)
	})
})

describe("permissionAvailability", () => {
	it("treats a failed lookup as unavailable, not as a missing permission", () => {
		expect(
			permissionAvailability(
				{ status: "error", roles: [], permissions: [] },
				{ requiredPermission: "posts:create" }
			)
		).toBe("unavailable")
	})

	it("denies a loaded profile that does not hold the permission", () => {
		expect(
			permissionAvailability(
				{ status: "loaded", roles: [], permissions: [] },
				{ requiredPermission: "posts:create" }
			)
		).toBe("denied")
	})

	it("allows a loaded profile that holds the permission", () => {
		expect(
			permissionAvailability(
				{ status: "loaded", roles: [], permissions: ["posts:create"] },
				{ requiredPermission: "posts:create" }
			)
		).toBe("allowed")
	})
})

describe("navItems", () => {
	it("defines the dashboard and the admin-only API workbench", () => {
		expect(navItems).toEqual([
			expect.objectContaining({ label: "Dashboard", href: "/dashboard" }),
			expect.objectContaining({
				label: "API Workbench",
				href: "/api-workbench",
				requiredRole: "Admin",
			}),
		])
	})

	it("shows the workbench to administrators only", () => {
		expect(getAccessibleNavItems(noAccess).map(item => item.label)).toEqual(["Dashboard"])
		expect(
			getAccessibleNavItems({ roles: ["Admin"], permissions: [] }).map(item => item.label)
		).toEqual(["Dashboard", "API Workbench"])
		// The workbench makes the server call arbitrary URLs: administrators only.
		expect(
			getAccessibleNavItems({
				roles: [],
				permissions: ["users:read", "users:manage", "posts:*"],
			}).map(item => item.label)
		).not.toContain("API Workbench")
	})

	it("resolves mobile header titles from dashboard routes", () => {
		expect(getDashboardRouteTitle("/dashboard")).toBe("Dashboard")
		expect(getDashboardRouteTitle("/api-workbench")).toBe("API Workbench")
		expect(getDashboardRouteTitle("/account")).toBe("Account")
	})
})
