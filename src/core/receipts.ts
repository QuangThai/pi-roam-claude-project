import type { Batch, Runs } from "../../contract.ts";
import { reportMessage } from "./coordination.ts";

function inputText(value: unknown, owner: string, started: number) {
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
	if (
		e?.kind === "pi.harness.input" &&
		Number.isSafeInteger(e.id) &&
		e.data?.author?.kind === "person" &&
		e.data.author.person === owner &&
		e.model?.length === 1 &&
		msg?.role === "user" &&
		(msg.timestamp ?? 0) >= started &&
		msg.content?.length === 2 &&
		msg.content[1]?.type === "text" &&
		typeof msg.content[1].text === "string"
	)
		return msg.content[1].text;
	return undefined;
}

export function submittedEntry(
	items: readonly unknown[],
	owner: string,
	text: string,
	started: number,
) {
	const matches = items.filter((value): value is { id: number } => {
		return inputText(value, owner, started) === text;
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
	const entry = batch.receipt.entry;
	const matches = items.filter(
		(item) => (item as { id?: number })?.id === entry,
	);
	if (matches.length !== 1) return;
	const text = inputText(matches[0], owner, batch.at);
	if (!text) return;
	// Recover the historical labels only. IDs and evidence come from the board,
	// and the complete generated message must still match byte for byte.
	const labels = Array.from(text.matchAll(/^([1-8])\. ([^\r\n]+)$/gm));
	if (labels.length !== batch.steps.length) return;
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
			thread: labels[rows.length]?.[2] ?? thread.title,
			task: step.title,
			report: run.report.slice(0, 1700),
			checks: run.proof.checks,
		});
	}
	if (rows.length && reportMessage(rows) === text) return rows;
}
