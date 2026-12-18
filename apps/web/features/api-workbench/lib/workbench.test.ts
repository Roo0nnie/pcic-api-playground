// @vitest-environment node
import { readFileSync } from "node:fs"
import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { fileURLToPath } from "node:url"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { endpoints } from "@/features/api-workbench/config/endpoints"
import {
	createEnvironment,
	exportEnvironments,
	importEnvironments,
} from "@/features/api-workbench/lib/environments"
import { parseGuide } from "@/features/api-workbench/lib/guide"
import { parseJsonObject } from "@/features/api-workbench/lib/json"
import { forward, parseProxyRequest } from "@/features/api-workbench/lib/proxy"
import {
	buildBody,
	buildRequest,
	defaultDraft,
	exampleDraft,
	toCurl,
	validateBody,
} from "@/features/api-workbench/lib/request"
import { findRows, toCsv } from "@/features/api-workbench/lib/table"
import { defaultAuth, isFresh, parseTokenResponse } from "@/features/api-workbench/lib/token"

const guidePath = fileURLToPath(
	new URL("../../../../../docs/PCIC_Mobile_App_API_User_Guide.md", import.meta.url)
)
const send = endpoints.find(e => e.id === "send_application_to_onprem_rccr")!

describe("catalog", () => {
	it("has all 48 endpoints, and every /api endpoint is a POST requiring Region", () => {
		expect(endpoints).toHaveLength(48)
		expect(new Set(endpoints.map(e => e.id)).size).toBe(48)
		for (const e of endpoints.filter(e => e.path.startsWith("/api/"))) {
			expect(e.method).toBe("POST")
			expect(e.fields.find(f => f.name === "Region")?.required).toBe(true)
			expect(e.auth).toBeUndefined()
		}
	})

	it("lists the on-prem authentication endpoints without Region", () => {
		const generate = endpoints.find(e => e.id === "generate_token")
		expect(generate).toMatchObject({ method: "GET", path: "/generate_token", auth: "none", fields: [] })
		const refresh = endpoints.find(e => e.id === "refresh_token")
		expect(refresh).toMatchObject({ method: "POST", path: "/refresh_token", auth: "api-key" })
		expect(refresh?.fields.map(f => [f.name, f.required])).toEqual([["refresh_token", true]])
	})

	it("matches the guide", () => {
		const guide = readFileSync(guidePath, "utf8")
		expect(parseGuide(guide)).toEqual(endpoints)
	})
})

describe("request building", () => {
	it("strips comments and trailing commas but keeps URLs", () => {
		const parsed = parseJsonObject('{ "a": "http://x/y", // Required\n "b": ",}", /* c */ }')
		expect(parsed).toEqual({ ok: true, value: { a: "http://x/y", b: ",}" } })
	})

	it("validates required fields and applies the default region", () => {
		const body = buildBody(send, defaultDraft(send), 7)
		expect(body.Region).toBe(7)
		expect(validateBody(send, body).map(i => i.field)).toContain("LineCode")
		expect(validateBody(send, buildBody(send, exampleDraft(send), 7))).toEqual([])
	})

	it("sends generate_token as GET without credentials or body, and refresh_token with only the API key", () => {
		const env = createEnvironment({
			baseUrl: "http://127.0.0.1:1",
			apiKey: "KEY123",
			token: "TOK456",
		})
		const generate = endpoints.find(e => e.id === "generate_token")!
		const g = buildRequest(generate, env, {})
		expect(g).toMatchObject({ url: "http://127.0.0.1:1/generate_token", method: "GET" })
		expect(g.body).toBeUndefined()
		expect(Object.keys(g.headers).map(k => k.toLowerCase())).not.toContain("authorization")
		expect(Object.keys(g.headers).map(k => k.toLowerCase())).not.toContain("x-api-key")

		const refresh = endpoints.find(e => e.id === "refresh_token")!
		const r = buildRequest(refresh, env, { refresh_token: "R1" })
		expect(r).toMatchObject({ url: "http://127.0.0.1:1/refresh_token", method: "POST" })
		expect(r.headers["x-api-key"]).toBe("KEY123")
		expect(r.headers.Authorization).toBeUndefined()
		expect(JSON.parse(r.body!)).toEqual({ refresh_token: "R1" })
		expect(validateBody(refresh, {})).toEqual([{ field: "refresh_token", message: "is required" }])

		// Existing POST endpoints still send both credentials and a JSON content type.
		const s = buildRequest(send, env, { Region: 3 })
		expect(s.headers.Authorization).toBe("Bearer TOK456")
		expect(s.headers["x-api-key"]).toBe("KEY123")
		expect(s.headers["Content-Type"]).toBe("application/json")
	})

	it("masks secrets in cURL", () => {
		const env = createEnvironment({
			baseUrl: "http://127.0.0.1:1/",
			apiKey: "KEY123",
			token: "Bearer TOK456",
		})
		const request = buildRequest(send, env, { Region: 3, Name: "O'Neil" })
		expect(request.url).toBe("http://127.0.0.1:1/api/send_application_to_onprem_rccr")
		const masked = toCurl(request, true)
		expect(masked).not.toMatch(/KEY123|TOK456/)
		expect(masked).toContain("O'\\''Neil")
		expect(toCurl(request, false)).toContain("Authorization: Bearer TOK456")
	})

	it("can export environments without secrets", () => {
		const env = createEnvironment({
			apiKey: "K",
			token: "T",
			headers: [{ name: "x-a", value: "S" }],
		})
		const [imported] = importEnvironments(exportEnvironments([env], false))
		expect(imported).toMatchObject({ apiKey: "", token: "", headers: [{ name: "x-a", value: "" }] })
	})

	it("builds table rows and safe CSV", () => {
		const rows = findRows({
			data: [
				{ a: "=1+1", b: null },
				{ a: 'x,"y"', c: -2 },
			],
		})!
		expect(toCsv(rows)).toBe('a,b,c\r\n\'=1+1,,\r\n"x,""y""",,-2')
		expect(findRows([1, 2])).toBeNull()
	})
})

