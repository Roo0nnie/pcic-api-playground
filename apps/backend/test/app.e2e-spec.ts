import { type INestApplication } from "@nestjs/common"
import { afterEach, beforeEach, describe, expect, it } from "@jest/globals"
import request from "supertest"
import { type App } from "supertest/types"

import { createApplication } from "../src/bootstrap"
import { resolveE2eAdminEmail, resolveE2eAdminPassword } from "./e2e-admin-password"

describe("Workbench API (e2e)", () => {
	let app: INestApplication<App>

	beforeEach(async () => {
		// The real production configuration — auth middleware, CORS, helmet, body
		// parsers, versioning — rather than a hand-rolled approximation of it.
		app = (await createApplication()) as INestApplication<App>
		await app.init()
	})

	afterEach(async () => {
		await app.close()
	})

	it("/api/v1/workbench/state rejects anonymous callers", async () => {
		await request(app.getHttpServer()).get("/api/v1/workbench/state").expect(401)
	})

	it("/api/v1/workbench full CRUD for an administrator", async () => {
		const server = app.getHttpServer()

		// Sign in as the seeded admin so the suite exercises the real guards.
		// Password is SEED_ADMIN_PASSWORD from packages/db/.env (loaded in
		// setup-env.ts); E2E_ADMIN_PASSWORD is an explicit override.
		const signIn = await request(server).post("/api/v1/auth/sign-in/email").send({
			email: resolveE2eAdminEmail(),
			password: resolveE2eAdminPassword(),
		})
		expect(signIn.status).toBe(200)
		const cookie = ((signIn.headers["set-cookie"] ?? []) as string[]).join("; ")

		const id = `e2e-${Date.now()}`

		const saved = await request(server)
			.put(`/api/v1/workbench/environments/${id}`)
			.set("Cookie", cookie)
			.send({
				name: "E2E",
				baseUrl: "http://127.0.0.1:8082",
				apiKey: "key-123",
				token: "",
				headers: [],
				timeoutMs: 30000,
			})
			.expect(200)
		expect(saved.body).toEqual(expect.objectContaining({ id, name: "E2E", apiKey: "key-123" }))

		const state = await request(server)
			.get("/api/v1/workbench/state")
			.set("Cookie", cookie)
			.expect(200)
		expect(state.body.environments).toEqual(
			expect.arrayContaining([expect.objectContaining({ id, apiKey: "key-123" })])
		)

		await request(server)
			.delete(`/api/v1/workbench/environments/${id}`)
			.set("Cookie", cookie)
			.expect(200)
	})
})
