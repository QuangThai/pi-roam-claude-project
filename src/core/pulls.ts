import type { Pull } from "../../contract.ts";
export function originRepo(url: string) {
	const match =
		/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([a-z0-9-]+\/[a-z0-9_.-]+?)\/?$/i.exec(
			url.trim(),
		);
	const key = match?.[1]?.replace(/\.git$/i, "");
	if (!key || /\/\.{1,2}$/.test(key)) return "";
	return key.toLowerCase();
}
export function pullNumber(value: string, repo: string) {
	const m =
		/^(?:https:\/\/github\.com\/([a-z0-9-]+\/[a-z0-9_.-]+)\/pull\/|#?)([1-9]\d{0,8})(?:\/(?:files|checks|commits)?)?$/i.exec(
			value.trim(),
		);
	return !m || (m[1] && m[1].toLowerCase() !== repo) ? 0 : Number(m[2]);
}
export function prLink(p: Pull) {
	return `https://github.com/${p.repo}/pull/${p.number}`;
}
export function pullGroup(p: Pull) {
	if (p.error) return "";
	if (p.state === "MERGED") return "Resolved";
	if (p.state !== "OPEN") return "Idle";
	if (
		p.ci === "FAILURE" ||
		p.ci === "ERROR" ||
		p.decision === "CHANGES_REQUESTED" ||
		p.mergeable === "CONFLICTING"
	)
		return "Waiting on you";
	if (p.queued || (p.auto && p.decision === "APPROVED")) return "Landing";
	if (p.draft) return "Open";
	return "Ready for review";
}
export const readable = (s: string) =>
	s
		.replaceAll("_", " ")
		.toLowerCase()
		.replace(/^./, (c) => c.toUpperCase());
export function safeCheck(url: string) {
	try {
		const u = new URL(url);
		if (
			u.protocol === "https:" &&
			u.hostname === "github.com" &&
			!u.username &&
			!u.password
		)
			return u.href;
	} catch {}
	return "";
}
export const pollInterval = 90000;
export type RawPR = {
	number: number;
	title: string;
	headRefOid: string;
	baseRefOid: string;
	headRefName: string;
	baseRefName: string;
	state: string;
	isDraft: boolean;
	isInMergeQueue: boolean;
	autoMergeRequest: unknown;
	reviewDecision: string | null;
	mergeable: string;
	changedFiles: number;
	additions: number;
	deletions: number;
	files: {
		nodes: { path: string; additions: number; deletions: number }[];
	} | null;
	reviews: { nodes: { author: { login: string } | null; state: string }[] };
	reviewThreads: {
		nodes: { isResolved: boolean }[];
		pageInfo: { hasNextPage: boolean };
	};
	commits: {
		nodes: {
			commit: {
				oid: string;
				statusCheckRollup: {
					state: string;
					contexts: {
						totalCount: number;
						nodes: {
							name?: string;
							context?: string;
							status?: string;
							conclusion?: string;
							state?: string;
							detailsUrl?: string;
							targetUrl?: string;
						}[];
					};
				} | null;
			};
		}[];
	};
};
export function snapshot(
	r: RawPR,
	identity: Pick<Pull, "repo" | "number" | "id" | "owner" | "location">,
	old: Pull | undefined,
	now: number,
): Pull {
	const commit = r.commits.nodes[0]?.commit;
	if (
		!commit ||
		commit.oid !== r.headRefOid ||
		r.number !== identity.number ||
		!r.baseRefOid
	)
		throw Error("The pull request changed. Refresh it.");
	const roll = commit.statusCheckRollup;
	return {
		...identity,
		title: r.title,
		head: r.headRefOid,
		base: r.baseRefOid,
		branch: r.headRefName,
		target: r.baseRefName,
		state: r.state,
		draft: r.isDraft,
		queued: r.isInMergeQueue,
		auto: !!r.autoMergeRequest,
		decision: r.reviewDecision || "NONE",
		mergeable: r.mergeable,
		ci: roll?.state ?? "NONE",
		checkCount: roll?.contexts.totalCount ?? 0,
		checks: (roll?.contexts.nodes ?? []).map((c) => ({
			name: c.name ?? c.context ?? "Check",
			state: c.conclusion || c.state || c.status || "UNKNOWN",
			url: safeCheck(c.detailsUrl || c.targetUrl || ""),
		})),
		files: (r.files?.nodes ?? []).map((f) => ({
			path: f.path,
			added: f.additions,
			removed: f.deletions,
		})),
		fileCount: r.changedFiles,
		added: r.additions,
		removed: r.deletions,
		reviews: r.reviews.nodes.map((n) => ({
			author: n.author?.login ?? "Deleted account",
			state: n.state,
		})),
		unresolved: r.reviewThreads.nodes.filter((n) => !n.isResolved).length,
		moreThreads: r.reviewThreads.pageInfo.hasNextPage,
		watch: r.state === "OPEN" && !!old?.watch,
		at: now,
		next: now + pollInterval,
		error: "",
		previous:
			old && old.head !== r.headRefOid ? old.head : (old?.previous ?? ""),
	};
}

export function orderedChecks(checks: Pull["checks"]) {
	const rank = (s: string) =>
		[
			"FAILURE",
			"ERROR",
			"TIMED_OUT",
			"CANCELLED",
			"ACTION_REQUIRED",
			"STARTUP_FAILURE",
		].includes(s)
			? 0
			: ["QUEUED", "PENDING", "IN_PROGRESS", "WAITING"].includes(s)
				? 1
				: 2;
	return [...checks].sort((a, b) => rank(a.state) - rank(b.state));
}
