import { Button } from "@earendil-works/elanor-react";
import { createPortal } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState, type RefObject } from "react";
import type { Batch } from "../../contract.ts";
import { receiptRows } from "../core/receipts.ts";
import type { Props } from "./board-types.ts";

export function ThreadReceipt({
	frame,
	batch,
	owner,
	data,
	items,
	visit,
}: {
	frame: RefObject<HTMLDivElement | null>;
	batch: Batch;
	owner: string;
	data: Props["held"]["data"];
	items: readonly unknown[];
	visit: (id: string, button: HTMLButtonElement) => void;
}) {
	const [target, setTarget] = useState<Element | null>(null);
	const [original, toggle] = useState(false);
	const rows = receiptRows(batch, owner, data.runs, data.threads, items);
	const entry = rows && batch.receipt?.entry;
	useEffect(() => {
		const root = frame.current;
		if (!entry || !root) return;
		const locate = () =>
			setTarget(
				root.querySelector(
					`[data-row-key="e:${entry}"] > [data-transcript-user="own"]`,
				)?.parentElement ?? null,
			);
		const observer = new MutationObserver(locate);
		observer.observe(root, { childList: true, subtree: true });
		locate();
		return () => observer.disconnect();
	}, [entry, frame]);
	if (!target || !rows) return null;
	return createPortal(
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
		</section>,
		target,
	);
}
