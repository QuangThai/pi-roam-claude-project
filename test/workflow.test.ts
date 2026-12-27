import assert from "node:assert/strict";
import { it } from "node:test";
import type { ThingId } from "@earendil-works/pi-roam/v1";
import type { Workflow } from "../contract.ts";
import {
	evidence,
	validJobs,
	workflowRequest,
	workflowSummary,
} from "../src/core/workflow.ts";

const target = "project" as ThingId;
it("parses only a complete delegation proposal with earlier prerequisites", () => {
	const proposal = workflowRequest(
		"DELEGATE: API | Get routes\nDELEGATE: Web | [after 1] Check routes",
	);
	assert.equal(proposal?.[1]?.after, 0);
	assert.equal(proposal?.[0]?.after, -1);
	for (const input of [
		"DELEGATE: API | [after 1] cycle",
		"DELEGATE: Web | [after 0] invalid",
		"Project report\nDELEGATE: API | Send",
		"DELEGATE: API | ",
	])
		assert.equal(workflowRequest(input), undefined);
});
it("rejects duplicate steps and invalid graphs", () => {
	const step = { title: "Task", after: -1, target };
	assert.ok(validJobs([step]));
	assert.ok(!validJobs([step, step]));
	assert.ok(!validJobs([{ ...step, after: 0 }]));
	assert.ok(!validJobs([]));
});
it("only transfers opted-in prior reports and bounds the coordinator summary", () => {
	const flow = {
		name: "Demo",
		jobs: [
			{
				target,
				name: "API",
				title: "Task",
				status: "Reported",
				result: `${"a".repeat(2000)}PRIVATE_TAIL`,
				checks: "Not run",
			},
		],
	} as Workflow;
	assert.equal(evidence(flow, -1), "");
	assert.ok(!evidence(flow, 0).includes("PRIVATE_TAIL"));
	assert.ok(!workflowSummary(flow).includes("PRIVATE_TAIL"));
	assert.ok(workflowSummary(flow).includes("Not run"));
	assert.throws(() => evidence(flow, 1));
});
