import assert from "node:assert/strict";
import { it } from "node:test";
import { forbidden } from "@earendil-works/pi-roam/v1";
import { type Control, type Runs, standard } from "../contract.ts";
import { locationTag } from "../src/core/library.ts";
import { emptyProof } from "../src/core/queue.ts";
import type { ProjectContext } from "../src/server/context.ts";
import { coordinatorMethods } from "../src/server/coordinator.ts";
import { libraryMethods } from "../src/server/library.ts";
import { threadMethods } from "../src/server/threads.ts";

const here = locationTag();
// Stored values and a signed-in owner, without a server. Each test supplies only what its method reads.
function cell<T>(initial: T) {
	let current = initial;
	return {
		get now() {
			return current;
		},
		value: {
			watch: async () => ({
				value: current,
				start() {},
				closed: new Promise<never>(() => {}),
				stop: async () => {},
			}),
		},
		update: async (change: (value: T) => T) => {
			current = change(current);
			return null;
		},
	};
}
const run = (id: string, over: Partial<Runs[number]> = {}): Runs[number] => ({
	id,
	request: id,
	state: "Active",
	report: "",
	baseline: 5,
	owner: "me",
	input: "Work",
	approved: true,
	proof: emptyProof,
	...over,
});
const control = (over: Partial<Control> = {}): Control => ({
	owner: "me",
	prefs: standard,
	model: null,
	location: here,
	batches: [],
	ideas: [],
	checked: 0,
	brief: "",
	since: 0,
	...over,
});
const config = { revision: 1, limit: 2, guide: "", notes: "" };
function project(over: Record<string, unknown> = {}) {
	return {
		thing: "board",
		workspace: "home",
		creating: new Set<string>(),
		active: async () => {},
		person: () => "me",
		prefs: cell(config),
		automation: cell<Control[]>([]),
		calendar: cell([]),
		vault: cell({ enabled: true, auto: true, entries: [], files: [] }),
		refs: cell([]),
		list: cell([]),
		history: cell<Runs>([]),
		verifyFolder: async () => {},
		validateWork: async () => {},
		inspect: async () => {
			throw forbidden("Session access is unavailable.");
		},
		pump: async () => null,
		...over,
	} as unknown as ProjectContext;
}
const ctx = {
	get: async () => {
		throw forbidden("Archived.");
	},
} as never;
const watched = (model: object | null = { provider: "p", model: "m" }) =>
	control({
		model: model as Control["model"],
		prefs: { ...standard, reports: true },
	});

it("cancels an assignment whose worker session is gone", async () => {
	const history = cell<Runs>([run("a"), run("b", { state: "Queued" })]);
	const { finish } = threadMethods(
		project({ history, prefs: cell({ ...config, limit: 1 }) }),
	);
	await finish({ request: "a", state: "Cancelled", report: "" }, ctx);
	assert.deepEqual(
		history.now.map((r) => r.state),
		["Cancelled", "Active"],
	);
	await assert.rejects(
		finish({ request: "b", state: "Reviewed", report: "Done" }, ctx),
	);
});

it("stops the remaining work when one worker session is gone", async () => {
	const history = cell<Runs>([run("a"), run("b", { baseline: -1 })]);
	const automation = cell([
		control({
			stop: { id: "s", requests: ["a", "b"], expires: Date.now() + 9000 },
		}),
	]);
	const { coordinate } = coordinatorMethods(
		project({
			history,
			automation,
			refs: cell([{ id: "a", session: "gone" }]),
		}),
	);
	await coordinate({ op: "Stop", id: "s" }, ctx);
	assert.ok(history.now.every((r) => r.state === "Cancelled"));
});

it("keeps an assignment active when its present worker cannot be stopped", async () => {
	const history = cell<Runs>([run("a")]);
	const { coordinate } = coordinatorMethods(
		project({
			history,
			refs: cell([{ id: "a", session: "worker" }]),
			automation: cell([
				control({
					stop: { id: "s", requests: ["a"], expires: Date.now() + 9000 },
				}),
			]),
		}),
	);
	const present = {
		get: async () => ({
			info: cell({ present: true, private: true, parent: "elsewhere" }).value,
		}),
	} as never;
	await assert.rejects(
		coordinate({ op: "Stop", id: "s" }, present),
		/access changed/,
	);
	assert.equal(history.now[0]?.state, "Active");
});

it("does not stop work while a worker is being sent its assignment", async () => {
	const history = cell<Runs>([run("a", { baseline: -1 })]);
	const creating = new Set([JSON.stringify(["board", "a"])]);
	const { coordinate } = coordinatorMethods(
		project({
			history,
			creating,
			automation: cell([
				control({
					stop: { id: "s", requests: ["a"], expires: Date.now() + 9000 },
				}),
			]),
		}),
	);
	await assert.rejects(coordinate({ op: "Stop", id: "s" }, ctx), /starting/);
	assert.equal(history.now[0]?.state, "Active");
	creating.clear();
	await coordinate({ op: "Stop", id: "s" }, ctx);
	assert.equal(history.now[0]?.state, "Cancelled");
	assert.equal(creating.size, 0);
});

it("keeps collecting reports after forty delivered assignments", async () => {
	const automation = cell([
		{
			...watched(),
			batches: Array.from({ length: 40 }, (_, i) => ({
				id: `manual-${i}`,
				at: i,
				model: null,
				revision: 1,
				location: here,
				note: "",
				state: "Delivered" as const,
				steps: [{ title: "Old", thread: `t${i}`, request: `r${i}`, after: [] }],
			})),
		},
	]);
	const { enqueue } = threadMethods(
		project({
			automation,
			list: cell([{ id: "a", title: "New", status: "Open" }]),
			refs: cell([{ id: "a", session: "s" }]),
		}),
	);
	await enqueue({ id: "a", request: "new", approved: true }, ctx);
	const batches = automation.now[0]?.batches ?? [];
	assert.equal(batches.at(-1)?.id, "manual-new");
	assert.ok(batches.length <= 11);
});

it("runs a one-time schedule now and keeps its planned run", async () => {
	const next = Date.now() + 86_400_000;
	const timer = {
		id: "t",
		owner: "me",
		plan: { name: "A", prompt: "B", interval: "Once", next, model: null },
		location: here,
		created: 0,
		last: 0,
		active: "",
		paused: false,
		status: "Scheduled",
	};
	const calendar = cell([timer]);
	const { editTask } = libraryMethods(project({ calendar }));
	await editTask({ op: "Run", id: "t" }, ctx);
	assert.equal(calendar.now[0]?.status, "Running");
	assert.equal(calendar.now[0]?.plan.next, next);
	calendar.update(() => [{ ...timer, plan: { ...timer.plan, next: 1 } }]);
	await editTask({ op: "Claim", id: "t" }, ctx);
	assert.equal(calendar.now[0]?.plan.next, 0);
});