describe("proxy", () => {
	let server: Server
	let base: string

	beforeAll(async () => {
		server = createServer((req, res) => {
			if (req.url === "/slow") return
			if (req.url === "/redirect") return void res.writeHead(302, { location: "/x" }).end()
			let body = ""
			req.on("data", chunk => (body += chunk))
			req.on("end", () =>
				res.writeHead(401).end(JSON.stringify({ key: req.headers["x-api-key"], body }))
			)
		})
		await new Promise<void>(done => server.listen(0, "127.0.0.1", done))
		base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
	})
	afterAll(() => {
		server.closeAllConnections()
		server.close()
	})

	const call = (path: string, timeoutMs = 2000) =>
		forward({
			url: `${base}${path}`,
			method: "POST",
			headers: { "x-api-key": "k" },
			body: "{}",
			timeoutMs,
		})

	it("returns upstream errors with headers and body", async () => {
		const result = await call("/api")
		expect(result.status).toBe(401)
		expect(JSON.parse(result.body)).toEqual({ key: "k", body: "{}" })
		expect(result.sizeBytes).toBeGreaterThan(0)
	})

	it("does not follow redirects", async () => {
		expect((await call("/redirect")).status).toBe(302)
	})

	it("reports timeouts and network errors", async () => {
		expect((await call("/slow", 150)).error).toBe("Timed out after 150 ms")
		const refused = await forward({
			url: "http://127.0.0.1:1/",
			method: "GET",
			headers: {},
			timeoutMs: 2000,
		})
		expect(refused.status).toBeNull()
		expect(refused.error).toBeTruthy()
	})

	it("validates targets and hosts", () => {
		const request = { url: "file:///etc/passwd", method: "POST", headers: {}, timeoutMs: 1 }
		expect(parseProxyRequest(request, undefined)).toMatch(/http/)
		expect(parseProxyRequest({ ...request, url: "http://a.test/x" }, "http://b.test")).toMatch(
			/ALLOWED/
		)
		const ok = parseProxyRequest(
			{ ...request, url: "http://b.test/x" },
			"http://b.test, http://c.test"
		)
		expect(typeof ok).toBe("object")
	})
})

describe("automatic token", () => {
	const jwt = (exp: number) =>
		`h.${Buffer.from(JSON.stringify({ user_ID: "1", exp })).toString("base64url")}.s`

	it("reads expiry from the JWT and falls back to one hour", () => {
		const now = 1_000_000
		expect(parseTokenResponse(JSON.stringify({ access_token: jwt(2000) }), now)).toEqual({
			accessToken: jwt(2000),
			expiresAt: 2_000_000,
		})
		expect(parseTokenResponse(JSON.stringify({ access_token: "opaque" }), now)).toEqual({
			accessToken: "opaque",
			expiresAt: now + 3_600_000,
		})
		expect(parseTokenResponse("<html>", now)).toHaveProperty("error")
		expect(parseTokenResponse("{}", now)).toHaveProperty("error")
	})

	it("renews 30 seconds before expiry", () => {
		const auth = { ...defaultAuth, accessToken: "t", expiresAt: 100_000 }
		expect(isFresh(auth, 60_000)).toBe(true)
		expect(isFresh(auth, 70_001)).toBe(false)
		expect(isFresh({ ...auth, accessToken: "" }, 0)).toBe(false)
	})
})
