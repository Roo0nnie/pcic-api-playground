import { useEffect, useState } from "react"

/** The current time, refreshed every `ms`, for text such as "expires in 5 min". */
export function useNow(ms: number): number {
	const [now, setNow] = useState(() => Date.now())
	useEffect(() => {
		const id = window.setInterval(() => setNow(Date.now()), ms)
		return () => window.clearInterval(id)
	}, [ms])
	return now
}
