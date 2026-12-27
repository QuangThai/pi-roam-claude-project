import assert from "node:assert/strict";
import { it } from "node:test";
import { threadList, taskCounts } from "../src/ui/threads/list.ts";

const options = {
	groupBy: "Status",
	sortBy: "Date created",
	pins: ["b"],
	groupOrder: ["Open", "Pinned"],
	query: "",
	filter: "",
};
const rows = [
	{ id: "a", title: "Atlas", label: "Open", created: 1 },
	{
		id: "b",
		title: "Beta",
		label: "Open",
		created: 2,
		pull: { number: 27, title: "Release notes" },
	},
	{ id: "c", title: "Cedar", label: "Working", created: 3 },
	{ id: "d", title: "Delta", label: "Open", created: 1 },
];
it("keeps keyboard navigation aligned with custom groups and pinned threads", () => {
	const view = threadList(rows, options);
	assert.deepEqual(view.visibleGroups, ["Open", "Pinned", "Working"]);
	assert.deepEqual(
		view.sequence.map((t) => t.id),
		["d", "a", "b", "c"],
	);
	assert.deepEqual(view.buckets.get("Pinned"), [rows[1]]);
	assert.deepEqual(
		rows.map((t) => t.id),
		["a", "b", "c", "d"],
	);
});
it("searches pull numbers and titles without bypassing status filters", () => {
	for (const query of [" #27 ", " RELeaSE ", "beta"]) {
		assert.deepEqual(threadList(rows, { ...options, query }).sequence, [
			rows[1],
		]);
		assert.deepEqual(
			threadList(rows, { ...options, query, filter: "Working" }).visibleGroups,
			[],
		);
	}
});
it("keeps date order when the first thread in a group is pinned", () => {
	const day = new Date(new Date().getFullYear(), 1, 12, 12).getTime();
	const result = threadList(
		[
			{ ...rows[0], created: day },
			{ ...rows[1], created: day - 86400000 },
			{ ...rows[2], created: day },
			{ ...rows[3], created: undefined },
		],
		{ ...options, groupBy: "Date", sortBy: "Name", pins: ["a"] },
	);
	assert.deepEqual(result.visibleGroups, [
		"Pinned",
		"Feb 12",
		"Feb 11",
		"Earlier",
	]);
	assert.deepEqual(
		result.sequence.map((r) => r.id),
		["a", "c", "b", "d"],
	);
});
it("sorts by activity, retaining reverse insertion order for ties", () => {
	const view = threadList([{ ...rows[0], updated: 4 }, ...rows.slice(1)], {
		...options,
		pins: [],
		groupBy: "None",
		sortBy: "Last activity",
	});
	assert.deepEqual(view.visibleGroups, ["All threads"]);
	assert.deepEqual(
		view.sequence.map((t) => t.id),
		["a", "c", "b", "d"],
	);
});
it("counts only thread tasks and separates completed items", () => {
	const counts = taskCounts([
		{ id: "1", title: "A", state: "Done" },
		{ id: "2", title: "B", thread: "b", state: "Pending" },
		{ id: "3", title: "C", thread: "b", state: "Done" },
	]);
	assert.deepEqual([...counts], [["b", { done: 1, total: 2 }]]);
});

it("separates the same local day in different years", () => {
	const year = new Date().getFullYear();
	const result = threadList(
		[
			{ ...rows[0], created: new Date(year - 1, 0, 10, 12).getTime() },
			{ ...rows[1], created: new Date(year, 0, 10, 12).getTime() },
		],
		{ ...options, pins: [], groupBy: "Date" },
	);
	assert.deepEqual(result.visibleGroups, ["Jan 10", `Jan 10, ${year - 1}`]);
	assert.deepEqual(
		result.sequence.map((t) => t.id),
		["b", "a"],
	);
});
