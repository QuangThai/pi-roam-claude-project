import { it } from "node:test";
import assert from "node:assert/strict";
import type { SessionId } from "@earendil-works/pi-roam/v1";
import type { Batch, Runs } from "../contract.ts";
import { reportMessage } from "../src/core/coordination.ts";
import { submittedEntry, receiptRows } from "../src/core/receipts.ts";
const threads = [
	{ id: "other", title: "Colors" },
	{ id: "worker", title: "Colors", archived: true },
];
const runs: Runs = [
	{
		id: "worker",
		request: "job",
		owner: "me",
		input: "",
		approved: true,
		baseline: 1,
		state: "Reported",
		report: "Which viewport?",
		proof: { checks: "Not run", answerAt: 9, files: "", risks: "" },
	},
];
const batch: Batch = {
	id: "batch",
	revision: 1,
	location: "",
	note: "",
	model: null,
	at: 1,
	state: "Delivered",
	receipt: { entry: 13, session: "session" as SessionId },
	steps: [{ thread: "worker", request: "job", title: "Colors", after: [] }],
};
const text = reportMessage([
	{ task: "Colors", report: "Which viewport?", checks: "Not run" },
]);
const entry = {
	kind: "pi.harness.input",
	id: 13,
	data: { author: { kind: "person", person: "me" } },
	model: [
		{
			timestamp: 10,
			role: "user",
			content: [
				{ type: "text", text: "sender" },
				{ type: "text", text },
			],
		},
	],
};
it("binds only a unique newly submitted user entry from this sender", () => {
	assert.equal(submittedEntry([entry], "me", text, 10), 13);
	assert.equal(submittedEntry([entry], "other", text, 10), undefined);
	assert.equal(submittedEntry([entry], "me", text, 11), undefined);
	assert.equal(submittedEntry([entry, entry], "me", text, 10), undefined);
	assert.equal(submittedEntry([entry], "me", `${text} extra`, 10), undefined);
});
it("retains the actual archived destination despite duplicate titles and ignores copied or legacy messages", () => {
	const row = receiptRows(batch, "me", runs, threads, [entry])?.[0];
	assert.equal(row?.id, "worker");
	assert.equal(row?.archived, true);
	assert.equal(
		receiptRows(batch, "me", runs, threads, [{ ...entry, id: 14 }]),
		undefined,
	);
	const legacy = { ...batch };
	delete legacy.receipt;
	assert.equal(receiptRows(legacy, "me", runs, threads, [entry]), undefined);
	assert.equal(receiptRows(batch, "me", [], threads, [entry]), undefined);
});
