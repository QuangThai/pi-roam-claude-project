import assert from "node:assert/strict";
import { it } from "node:test";
import { activityDate, projectActivity } from "../src/core/project-cards.ts";

it("shows only actionable or working threads, prioritizing a request for input", () => {
	const working = { id: "one", title: "First", status: "Working" as const };
	const waiting = {
		id: "two",
		title: "Second",
		status: "Waiting on you" as const,
	};
	assert.equal(projectActivity([]), "");
	assert.equal(
		projectActivity([], new Map([["coordinator", "working"]])),
		"Working",
	);
	assert.equal(
		projectActivity([working], new Map([["one", "needs-you"]])),
		"Waiting on you",
	);
	assert.equal(
		projectActivity([waiting], new Map([["two", "working"]])),
		"Working",
	);
	assert.equal(projectActivity([working, waiting]), "Waiting on you");
	assert.equal(
		projectActivity([{ ...waiting, archived: true }, working]),
		"Working",
	);
	assert.equal(projectActivity([{ ...working, status: "Resolved" }]), "");
});

it("uses elapsed minutes and hours only for recent, valid timestamps", () => {
	const now = Date.UTC(2026, 11, 28, 12);
	const label = (minutes: number) =>
		activityDate(now - minutes * 60000, now, "Dec 27");
	assert.equal(label(0), "Just now");
	assert.equal(label(59), "59 min ago");
	assert.equal(label(60), "1 hr ago");
	assert.equal(label(1439), "23 hr ago");
	assert.equal(label(1440), "Dec 27");
	assert.equal(label(-1), "Dec 27");
	assert.equal(activityDate(0, now, "Not opened here"), "Not opened here");
});
