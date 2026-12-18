import { Controller } from "@nestjs/common"
import { Implement } from "@orpc/nest"
import { implement } from "@orpc/server"
import { Session, type UserSession } from "@thallesp/nestjs-better-auth"

import { v1 } from "@/config/api-versions.config"
import { RequirePermissions } from "@/shared/decorators/require-permissions.decorator"

import { WorkbenchService } from "./workbench.service"

const actorId = (session?: UserSession) => session?.user?.id ?? null

/**
 * The workbench stores API credentials and calls arbitrary targets, so every
 * route is administrators-only. `users:manage` is the permission only the
 * Admin role holds by default (Admin also short-circuits the guard).
 */
@Controller()
export class WorkbenchController {
	constructor(private readonly workbenchService: WorkbenchService) {}

	@RequirePermissions("users:manage")
	@Implement(v1.workbench.state)
	async getState() {
		return implement(v1.workbench.state).handler(() => this.workbenchService.getState())
	}

	@RequirePermissions("users:manage")
	@Implement(v1.workbench.saveEnvironment)
	async saveEnvironment(@Session() session?: UserSession) {
		return implement(v1.workbench.saveEnvironment).handler(({ input }) =>
			this.workbenchService.saveEnvironment(input, actorId(session))
		)
	}

	@RequirePermissions("users:manage")
	@Implement(v1.workbench.deleteEnvironment)
	async deleteEnvironment() {
		return implement(v1.workbench.deleteEnvironment).handler(({ input }) =>
			this.workbenchService.deleteEnvironment(input.id)
		)
	}

	@RequirePermissions("users:manage")
	@Implement(v1.workbench.saveEndpoint)
	async saveEndpoint(@Session() session?: UserSession) {
		return implement(v1.workbench.saveEndpoint).handler(({ input }) =>
			this.workbenchService.saveEndpoint(input, actorId(session))
		)
	}

	@RequirePermissions("users:manage")
	@Implement(v1.workbench.deleteEndpoint)
	async deleteEndpoint() {
		return implement(v1.workbench.deleteEndpoint).handler(({ input }) =>
			this.workbenchService.deleteEndpoint(input.id)
		)
	}

	@RequirePermissions("users:manage")
	@Implement(v1.workbench.savePreset)
	async savePreset(@Session() session?: UserSession) {
		return implement(v1.workbench.savePreset).handler(({ input }) =>
			this.workbenchService.savePreset(input, actorId(session))
		)
	}

	@RequirePermissions("users:manage")
	@Implement(v1.workbench.deletePreset)
	async deletePreset() {
		return implement(v1.workbench.deletePreset).handler(({ input }) =>
			this.workbenchService.deletePreset(input.id)
		)
	}
}
