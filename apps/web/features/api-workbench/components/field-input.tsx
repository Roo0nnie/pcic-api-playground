"use client"

import { useState } from "react"

import { Badge } from "@/core/components/ui/badge"
import { Button } from "@/core/components/ui/button"
import { Input } from "@/core/components/ui/input"
import { Switch } from "@/core/components/ui/switch"
import { Textarea } from "@/core/components/ui/textarea"
import type { Field, JsonValue } from "@/features/api-workbench/lib/types"

interface Props {
	field: Field
	value: JsonValue | undefined
	onChange: (value: JsonValue) => void
	invalid?: boolean
	/** Extra content under the input. */
	hint?: React.ReactNode
}

export function FieldInput({ field, value, onChange, invalid, hint }: Props) {
	const id = `field-${field.name}`
	// Clearing an optional field sends null; a required one stays empty so validation catches it.
	const emptyValue = field.required ? "" : null
	const isNull = value === null || value === undefined

	return (
		<div className="grid content-start gap-1">
			<div className="flex min-h-5 items-center gap-1.5">
				<label htmlFor={id} className="truncate font-mono text-xs font-medium" title={field.name}>
					{field.name}
				</label>
				{field.required && (
					<Badge
						variant="outline"
						className="border-amber-500/40 px-1.5 py-0 text-[10px] text-amber-700 dark:text-amber-300"
					>
						Required
					</Badge>
				)}
				<span className="text-muted-foreground ml-auto text-[10px]">{field.type}</span>
				{field.nullable && !isNull && (
					<Button
						type="button"
						variant="ghost"
						size="xs"
						onClick={() => onChange(null)}
						title="Send this field as null"
					>
						Set null
					</Button>
				)}
			</div>
			<Control
				id={id}
				field={field}
				value={value}
				onChange={onChange}
				invalid={invalid}
				emptyValue={emptyValue}
			/>
			{hint}
		</div>
	)
}

function Control({
	id,
	field,
	value,
	onChange,
	invalid,
	emptyValue,
}: Omit<Props, "hint"> & { id: string; emptyValue: JsonValue }) {
	const isNull = value === null || value === undefined
	const common = {
		id,
		"aria-invalid": invalid || undefined,
		"aria-required": field.required || undefined,
		"placeholder": isNull ? "null" : "",
		"className": "h-8 font-mono text-xs",
	}
	const text = isNull ? "" : typeof value === "string" ? value : JSON.stringify(value)
	const change = (next: string) => onChange(next === "" ? emptyValue : next)

	if (field.type === "number" && (isNull || value === "" || typeof value === "number")) {
		return (
			<NumberInput
				{...common}
				value={typeof value === "number" ? value : null}
				onChange={n => onChange(n ?? emptyValue)}
			/>
		)
	}
	if (field.type === "boolean" && typeof value === "boolean") {
		return <Switch id={id} checked={value} onCheckedChange={onChange} />
	}
	if (field.type === "date" && (text === "" || /^\d{4}-\d{2}-\d{2}$/.test(text))) {
		return <Input {...common} type="date" value={text} onChange={e => change(e.target.value)} />
	}
	if (field.type === "json" || (value !== null && typeof value === "object")) {
		return (
			<JsonInput
				key={text}
				{...common}
				initial={text}
				onCommit={onChange}
				emptyValue={emptyValue}
			/>
		)
	}
	// Values of the wrong type (from raw JSON or presets) stay editable as text.
	return <Input {...common} type="text" value={text} onChange={e => change(e.target.value)} />
}

function NumberInput({
	value,
	onChange,
	...props
}: Omit<React.ComponentProps<typeof Input>, "value" | "onChange"> & {
	value: number | null
	onChange: (value: number | null) => void
}) {
	// Local text keeps half-typed input such as "1." from being rewritten.
	const [state, setState] = useState({ text: value === null ? "" : String(value), value })
	if (state.value !== value) setState({ text: value === null ? "" : String(value), value })

	return (
		<Input
			{...props}
			type="number"
			step="any"
			inputMode="decimal"
			value={state.text}
			onChange={e => {
				const text = e.target.value
				const next = text === "" || !Number.isFinite(Number(text)) ? null : Number(text)
				setState({ text, value: next })
				onChange(next)
			}}
		/>
	)
}

function JsonInput({
	initial,
	onCommit,
	emptyValue,
	...props
}: Omit<React.ComponentProps<typeof Textarea>, "value" | "onChange"> & {
	initial: string
	onCommit: (value: JsonValue) => void
	emptyValue: JsonValue
}) {
	const [text, setText] = useState(initial)
	const commit = () => {
		if (text.trim() === "") return onCommit(emptyValue)
		try {
			onCommit(JSON.parse(text) as JsonValue)
		} catch {
			onCommit(text)
		}
	}
	return (
		<Textarea {...props} value={text} onChange={e => setText(e.target.value)} onBlur={commit} />
	)
}
