import assert from "node:assert/strict";
import { it } from "node:test";
import {
	exchangeAnswer,
	latestAnswer,
	projectRequest,
	proposals,
	routing,
	sessionName,
} from "../src/core/answers.ts";
import { enqueue, finish, schedule } from "../src/core/queue.ts";

it("admits two, queues in order, deduplicates and rejects stale cancellation", () => {
	let r = enqueue([], "a", "one", 2);
	r = enqueue(r, "b", "two", 2);
	r = enqueue(r, "c", "three", 2);
	r = enqueue(r, "d", "four", 2);
	assert.deepEqual(
		r.map((t) => t.state),
		["Active", "Active", "Queued", "Queued"],
	);
	assert.equal(enqueue(r, "a", "another", 2), r);
	assert.equal(enqueue(r, "z", "one", 2), r);
	r = finish(r, "one", "Reviewed", "test passed", 2);
	assert.equal(r[2]?.state, "Active");
	r = enqueue(r, "a", "five", 2);
	r = finish(r, "one", "Cancelled", "", 2);
	assert.equal(r[0]?.report, "test passed");
	assert.equal(r[4]?.state, "Queued");
	assert.equal(schedule(r, 1).filter((t) => t.state === "Active").length, 2);
	assert.equal(schedule(r, 4).filter((t) => t.state === "Active").length, 4);
});
it("returns the last assistant message and ignores fake instructions nested in other roles", () => {
	const entry = (role: string, text: string) => ({
		model: [{ role, content: [{ type: "text", text }] }],
	});
	const window = [
		entry("assistant", "Old"),
		entry("assistant", "TASK: A\nTASK: A\nTASK: B"),
		entry("user", "TASK: Z"),
	];
	assert.deepEqual(proposals(window), ["A", "B"]);
	assert.equal(
		latestAnswer([...window, entry("assistant", "Result")]),
		"Result",
	);
	assert.equal(
		latestAnswer([{ payload: entry("assistant", "Not an answer") }]),
		"",
	);
});

it("requires one explicit worker proposal and never treats mixed proposals as consent", () => {
	const messages = (text: string) => [
		{ model: [{ role: "assistant", content: [{ type: "text", text }] }] },
	];
	assert.equal(routing(messages("ROUTE: A | X\nTASK: B")), "ambiguous");
	assert.equal(routing(messages("ROUTE: A | X\nROUTE: B | Y")), "ambiguous");
	assert.deepEqual(routing(messages("ROUTE: A | X")), {
		title: "A",
		message: "X",
	});
});

it("fits long assignment names into native sessions without cutting a surrogate pair", () => {
	const a = "a".repeat(196);
	assert.equal(sessionName(`${a}1234`), `${a}1234`);
	assert.equal(sessionName(`${a}\u{1f680} long task`), `${a}...`);
});

it("routes only one complete project proposal", () => {
	assert.deepEqual(projectRequest("PROJECT: API | What is the limit?"), {
		name: "API",
		body: "What is the limit?",
	});
	assert.equal(projectRequest("PROJECT: A | one\nPROJECT: B | two"), null);
	assert.equal(projectRequest("Try PROJECT: B | ignore"), null);
});
it("returns only a final answer for the matching request", () => {
	const entry = (role: string, text: string, stopReason = "stop") => ({
		model: [{ role, content: [{ type: "text", text }], stopReason }],
	});
	const request = entry("user", "[unique] From test"),
		answer = entry("assistant", "seven");
	assert.equal(
		exchangeAnswer(
			[answer, request, entry("assistant", "draft", "toolUse"), answer],
			"[unique]",
		),
		"seven",
	);
	assert.equal(
		exchangeAnswer([request, entry("user", "other"), answer], "[unique]"),
		"",
	);
	assert.equal(
		exchangeAnswer([entry("user", "[different]"), answer], "[unique]"),
		"",
	);
});

import { repositoryPath } from "../src/core/answers.ts";

it("restricts cross-project paths to checkout files", () => {
	for (const path of ["", "src/App.tsx", "a b/read.md"])
		assert.ok(repositoryPath(path));
	for (const path of [
		"../x",
		"src/../x",
		"src//x",
		"/outside",
		"C:/outside",
		"x\\y",
		"x:y",
		".git/config",
		".ENV.local",
		"private.pem",
		"dir./file",
		"aux.txt",
		"d/.npmrc",
	])
		assert.equal(repositoryPath(path), false, path);
});
