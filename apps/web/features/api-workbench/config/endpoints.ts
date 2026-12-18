// endpoints.json is generated from the API user guide: `pnpm generate:endpoints`.
import type { Endpoint } from "@/features/api-workbench/lib/types"

import data from "./endpoints.json"

export const endpoints = data as unknown as Endpoint[]
