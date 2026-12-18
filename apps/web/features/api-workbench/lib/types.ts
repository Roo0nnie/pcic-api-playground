export type JsonValue =
	| string
	| number
	| boolean
	| null
	| JsonValue[]
	| { [key: string]: JsonValue }
export type JsonObject = { [key: string]: JsonValue }

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
export type FieldType = "string" | "number" | "boolean" | "date" | "json"

export interface Field {
	name: string
	type: FieldType
	required: boolean
	/** Optional fields can be sent as `null`. */
	nullable: boolean
	example: JsonValue
}

/** Credentials the on-prem API expects: none, the API key only, or API key + bearer token. */
export type EndpointAuth = "none" | "api-key" | "bearer-api-key"

export interface Endpoint {
	id: string
	method: HttpMethod
	path: string
	/** Omitted means "bearer-api-key" (every protected /api endpoint). */
	auth?: EndpointAuth
	category: string
	summary: string
	fields: Field[]
	custom?: boolean
}

export interface Header {
	name: string
	value: string
}

export interface Environment {
	id: string
	name: string
	baseUrl: string
	apiKey: string
	token: string
	headers: Header[]
	timeoutMs: number
}

export interface Preset {
	id: string
	name: string
	endpointId: string
	body: JsonObject
	regionOverridden: boolean
}

export interface HistoryEntry {
	id: string
	endpointId: string
	method: HttpMethod
	path: string
	environmentName: string
	timestamp: number
	status: number | null
	latencyMs: number
	body: string
}

export interface ProxyRequest {
	url: string
	method: HttpMethod
	headers: Record<string, string>
	body?: string
	timeoutMs: number
}

export interface ProxyResponse {
	/** `null` when no HTTP response was received. */
	status: number | null
	statusText: string
	latencyMs: number
	sizeBytes: number
	headers: Record<string, string>
	body: string
	error?: string
}
