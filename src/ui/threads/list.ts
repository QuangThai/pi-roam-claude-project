import type { Todo } from "../../../contract.ts";

export const groups = [
	"Waiting on you",
	"Failed",
	"Ready for review",
	"Reports received",
	"Working",
	"Landing",
	"Queued",
	"Stopped",
	"Idle",
	"Open",
	"Resolved",
];

type Row = {
	id: string;
	title: string;
	label: string;
	created?: number;
	updated?: number;
	pull?: { title: string; number: number };
};

const shortDate = new Intl.DateTimeFormat("en", {
	month: "short",
	day: "numeric",
});
export const dateOf = (t: Pick<Row, "created" | "updated">) =>
	t.updated || t.created;
const longDate = new Intl.DateTimeFormat("en", {
	year: "numeric",
	month: "short",
	day: "numeric",
});
export function dateLabel(n?: number, year = new Date().getFullYear()) {
	if (!n) return "Earlier";
	const date = new Date(n);
	if (!Number.isFinite(date.getTime())) return "Earlier";
	return (date.getFullYear() === year ? shortDate : longDate).format(date);
}

export function taskCounts(tasks: readonly Todo[]) {
	const counts = new Map<string, { total: number; done: number }>();
	for (const task of tasks) {
		if (!task.thread) continue;
		const count = counts.get(task.thread) ?? { total: 0, done: 0 };
		count.total++;
		if (task.state === "Done") count.done++;
		counts.set(task.thread, count);
	}
	return counts;
}

export function threadList<T extends Row>(
	annotated: readonly T[],
	{
		query,
		filter,
		sortBy,
		groupBy,
		groupOrder,
		pins,
	}: {
		query: string;
		filter: string;
		sortBy: string;
		groupBy: string;
		groupOrder: readonly string[];
		pins: readonly string[];
	},
) {
	const needle = query.trim().toLowerCase();
	const rows = annotated.filter(
		(t) =>
			(!filter || filter === t.label) &&
			(!needle ||
				[t.title, t.pull?.title, t.pull ? `#${t.pull.number}` : ""]
					.join(" ")
					.toLowerCase()
					.includes(needle)),
	);
	const ordered = rows
		.reverse()
		.sort((a, b) =>
			sortBy === "Name"
				? a.title.localeCompare(b.title)
				: sortBy === "Last activity"
					? (dateOf(b) ?? 0) - (dateOf(a) ?? 0)
					: (b.created ?? 0) - (a.created ?? 0),
		);

	const pinned = new Set(pins);
	const buckets = new Map<string, T[]>();
	// A pinned thread still establishes its date group's position.
	const labels = new Set<string>();
	const year = new Date().getFullYear();
	for (const row of ordered) {
		const label =
			groupBy === "None"
				? "All threads"
				: groupBy === "Date"
					? dateLabel(dateOf(row), year)
					: row.label;
		labels.add(label);
		const key = pinned.has(row.id) ? "Pinned" : label;
		const bucket = buckets.get(key);
		if (bucket) bucket.push(row);
		else buckets.set(key, [row]);
	}
	const headings = ["Pinned", ...(groupBy === "Status" ? groups : labels)];
	const rank = (name: string) => {
		const index = groupOrder.indexOf(name);
		return index < 0 ? groupOrder.length : index;
	};
	if (groupBy === "Status") headings.sort((a, b) => rank(a) - rank(b));

	const visibleGroups = headings.filter((name) => buckets.has(name));
	// Keyboard navigation must follow exactly the same order as the list.
	const sequence = visibleGroups.flatMap((name) => buckets.get(name) ?? []);
	return { headings, visibleGroups, buckets, sequence };
}
