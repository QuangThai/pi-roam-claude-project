import assert from "node:assert/strict";
import { it } from "node:test";
import { INPUT_ENTRY } from "@earendil-works/pi-roam/v1/harness";
import {
	confirmed,
	directRequest,
	humanTurn,
	parseStep,
} from "../src/core/actions.ts";

it("accepts only a single supported action and target", () => {
	assert.equal(
		parseStep("Search text | Harbor API | retry")?.op,
		"Search text",
	);
	assert.equal(parseStep("Rename thread | API | Old | Next")?.rename, "Next");
	for (const line of [
		"Delete thread | API | Old",
		"Rename thread | API | Old",
		"Stop thread | API | Old | New",
		"Read file | API | a\nStop thread | API | Old",
		"List threads | ",
	])
		assert.equal(parseStep(line), undefined);
});
it("binds a direct request to the author and ignores quoted project inputs", () => {
	const row = {
		kind: INPUT_ENTRY,
		data: { author: { kind: "person", person: "alex" } },
		model: [
			{
				role: "user",
				content: [
					{ type: "text", text: "Sender" },
					{ type: "text", text: "Đọc file của project API" },
				],
			},
		],
	};
	assert.equal(humanTurn([row], "alex")?.said, "Đọc file của project API");
	assert.equal(humanTurn([row], "sam"), undefined);
	assert.equal(
		humanTurn(
			[{ ...row, data: { ...row.data, chat: { messages: 1 } } }],
			"alex",
		),
		undefined,
	);
	assert.ok(directRequest("Đọc repo của project API", "API"));
	for (const text of [
		"[Project message 123] ask project API",
		"Project receipt: read repo API",
		"Reply from project API",
		"Check project Other",
	])
		assert.equal(directRequest(text, "API"), false);
});
it("requires an exact action-specific confirmation", () => {
	assert.ok(confirmed("Xác nhận đổi tên.", "Rename"));
	assert.ok(confirmed("Confirm stop", "Stop"));
	assert.ok(!confirmed("Confirm stop", "Restore"));
	assert.ok(!confirmed("please do not confirm archive", "Archive"));
	assert.ok(!confirmed("Yes", "Rename"));
});
