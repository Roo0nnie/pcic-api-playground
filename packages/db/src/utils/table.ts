import { pgTableCreator } from "drizzle-orm/pg-core"

const baseCreateTable = pgTableCreator(name => name)

/**
 * Every table is created with row-level security enabled.
 *
 * On Supabase, RLS is what keeps the public anon key from reading or writing
 * tables through the auto-generated REST API. If the schema does not declare
 * it, `drizzle-kit push` sees RLS as drift and DISABLES it. No policies are
 * defined on purpose: the backend connects as a role that bypasses RLS, and
 * every other role is denied.
 */
export const createTable: typeof baseCreateTable = ((...args: Parameters<typeof baseCreateTable>) =>
	baseCreateTable(...args).enableRLS()) as typeof baseCreateTable
