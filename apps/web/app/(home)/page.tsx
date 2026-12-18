import { redirect } from "next/navigation"

import { getSession, SessionUnavailableError } from "@/services/better-auth/auth-server"

/** No landing page: signed-in users go to the workbench, everyone else to login. */
export default async function Home() {
	let signedIn = false
	try {
		signedIn = (await getSession()) !== null
	} catch (error) {
		if (!(error instanceof SessionUnavailableError)) throw error
	}

	redirect(signedIn ? "/api-workbench" : "/login")
}
