import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto"

const PREFIX = "enc:v1:"

/**
 * Derives a dedicated AES-256 key from the app secret. HKDF with a fixed purpose
 * label, so the key is never the raw auth secret and cannot double as one.
 */
function deriveKey(secret: string): Buffer {
	return Buffer.from(hkdfSync("sha256", secret, "", "pcic-api-workbench:secrets:v1", 32))
}

/** Encrypts a secret for storage. Empty strings stay empty: there is nothing to protect. */
export function encryptSecret(plain: string, secret: string): string {
	if (plain === "") return ""
	const iv = randomBytes(12)
	const cipher = createCipheriv("aes-256-gcm", deriveKey(secret), iv)
	const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()])
	return `${PREFIX}${[iv, cipher.getAuthTag(), data].map(b => b.toString("base64")).join(".")}`
}

/**
 * Decrypts a stored secret. Returns `null` when it cannot be read (the app
 * secret changed, or the value was tampered with) so the caller can say so
 * rather than hand back garbage.
 */
export function decryptSecret(stored: string, secret: string): string | null {
	if (stored === "") return ""
	if (!stored.startsWith(PREFIX)) return null
	try {
		const [iv, tag, data] = stored
			.slice(PREFIX.length)
			.split(".")
			.map(part => Buffer.from(part, "base64"))
		if (!iv || !tag || !data) return null
		const decipher = createDecipheriv("aes-256-gcm", deriveKey(secret), iv)
		decipher.setAuthTag(tag)
		return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8")
	} catch {
		return null
	}
}
