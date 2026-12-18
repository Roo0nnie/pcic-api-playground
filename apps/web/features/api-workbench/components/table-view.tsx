import { cellText, columnsOf } from "@/features/api-workbench/lib/table"
import type { JsonObject } from "@/features/api-workbench/lib/types"

const MAX_ROWS = 500

export function TableView({ rows }: { rows: JsonObject[] }) {
	const columns = columnsOf(rows)
	return (
		<div>
			<table className="w-max min-w-full border-collapse font-mono text-xs">
				<thead>
					<tr>
						{columns.map(column => (
							<th
								key={column}
								scope="col"
								className="bg-muted sticky top-0 border-b px-2 py-1.5 text-left font-semibold"
							>
								{column}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.slice(0, MAX_ROWS).map((row, index) => (
						<tr key={index} className="hover:bg-accent">
							{columns.map(column => (
								<td
									key={column}
									className="max-w-80 truncate border-b px-2 py-1"
									title={cellText(row[column])}
								>
									{row[column] === null ? (
										<span className="text-muted-foreground">null</span>
									) : (
										cellText(row[column])
									)}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
			{rows.length > MAX_ROWS && (
				<p className="text-muted-foreground p-2 text-xs">
					Showing {MAX_ROWS} of {rows.length} rows. Download CSV for all of them.
				</p>
			)}
		</div>
	)
}
