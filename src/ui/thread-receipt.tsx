import { Button } from "@earendil-works/elanor-react";
import { createPortal } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useMemo, useState, type RefObject } from "react";

import { receiptRows } from "../core/receipts.ts";
import type { Props } from "./board-types.ts";

type Visit = (id: string, button: HTMLButtonElement) => void;
type Data = Props["held"]["data"];
export function ThreadReceipts({
	frame,
	data,
	items,
	visit,
	owner,
	session,
}: {
	frame: RefObject<HTMLDivElement | null>;
	data: Data;
	items: readonly unknown[];
	visit: Visit;
	owner: string;
	session: string;
}) {
	const reports = useMemo(
		() =>
			data.controls
				.find((c) => c.owner === owner)
				?.batches.flatMap((batch) => {
					const entry = batch.receipt?.entry;
					if (!entry || batch.receipt?.session !== session) return [];
					const rows = receiptRows(
						batch,
						owner,
						data.runs,
						data.threads,
						items,
					);
					return rows ? [{ entry, rows }] : [];
				}) ?? [],
		[data.controls, data.runs, data.threads, owner, items, session],
	);
	const [targets, setTargets] = useState(() => new Map<number, Element>());
	useEffect(() => {
		const root = frame.current;
		if (!root || !reports.length) return;
		const locate = () => {
			const next = new Map<number, Element>();
			for (const { entry } of reports) {
				const row = root.querySelector(
					`[data-row-key="e:${entry}"] > [data-transcript-user="own"]`,
				)?.parentElement;
				if (row) next.set(entry, row);
			}
			setTargets((old) =>
				old.size === next.size &&
				Array.from(next).every(([id, node]) => old.get(id) === node)
					? old
					: next,
			);
		};
		const relevant = (node: Node) =>
			node instanceof Element &&
			(node.matches("[data-row-key],[data-transcript-user]") ||
				!!node.querySelector("[data-transcript-user]"));
		const observer = new MutationObserver((changes) => {
			for (const change of changes) {
				if (
					change.target instanceof Element &&
					change.target.closest("[data-transcript-answer],.qp-receipt")
				)
					continue;
				if (
					Array.from(change.addedNodes).some(relevant) ||
					Array.from(change.removedNodes).some(relevant)
				) {
					locate();
					break;
				}
			}
		});
		observer.observe(root, { childList: true, subtree: true });
		locate();
		return () => observer.disconnect();
	}, [frame, reports]);
	return reports.map(({ entry, rows }) => {
		const target = targets.get(entry);
		return target
			? createPortal(
					<ThreadReceipt rows={rows} visit={visit} />,
					target,
					String(entry),
				)
			: null;
	});
}
function ThreadReceipt({
	rows,
	visit,
}: {
	rows: NonNullable<ReturnType<typeof receiptRows>>;
	visit: Visit;
}) {
	const [original, toggle] = useState(false);
	return (
		<section className="qp-receipt" data-original={original}>
			{!original && (
				<>
					<strong>
						{rows.length} thread {rows.length === 1 ? "report" : "reports"}
					</strong>
					{rows.map((row) => (
						<div key={row.id}>
							{row.archived ? (
								<strong>{row.thread} (archived)</strong>
							) : (
								<Button
									hierarchy="tertiary"
									density="compact"
									type="button"
									onClick={(event) => visit(row.id, event.currentTarget)}
								>
									{row.thread}
								</Button>
							)}
							{row.thread !== row.task && <div>{row.task}</div>}
							<div>{row.report}</div>
							<small>Checks: {row.checks}</small>
						</div>
					))}
				</>
			)}
			<Button
				hierarchy="tertiary"
				density="compact"
				type="button"
				onClick={() => toggle(!original)}
			>
				{original ? "Show summary" : "Show original"}
			</Button>
		</section>
	);
}
