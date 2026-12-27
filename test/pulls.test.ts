import assert from "node:assert/strict";
import { it } from "node:test";
import {
	orderedChecks,
	originRepo,
	pullGroup,
	pullNumber,
	type RawPR,
	safeCheck,
	snapshot,
} from "../src/core/pulls.ts";

const key = {
	repo: "cli/cli",
	number: 5,
	owner: "editor",
	id: "t",
	location: "folder",
};
const base: RawPR = {
	number: 5,
	title: "Review",
	state: "OPEN",
	isDraft: false,
	headRefOid: "aa",
	baseRefOid: "bb",
	headRefName: "topic",
	baseRefName: "main",
	isInMergeQueue: false,
	autoMergeRequest: null,
	reviewDecision: null,
	mergeable: "MERGEABLE",
	changedFiles: 1,
	additions: 1,
	deletions: 0,
	files: { nodes: [{ path: "sample.ts", additions: 1, deletions: 0 }] },
	reviews: { nodes: [] },
	reviewThreads: {
		nodes: [{ isResolved: false }],
		pageInfo: { hasNextPage: false },
	},
	commits: { nodes: [{ commit: { oid: "aa", statusCheckRollup: null } }] },
};
const pr = snapshot(base, key, undefined, 100);
it("binds numbers and GitHub URLs to a credential-free origin", () => {
	for (const u of [
		"https://github.com/CLI/cli.git",
		"git@github.com:cli/cli.git",
		"ssh://git@github.com/cli/cli",
	])
		assert.equal(originRepo(u), "cli/cli");
	for (const u of [
		"https://token@github.com/cli/cli",
		"https://github.com.evil/cli/cli",
		"file:///cli/cli",
		"https://github.com/a/..",
	])
		assert.equal(originRepo(u), "");
	for (const v of ["#5", "5", "https://github.com/cli/cli/pull/5/files"])
		assert.equal(pullNumber(v, key.repo), 5);
	for (const v of ["-1", "5?x", "#0", "https://github.com/x/y/pull/5"])
		assert.equal(pullNumber(v, key.repo), 0);
});
it("requires positive merge queue or approved auto-merge evidence for Landing", () => {
	assert.equal(pullGroup({ ...pr, ci: "SUCCESS" }), "Ready for review");
	assert.equal(pullGroup({ ...pr, auto: true }), "Ready for review");
	assert.equal(
		pullGroup({ ...pr, auto: true, decision: "APPROVED" }),
		"Landing",
	);
	assert.equal(pullGroup({ ...pr, queued: true }), "Landing");
	assert.equal(
		pullGroup({ ...pr, queued: true, ci: "FAILURE" }),
		"Waiting on you",
	);
	assert.equal(
		pullGroup({ ...pr, decision: "CHANGES_REQUESTED" }),
		"Waiting on you",
	);
	assert.equal(
		pullGroup({ ...pr, mergeable: "CONFLICTING" }),
		"Waiting on you",
	);
	assert.equal(pullGroup({ ...pr, error: "stale" }), "");
	assert.equal(pullGroup({ ...pr, state: "MERGED" }), "Resolved");
});
it("distinguishes absent checks, commit mismatch, changed heads and closed PRs", () => {
	assert.equal(pr.ci, "NONE");
	assert.equal(pr.unresolved, 1);
	assert.equal(pr.next, 90100);
	assert.throws(() => snapshot({ ...base, headRefOid: "cc" }, key, pr, 200));
	const updated = snapshot(
		{ ...base, state: "CLOSED" },
		key,
		{ ...pr, head: "old", watch: true },
		200,
	);
	assert.equal(updated.previous, "old");
	assert.equal(updated.watch, false);
});
it("prioritizes failing checks and drops unrelated links", () => {
	assert.equal(safeCheck("javascript:bad"), "");
	assert.equal(safeCheck("https://elsewhere.example/job"), "");
	const checks = ["SUCCESS", "SKIPPED", "PENDING", "FAILURE"].map((state) => ({
		name: state,
		state,
		url: "",
	}));
	assert.equal(orderedChecks(checks)[0]?.state, "FAILURE");
	assert.equal(checks[0]?.state, "SUCCESS");
});
