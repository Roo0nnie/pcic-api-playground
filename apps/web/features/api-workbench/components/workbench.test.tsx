import { cleanup, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { Workbench } from "@/features/api-workbench/components/workbench"
import { defaultAuth } from "@/features/api-workbench/lib/token"
import { useSession } from "@/features/api-workbench/store/session"
import { useWorkbench } from "@/features/api-workbench/store/workbench"

vi.mock("@/features/auth/api/session.hooks", () => ({
	useSignOutMutation: () => ({ mutate: vi.fn(), isPending: false }),
}))

// Shared state lives on the backend; these tests are about the workbench itself.
vi.mock("@/features/api-workbench/store/remote", () => ({
	loadShared: async () => ({ environments: [], endpoints: [], presets: [] }),
	saveEnvironmentRemote: async () => undefined,
	deleteEnvironmentRemote: async () => undefined,
	saveEndpointRemote: async () => undefined,
	deleteEndpointRemote: async () => undefined,
	savePresetRemote: async () => undefined,
	deletePresetRemote: async () => undefined,
}))

const upstream = {
	status: 200,
	statusText: "OK",
	latencyMs: 12,
	sizeBytes: 40,
	headers: { "content-type": "application/json" },
	body: JSON.stringify([{ FarmersID: 1, Name: "Ana" }]),
}

describe("Workbench", () => {
	const fetchMock = vi.fn()

	beforeEach(() => {
		localStorage.clear()
		useWorkbench.setState({
			environments: [],
			activeEnvId: "",
			region: null,
			auth: { ...defaultAuth, auto: false },
			presets: [],
			history: [],
		})
		useSession.setState({ ready: false, drafts: {}, responses: {}, pending: {}, blocked: {} })
		fetchMock.mockReset()
		fetchMock.mockResolvedValue(Response.json(upstream))
		vi.stubGlobal("fetch", fetchMock)
	})

	afterEach(() => {
		cleanup()
		vi.unstubAllGlobals()
	})

	it("seeds an environment, validates, sends through the proxy and shows the response", async () => {
		const user = userEvent.setup()
		render(
			<Workbench
				defaults={{
					name: "Local",
					baseUrl: "http://127.0.0.1:8082",
					apiKey: "K",
					token: "T",
				}}
			/>
		)

		expect(await screen.findByRole("heading", { name: /API Workbench/ })).toBeInTheDocument()

		// Pick an endpoint from the sidebar and open it.
		await user.click(screen.getByRole("button", { name: /get_pabs_farmers_detail/ }))
		expect(
			screen.getByRole("heading", { name: "/api/get_pabs_farmers_detail" })
		).toBeInTheDocument()
		expect(screen.getByText("Not set. Enter a Region in the header.")).toBeInTheDocument()

		// The global Region applies to every endpoint.
		await user.type(screen.getByLabelText("Region for all requests"), "5")
		expect(screen.getByText("From the global Region")).toBeInTheDocument()

		// FarmersID is optional here; Region comes from the header, so the request is valid.
		await user.click(screen.getByRole("button", { name: /^Send/ }))
		await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))

		const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
		expect(url).toBe("/api-workbench/proxy")
		const sent = JSON.parse(init.body as string) as {
			url: string
			headers: Record<string, string>
			body: string
		}
		expect(sent.url).toBe("http://127.0.0.1:8082/api/get_pabs_farmers_detail")
		expect(sent.headers).toMatchObject({ "Authorization": "Bearer T", "x-api-key": "K" })
		expect(JSON.parse(sent.body)).toMatchObject({ Region: 5 })

		expect(await screen.findByText("200 OK")).toBeInTheDocument()
		expect(useWorkbench.getState().history).toHaveLength(1)

		// Table view appears for an array of objects.
		await user.click(screen.getByRole("tab", { name: "Table" }))
		expect(within(screen.getByRole("table")).getByText("Ana")).toBeInTheDocument()
	})

	it("blocks a request with missing required fields until sent anyway", async () => {
		const user = userEvent.setup()
		render(<Workbench defaults={{ baseUrl: "http://127.0.0.1:8082" }} />)
		await screen.findByRole("heading", { name: /API Workbench/ })

		await user.click(screen.getByRole("button", { name: /send_farmer_details_to_onprem/ }))
		await user.click(screen.getByRole("button", { name: /^Send/ }))

		expect(await screen.findByRole("alert")).toHaveTextContent("SurName")
		expect(fetchMock).not.toHaveBeenCalled()

		await user.click(screen.getByRole("button", { name: "Send anyway" }))
		await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
	})

	it("keeps the raw JSON editor in sync and strips pasted comments", async () => {
		const user = userEvent.setup()
		render(<Workbench defaults={{ baseUrl: "http://127.0.0.1:8082" }} />)
		await screen.findByRole("heading", { name: /API Workbench/ })

		await user.click(screen.getByRole("button", { name: /get_pabs_farmers_detail/ }))
		await user.click(screen.getByRole("tab", { name: "Raw JSON" }))
		const editor = screen.getByLabelText("Request body JSON")
		await user.clear(editor)
		await user.click(editor)
		await user.paste('{\n  "Region": 3, // Required\n  "FarmersID": 12345\n}')

		expect(editor).toHaveValue(JSON.stringify({ Region: 3, FarmersID: 12345 }, null, 2))

		await user.click(screen.getByRole("tab", { name: "Form" }))
		expect(screen.getByLabelText("FarmersID")).toHaveValue(12345)
	})

	it("refuses to send without a Region, and a per-request Region overrides the global one", async () => {
		const user = userEvent.setup()
		render(<Workbench defaults={{ baseUrl: "http://127.0.0.1:8082" }} />)
		await screen.findByRole("heading", { name: /API Workbench/ })

		await user.click(screen.getByRole("button", { name: /get_pabs_farmers_detail/ }))
		await user.click(screen.getByRole("button", { name: /^Send/ }))
		expect(await screen.findByRole("alert")).toHaveTextContent("Region")
		expect(fetchMock).not.toHaveBeenCalled()

		await user.type(screen.getByLabelText("Region for all requests"), "5")
		const field = document.getElementById("field-Region") as HTMLElement
		await user.clear(field)
		await user.type(field, "9")
		await user.click(screen.getByRole("button", { name: /^Send/ }))
		await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))

		const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
		const sent = JSON.parse(init.body as string) as { body: string }
		expect(JSON.parse(sent.body)).toMatchObject({ Region: 9 })
		expect(useWorkbench.getState().region).toBe(5)
	})

	it("fetches the bearer token itself and renews it once after a 401", async () => {
		const user = userEvent.setup()
		useWorkbench.setState({ region: 3, auth: { ...defaultAuth, auto: true } })
		const tokenBody = (token: string) =>
			Response.json({
				...upstream,
				body: JSON.stringify({
					access_token: `h.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }))}.${token}`,
				}),
			})
		fetchMock
			.mockResolvedValueOnce(tokenBody("one"))
			.mockResolvedValueOnce(
				Response.json({ ...upstream, status: 401, statusText: "Unauthorized" })
			)
			.mockResolvedValueOnce(tokenBody("two"))
			.mockResolvedValueOnce(Response.json(upstream))

		render(<Workbench defaults={{ baseUrl: "http://127.0.0.1:8082" }} />)
		await screen.findByRole("heading", { name: /API Workbench/ })
		await user.click(screen.getByRole("button", { name: /get_pabs_farmers_detail/ }))
		await user.click(screen.getByRole("button", { name: /^Send/ }))

		await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(4))
		const calls = fetchMock.mock.calls.map(([, init]) =>
			JSON.parse((init as RequestInit).body as string)
		) as { url: string; method: string; headers: Record<string, string> }[]

		expect(calls[0]).toMatchObject({
			url: "https://pcic-api.duckdns.org/generate_token",
			method: "GET",
		})
		expect(calls[1]?.headers.Authorization).toMatch(/\.one$/)
		expect(calls[2]?.url).toBe("https://pcic-api.duckdns.org/generate_token")
		expect(calls[3]?.headers.Authorization).toMatch(/\.two$/)
		expect(await screen.findByText("200 OK")).toBeInTheDocument()
	})

	it("blocks the request when the token cannot be fetched", async () => {
		const user = userEvent.setup()
		useWorkbench.setState({ region: 3, auth: { ...defaultAuth, auto: true } })
		fetchMock.mockResolvedValue(
			Response.json({ ...upstream, status: 503, statusText: "Unavailable" })
		)

		render(<Workbench defaults={{ baseUrl: "http://127.0.0.1:8082" }} />)
		await screen.findByRole("heading", { name: /API Workbench/ })
		await user.click(screen.getByRole("button", { name: /get_pabs_farmers_detail/ }))
		await user.click(screen.getByRole("button", { name: /^Send/ }))

		expect(await screen.findByRole("alert")).toHaveTextContent("Could not get a token")
		expect(fetchMock).toHaveBeenCalledTimes(1)
	})
})
