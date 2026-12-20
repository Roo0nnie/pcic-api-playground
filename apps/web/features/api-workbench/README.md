# API Workbench

Browser tool for testing the PCIC Mobile App API: 48 endpoints, environments, presets and request history. It replaces Postman for this API. Route: `/api-workbench`. Administrators only.

## Use it

1. Run the web app (`pnpm dev:web`) and the backend, then sign in as an administrator.
2. Open **API Workbench** in the dashboard sidebar.
3. Open **Environments** and set the Base URL and `x-api-key`.
4. The bearer token is automatic (see below).
5. Type your **Region** in the header. It is sent with every request and is saved in your browser, so switching region needs no deployment. To use another Region for one request, change `Region` in that request's form.

To pre-fill the first environment, set the `PCIC_WORKBENCH_*` variables in `apps/web/.env` (see `.env.example`). They apply only when the browser has no saved environment.

## Structure

```
features/api-workbench/
├── config/endpoints.json   # generated catalog (48 endpoints)
├── lib/                    # parsing, request building, cURL, CSV, proxy logic
├── store/                  # saved state (database + localStorage) and in-memory drafts/responses
├── components/             # UI
└── server/require-admin.ts # admin check shared by the page and the proxy
app/(site)/api-workbench/   # page + layout (session and admin guard)
app/api-workbench/proxy/    # server-side proxy route
```

## Endpoint schema

```ts
type Endpoint = {
	id: string // path without "/api/"
	method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
	path: string
	category: string
	summary: string
	fields: {
		name: string
		type: "string" | "number" | "boolean" | "date" | "json"
		required: boolean
		nullable: boolean // optional fields can be sent as null
		example: JsonValue
	}[]
}
```

## Adding or updating endpoints

**For the team.** Edit `docs/PCIC_Mobile_App_API_User_Guide.md`, then:

```bash
pnpm --filter @repo/web api:endpoints
```

Commit the changed `config/endpoints.json`. Do not edit it by hand: `lib/workbench.test.ts` fails when it differs from the guide. Each endpoint in the guide needs this shape:

````markdown
## Category name

### `POST /api/example`

short description

```jsonc
{
	"Region": 3, // Required
	"FarmersID": 12345,
	"BirthDate": "1990-01-15",
}
```
````

- `// Required` at the end of a line marks a required field.
- An endpoint can declare `**Auth:** none` (no credentials) or `**Auth:** api-key` (API key, no bearer token) on its own line before the request example. Without it, the API key and bearer token are sent. Endpoints outside `/api/` get an id without the leading slash.
- Field types come from the example value. `YYYY-MM-DD` strings become date pickers. For `null` examples the type is guessed from the field name.
- When you add endpoints, update the expected count in `lib/workbench.test.ts`.

A different guide file: `pnpm --filter @repo/web api:endpoints path/to/guide.md`.

**Only for yourself.** Use **+** next to the endpoint search, or the copy icon on a built-in endpoint. Custom endpoints are saved in the database and shared with other administrators.

## Bearer token

The workbench gets the token itself from `https://pcic-api.duckdns.org/generate_token` (editable under **Environments**) and uses it for every environment. It fetches a new one when none is saved, when the saved one is within 30 seconds of expiry, and once more if a request comes back 401. The header shows how long the current token has left; click it to get a new one now. Only the access token is kept, in your browser.

To use your own token for one environment, paste it in that environment's **Bearer token override**. To turn the automatic token off, use the switch in **Environments**.

## How requests are sent

The browser posts to `/api-workbench/proxy`, which calls the Base URL from the web server, so CORS does not apply. The proxy:

- requires a signed-in administrator on every request, and refuses cross-site requests;
- does not log or store anything;
- does not follow redirects, so `x-api-key` never reaches another host;
- limits responses to 10 MB and applies the environment's timeout.

The Base URL is resolved from the machine running the web app, so `http://127.0.0.1:8082` means that machine.

## Security notes

- The proxy makes this server call any URL an administrator enters, including hosts on the server's own network. In production set `PCIC_WORKBENCH_ALLOWED_TARGETS` to the PCIC API origin(s) and the token service origin (`https://pcic-api.duckdns.org`).
- `PCIC_WORKBENCH_API_KEY` is sent to the administrator's browser. Do not set them to credentials an administrator should not see.
- Environments, custom endpoints and presets are saved in the database; API keys and token overrides are encrypted there. The browser keeps an unencrypted copy in `localStorage`, including presets and request bodies, which can hold farmers' personal data.
- Exports leave out API keys, tokens and header values unless you turn on "Include API keys, tokens and header values".
