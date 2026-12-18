import { Injectable } from "@nestjs/common"
import { ORPCError } from "@orpc/server"
import { and, eq, ne } from "drizzle-orm"

import {
	workbenchEndpoints,
	workbenchEnvironments,
	workbenchPresets,
} from "@repo/db/schema"

import { db } from "@/common/database/database.client"
import { env } from "@/config/env.config"
import type { V1Inputs, V1Outputs } from "@/config/contract-types"

import { decryptSecret, encryptSecret } from "./workbench-crypto"

type State = V1Outputs["workbench"]["state"]
type EnvironmentRow = typeof workbenchEnvironments.$inferSelect
type EndpointRow = typeof workbenchEndpoints.$inferSelect

@Injectable()
export class WorkbenchService {
	private readonly secret = env.BETTER_AUTH_SECRET

	private toEnvironment(row: EnvironmentRow): State["environments"][number] {
		return {
			id: row.id,
			name: row.name,
			baseUrl: row.baseUrl,
			// A secret that no longer decrypts (app secret rotated) reads as empty, so the
			// admin re-enters it instead of the workbench sending ciphertext as a token.
			apiKey: decryptSecret(row.apiKey, this.secret) ?? "",
			token: decryptSecret(row.token, this.secret) ?? "",
			headers: row.headers,
			timeoutMs: row.timeoutMs,
			updatedAt: row.updatedAt,
		}
	}

	private toEndpoint(row: EndpointRow): State["endpoints"][number] {
		return {
			id: row.id,
			method: row.method,
			path: row.path,
			category: row.category,
			summary: row.summary,
			fields: row.fields as State["endpoints"][number]["fields"],
			updatedAt: row.updatedAt,
		}
	}

	async getState(): Promise<State> {
		const [environments, endpoints, presets] = await Promise.all([
			db.select().from(workbenchEnvironments).orderBy(workbenchEnvironments.createdAt),
			db.select().from(workbenchEndpoints).orderBy(workbenchEndpoints.createdAt),
			db.select().from(workbenchPresets).orderBy(workbenchPresets.createdAt),
		])
		return {
			environments: environments.map(row => this.toEnvironment(row)),
			endpoints: endpoints.map(row => this.toEndpoint(row)),
			presets: presets.map(row => ({
				id: row.id,
				endpointId: row.endpointId,
				name: row.name,
				body: row.body,
				regionOverridden: row.regionOverridden,
			})),
		}
	}

	async saveEnvironment(input: V1Inputs["workbench"]["saveEnvironment"], userId: string | null) {
		const values = {
			name: input.name,
			baseUrl: input.baseUrl,
			apiKey: encryptSecret(input.apiKey, this.secret),
			token: encryptSecret(input.token, this.secret),
			headers: input.headers,
			timeoutMs: input.timeoutMs,
			updatedBy: userId,
			updatedAt: new Date(),
		}
		const [row] = await db
			.insert(workbenchEnvironments)
			.values({ id: input.id, createdBy: userId, ...values })
			.onConflictDoUpdate({ target: workbenchEnvironments.id, set: values })
			.returning()
		if (!row) throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "Could not save environment" })
		return this.toEnvironment(row)
	}

	async deleteEnvironment(id: string) {
		await db.delete(workbenchEnvironments).where(eq(workbenchEnvironments.id, id))
		return { success: true }
	}

	async saveEndpoint(input: V1Inputs["workbench"]["saveEndpoint"], userId: string | null) {
		const values = {
			method: input.method,
			path: input.path,
			category: input.category,
			summary: input.summary,
			fields: input.fields,
			updatedBy: userId,
			updatedAt: new Date(),
		}
		const [row] = await db
			.insert(workbenchEndpoints)
			.values({ id: input.id, createdBy: userId, ...values })
			.onConflictDoUpdate({ target: workbenchEndpoints.id, set: values })
			.returning()
		if (!row) throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "Could not save endpoint" })
		return this.toEndpoint(row)
	}

	/** Presets point at an endpoint by id with no foreign key, so they go with it here. */
	async deleteEndpoint(id: string) {
		await db.transaction(async tx => {
			await tx.delete(workbenchPresets).where(eq(workbenchPresets.endpointId, id))
			await tx.delete(workbenchEndpoints).where(eq(workbenchEndpoints.id, id))
		})
		return { success: true }
	}

	async savePreset(input: V1Inputs["workbench"]["savePreset"], userId: string | null) {
		const values = {
			endpointId: input.endpointId,
			name: input.name,
			body: input.body,
			regionOverridden: input.regionOverridden,
			updatedAt: new Date(),
		}
		// Saving under an existing name for the same endpoint replaces that preset.
		const row = await db.transaction(async tx => {
			await tx
				.delete(workbenchPresets)
				.where(
					and(
						eq(workbenchPresets.endpointId, input.endpointId),
						eq(workbenchPresets.name, input.name),
						ne(workbenchPresets.id, input.id)
					)
				)
			const [saved] = await tx
				.insert(workbenchPresets)
				.values({ id: input.id, createdBy: userId, ...values })
				.onConflictDoUpdate({ target: workbenchPresets.id, set: values })
				.returning()
			return saved
		})
		if (!row) throw new ORPCError("INTERNAL_SERVER_ERROR", { message: "Could not save preset" })
		return {
			id: row.id,
			endpointId: row.endpointId,
			name: row.name,
			body: row.body,
			regionOverridden: row.regionOverridden,
		}
	}

	async deletePreset(id: string) {
		await db.delete(workbenchPresets).where(eq(workbenchPresets.id, id))
		return { success: true }
	}
}
