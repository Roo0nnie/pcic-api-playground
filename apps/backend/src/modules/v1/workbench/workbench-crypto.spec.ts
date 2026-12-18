import { describe, expect, it } from "@jest/globals"

import { decryptSecret, encryptSecret } from "./workbench-crypto"

const SECRET = "a-long-enough-app-secret-for-the-test-1234567890"

describe("workbench secret encryption", () => {
	it("round-trips a secret and never stores it in the clear", () => {
		const stored = encryptSecret("Bearer abc.def", SECRET)
		expect(stored).not.toContain("abc.def")
		expect(decryptSecret(stored, SECRET)).toBe("Bearer abc.def")
	})

	it("uses a fresh nonce each time", () => {
		expect(encryptSecret("same", SECRET)).not.toBe(encryptSecret("same", SECRET))
	})

	it("keeps empty values empty", () => {
		expect(encryptSecret("", SECRET)).toBe("")
		expect(decryptSecret("", SECRET)).toBe("")
	})

	it("returns null when the app secret changed", () => {
		expect(decryptSecret(encryptSecret("x", SECRET), "another-secret-entirely-0987654321")).toBeNull()
	})

	it("returns null for tampered or plaintext values", () => {
		const stored = encryptSecret("x", SECRET)
		expect(decryptSecret(`${stored.slice(0, -2)}AA`, SECRET)).toBeNull()
		expect(decryptSecret("plain-token", SECRET)).toBeNull()
	})
})
