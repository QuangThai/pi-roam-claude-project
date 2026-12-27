import { useMemo } from "react";
import { useWorkspace } from "@earendil-works/pi-roam/v1/web";
import type { SessionSummary } from "@earendil-works/pi-roam/v1/sessions";
import { pullGroup } from "../../core/pulls.ts";
import type { Props } from "../board-types.ts";
import { taskCounts } from "./list.ts";

const childFields = ["children"] as const;
export function useThreadOverview({
	held,
	workspace,
}: Pick<Props, "held" | "workspace">) {
	const parent = useWorkspace(workspace, childFields);
	const make = parent.kind === "ready" ? parent.held.can.make : undefined;
	const children =
		parent.kind === "ready" ? parent.held.data.children.rows : undefined;
	const { threads: all, links, runs, pulls: requests, todos } = held.data;
	const counts = useMemo(() => taskCounts(todos), [todos]);
	const threads = useMemo(() => all.filter((t) => !t.archived), [all]);
	const threadIds = useMemo(() => new Set(threads.map((t) => t.id)), [threads]);
	const sessions = useMemo(
		() => new Map(links.map((l) => [l.id, l.session])),
		[links],
	);
	const pulls = useMemo(
		() => new Map(requests.map((p) => [p.id, p])),
		[requests],
	);
	const latest = useMemo(() => new Map(runs.map((r) => [r.id, r])), [runs]);
	const targets = useMemo(() => {
		const activeIds = new Set(
			runs
				.filter((r) => r.state === "Active" && r.baseline >= 0)
				.map((r) => r.id),
		);
		return threads.filter(
			(t) => t.status !== "Resolved" && activeIds.has(t.id),
		);
	}, [runs, threads]);
	const { annotated, coordinatorAttention } = useMemo(() => {
		const presence = new Map(
			(children ?? []).map((child) => [child.workspace, child.presence]),
		);

		const annotated = threads.map((t) => {
			const bound = sessions.get(t.id);
			const child = bound ? presence.get(bound) : undefined;
			const activity = child?.kind === "present" ? child : undefined;
			const run = latest.get(t.id);
			const state = activity?.summary as SessionSummary | null;
			const pull = pulls.get(t.id);
			let label: string =
				t.status === "Report received" ? "Reports received" : t.status;
			if (activity?.attention === "needs-you") label = "Waiting on you";
			else if (state?.run === "busy" || activity?.attention === "working")
				label = "Working";
			else if (t.status !== "Resolved") {
				if (run?.state === "Queued") label = "Queued";
				else if (activity?.attention === "failed" || state?.run === "failed")
					label = "Failed";
				else if (state?.run === "stopped") label = "Stopped";
				else if (pull && t.status !== "Waiting on you" && pullGroup(pull))
					label = pullGroup(pull);
				else if (t.status === "Open" && state?.run === "idle") label = "Idle";
			}
			return {
				...t,
				pull,
				label,
				running: state?.run === "busy" || activity?.attention === "working",
				updated: activity?.touchedAt,
			};
		});

		const active = sessions.get("coordinator");
		return {
			annotated,
			coordinatorAttention: active ? presence.get(active) : undefined,
		};
	}, [children, threads, sessions, latest, pulls]);
	return {
		make,
		threads,
		threadIds,
		sessions,
		latest,
		targets,
		counts,
		annotated,
		coordinatorAttention,
	};
}
