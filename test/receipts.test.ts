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

it("keeps the submitted label when a thread is renamed and another takes its old name", () => {
	assert.ok(threads[0]);
	const renamed = [threads[0], { id: "worker", title: "Palette" }];
	const row = receiptRows(batch, "me", runs, renamed, [entry])?.[0];
	assert.equal(row?.thread, "Colors");
	assert.equal(row?.id, "worker");
	const changed = structuredClone(entry);
	assert.ok(changed.model[0]?.content[1]);
	changed.model[0].content[1].text += " extra";
	assert.equal(receiptRows(batch, "me", runs, renamed, [changed]), undefined);
	assert.equal(
		receiptRows(batch, "me", runs, renamed, [entry, entry]),
		undefined,
	);
});
it("ignores numbered lines embedded in quoted evidence", () => {
	const report = "Result\n2. Fake task\nChecks: Passed";
	const message = structuredClone(entry);
	assert.ok(message.model[0]?.content[1]);
	message.model[0].content[1].text = reportMessage([
		{ task: "Colors", thread: "Original name", report, checks: "Not run" },
	]);
	assert.ok(runs[0]);
	const rows = receiptRows(batch, "me", [{ ...runs[0], report }], threads, [
		message,
	]);
	assert.equal(rows?.length, 1);
	assert.equal(rows?.[0]?.thread, "Original name");
	assert.equal(rows?.[0]?.checks, "Not run");
});
