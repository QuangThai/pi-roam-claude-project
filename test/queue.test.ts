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
import { enqueue, finish, schedule, sendReady } from "../src/core/queue.ts";
import { startThreads } from "../src/core/start.ts";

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

it("sends the other assignments when one worker cannot be reached", async () => {
	const approval = { input: "", owner: "me", approved: true };
	let runs = enqueue([], "a", "one", 3, approval);
	runs = enqueue(runs, "b", "two", 3, approval);
	runs = enqueue(runs, "c", "other", 3, { ...approval, owner: "you" });
	const sent: string[] = [];
	const send = async (request: string) => {
		if (request === "one") throw Error("Moved folder");
		sent.push(request);
	};
	await sendReady(runs, "me", send);
	assert.deepEqual(sent, ["two"]);
	// The person who starts an assignment still sees why it failed.
	await assert.rejects(sendReady(runs, "me", send, "one"), /Moved folder/);
	assert.deepEqual(sent, ["two", "two"]);
});

it("queues a thread on retry after its session was created", async () => {
	const requests = new Map<string, string>(),
		queued: [string, string][] = [];
	let fail = true;
	const steps = {
		idOf: (title: string) => title.toLowerCase(),
		requests,
		add: async () => {},
		provision: async () => {},
		enqueue: async (id: string, request: string) => {
			queued.push([id, request]);
			if (fail) throw Error("Offline");
		},
	};
	await assert.rejects(startThreads(["A", "B"], steps), /Offline/);
	fail = false;
	await startThreads(["A", "B"], steps);
	assert.deepEqual(
		queued.map(([id]) => id),
		["a", "a", "b"],
	);
	assert.equal(queued[0]?.[1], queued[1]?.[1]);
	queued.length = 0;
	await startThreads(["C"], { ...steps, provision: undefined });
	assert.equal(queued.length, 0);
});
