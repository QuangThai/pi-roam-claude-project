import type { Threads } from "../../contract.ts";

export function projectActivity(
	threads: Threads,
	activity: ReadonlyMap<string, string> = new Map(),
) {
	if (activity.get("coordinator") === "needs-you") return "Waiting on you";
	let working = activity.get("coordinator") === "working";
	for (const thread of threads) {
		if (thread.archived || thread.status === "Resolved") continue;
		const state = activity.get(thread.id);
		if (state === "needs-you") return "Waiting on you";
		if (state === "working") working = true;
		else if (thread.status === "Waiting on you") return "Waiting on you";
		else if (thread.status === "Working") working = true;
	}
	return working ? "Working" : "";
}

export function activityDate(timestamp: number, now: number, fallback: string) {
	const minutes = Math.floor((now - timestamp) / 60_000);
	if (!timestamp || !Number.isFinite(minutes) || minutes < 0 || minutes >= 1440)
		return fallback;
	if (minutes === 0) return "Just now";
	return minutes < 60
		? `${minutes} min ago`
		: `${Math.floor(minutes / 60)} hr ago`;
}
