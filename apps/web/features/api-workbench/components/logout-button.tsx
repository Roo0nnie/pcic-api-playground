"use client"

import { Logout01Icon } from "@hugeicons/core-free-icons"

import { Button } from "@/core/components/ui/button"
import { Icon } from "@/features/api-workbench/components/icon"
import { useSignOutMutation } from "@/features/auth/api/session.hooks"

export function LogoutButton() {
	const signOut = useSignOutMutation()

	return (
		<Button
			variant="ghost"
			size="sm"
			onClick={() => signOut.mutate()}
			disabled={signOut.isPending}
			aria-label="Log out"
		>
			<Icon icon={Logout01Icon} />{" "}
			<span className="hidden sm:inline">{signOut.isPending ? "Logging out..." : "Logout"}</span>
		</Button>
	)
}
