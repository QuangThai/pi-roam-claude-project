import type { Batch, Runs } from "../../contract.ts";
import { reportMessage } from "./coordination.ts";

export function submittedEntry(
	items: readonly unknown[],
	owner: string,
	text: string,
	started: number,
) {
	const matches = items.filter((value): value is { id: number } => {
		const e = value as {
			id?: number;
			kind?: string;
			data?: { author?: { kind?: string; person?: string } };
			model?: {
				role?: string;
				timestamp?: number;
				content?: { type?: string; text?: string }[];
			}[];
		};
		const msg = e?.model?.[0];
		return (
			e?.kind === "pi.harness.input" &&
			Number.isSafeInteger(e.id) &&
			e.data?.author?.kind === "person" &&
			e.data.author.person === owner &&
			e.model?.length === 1 &&
			msg?.role === "user" &&
			(msg.timestamp ?? 0) >= started &&
			msg.content?.length === 2 &&
			msg.content[1]?.type === "text" &&
			msg.content[1].text === text
		);
	});
	return matches.length === 1 ? matches[0]?.id : undefined;
}

export function receiptRows(
	batch: Batch,
	owner: string,
	runs: Runs,
	threads: readonly { id: string; title: string; archived?: boolean }[],
	items: readonly unknown[],
) {
	if (!batch.receipt || batch.state !== "Delivered" || batch.delegation) return;
	const rows = [];
	for (const step of batch.steps) {
		const run = runs.find(
			(r) =>
				r.request === step.request && r.id === step.thread && r.owner === owner,
		);
		const thread = threads.find((t) => t.id === step.thread);
		if (!run || !thread || !["Reported", "Reviewed"].includes(run.state))
			return;
		rows.push({
			id: thread.id,
			archived: thread.archived,
			thread: thread.title,
			task: step.title,
			report: run.report.slice(0, 1700),
			checks: run.proof.checks,
		});
	}
	if (
		rows.length &&
		submittedEntry(
			items.filter(
				(item) => (item as { id?: number })?.id === batch.receipt?.entry,
			),
			owner,
			reportMessage(rows),
			batch.at,
		) === batch.receipt.entry
	)
		return rows;
}
