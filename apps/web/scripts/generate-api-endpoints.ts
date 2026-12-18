import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

import { parseGuide } from "../features/api-workbench/lib/guide"

const source = resolve(process.argv[2] ?? "../../docs/PCIC_Mobile_App_API_User_Guide.md")
const target = resolve("features/api-workbench/config/endpoints.json")

const endpoints = parseGuide(readFileSync(source, "utf8"))
writeFileSync(target, `${JSON.stringify(endpoints, null, "\t")}\n`)
// eslint-disable-next-line no-console
console.info(`Wrote ${endpoints.length} endpoints to ${target}`)
