import { Button } from "@earendil-works/elanor-react";
import { ErrorLine, useAction } from "@earendil-works/pi-roam/v1/web";
import { useCallback, useEffect, useState } from "react";
import type { UsageRow } from "../../contract.ts";
import type { Props } from "./board-types.ts";

export function UsageReport({
	held,
	assets = 0,
}: {
	held: Props["held"];
	assets?: number;
}) {
	const [rows, set] = useState<UsageRow[]>([]),
		[all, showAll] = useState(false),
		[updated, stamp] = useState(0);
	const [copied, copy] = useState("");
	const action = useAction(held);
	const read = held.can.read;
	const load = useCallback(() => {
		if (read)
			void action.run(async (ctx) => {
				set(await read.usage({}, ctx));
				stamp(Date.now());
				copy("");
			});
	}, [read, action.run]);
	useEffect(load, [load]);
	const { threads, runs, references, resources } = held.data;
	const metrics = [
		["Threads done", threads.filter((t) => t.status === "Resolved").length],
		["Artifacts", runs.filter((r) => r.report).length],
		["Files", assets + references.length],
	];
	const buckets = ["input", "output", "cacheWrite", "cacheRead"] as const;
	const labels = ["Input", "Output", "Cache write", "Cache read"];
	const colors = ["#5396da", "#df8651", "#40ac99", "#c39b32"];
	const sums = buckets.map((k) => rows.reduce((s, r) => s + r[k], 0));
	const total = sums.reduce((s, v) => s + v, 0);
	const available = rows.some((r) => r.available);
	const count = (r: UsageRow) => buckets.reduce((n, k) => n + r[k], 0);
	const number = (v: number) => v.toLocaleString("en");
	const name = (id: string) =>
		id === "coordinator"
			? "Coordinator"
			: (threads.find((t) => t.id === id)?.title ?? "Archived thread");
	async function report() {
		const lines = [
			...metrics.map((m) => m.join(": ")),
			...sums.map((s, i) => `${labels[i]}: ${number(s)}`),
			...rows.map(
				(r) =>
					`${name(r.id)} — ${r.available ? number(count(r)) : "Unavailable"}`,
			),
		];
		try {
			await navigator.clipboard.writeText(lines.join("\n"));
			copy("Copied");
		} catch {
			copy("Copy unavailable");
		}
	}
	return (
		<div className="qp-usage">
			<header>
				<strong>Activity</strong>
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={load}
					disabled={action.pending}
				>
					Refresh
				</Button>
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={report}
					disabled={action.pending}
				>
					{copied || "Copy report"}
				</Button>
			</header>
			<div className="qp-metrics">
				{metrics.map(([label, n]) => (
					<div key={label}>
						<strong>{n}</strong>
						{label}
					</div>
				))}
			</div>
			<header>
				<strong>Tokens</strong>
				<span>
					{action.pending
						? "Loading…"
						: available
							? number(total)
							: "No token data"}
				</span>
			</header>
			<div className="qp-ledger">
				{sums.map((v, i) => (
					<span
						key={labels[i]}
						style={{
							background: colors[i],
							width: `${total ? (100 * v) / total : 0}%`,
						}}
					/>
				))}
			</div>
			<div className="qp-legend">
				{sums.map((v, i) => (
					<span key={labels[i]}>
						<i style={{ background: colors[i] }} />
						{labels[i]} <b>{available ? number(v) : "—"}</b>
					</span>
				))}
			</div>
			<table>
				<thead>
					<tr>
						<th aria-label="Conversation">
							<span className="qp-long-label">Conversation</span>
							<span className="qp-short-label">Chat</span>
						</th>
						<th>Model</th>
						<th>Tokens</th>
						<th>Share</th>
					</tr>
				</thead>
				<tbody>
					{[...rows]
						.sort((a, b) => count(b) - count(a))
						.slice(0, all ? rows.length : 5)
						.map((r) => (
							<tr key={r.id}>
								<td>{name(r.id)}</td>
								<td>{r.model || "—"}</td>
								<td>{r.available ? number(count(r)) : "—"}</td>
								<td>
									{total && r.available
										? `${((100 * count(r)) / total).toFixed(1)}%`
										: "—"}
								</td>
							</tr>
						))}
				</tbody>
			</table>
			{rows.length > 5 && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={() => showAll(!all)}
				>
					{all ? "Show less" : "Show more"}
				</Button>
			)}
			<small>
				{updated > 0 && <>Updated {new Date(updated).toLocaleTimeString()}. </>}
				Recorded usage for accessible main conversations. Missing provider data
				is shown as —. {resources.length} external links are excluded from file
				counts.
			</small>
			<ErrorLine text={action.error} />
		</div>
	);
}
