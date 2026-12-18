import { redirect } from "next/navigation"

import { checkAdmin } from "@/features/api-workbench/server/require-admin"

/** Full-screen tool: it has its own header, so it sits outside the dashboard shell. */
export default async function ApiWorkbenchLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	const admin = await checkAdmin()

	if (!admin.ok) {
		if (admin.reason === "unavailable") {
			// The parent segment renders an error, not /login.
			throw new Error("Could not verify access to the API Workbench")
		}
		redirect(admin.reason === "signed-out" ? "/login" : "/dashboard")
	}

	return children
}
