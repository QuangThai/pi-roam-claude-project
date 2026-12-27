import { type Context, invalid } from "@earendil-works/pi-roam/v1";
import type { ExecutionEnv } from "@earendil-works/pi-roam/v1/server";
import type { RawPR } from "../core/pulls.ts";

const query = `query($owner:String!,$name:String!,$num:Int!){repository(owner:$owner,name:$name){pullRequest(number:$num){
number title state isDraft headRefOid baseRefOid headRefName baseRefName mergeable isInMergeQueue autoMergeRequest{enabledAt} reviewDecision changedFiles additions deletions
reviews(last:12){nodes{author{login} state}}
reviewThreads(first:100){nodes{isResolved} pageInfo{hasNextPage}}
files(first:50){nodes{path additions deletions}}
commits(last:1){nodes{commit{oid statusCheckRollup{state contexts(first:50){totalCount nodes{... on CheckRun{name status conclusion detailsUrl} ... on StatusContext{context state targetUrl}}}}}}}
}}}`;
export function github(
	env: ExecutionEnv,
	cwd: string,
	repo: string,
	ctx: Context,
) {
	const [owner, name] = repo.split("/");
	async function api(args: string[]) {
		let text = "",
			err = "",
			cut = false;
		const result = await env.exec(
			["gh", "api", "--hostname", "github.com", ...args],
			{
				cwd,
				timeout: 22000,
				env: {
					GH_PROMPT_DISABLED: "1",
					GH_NO_UPDATE_NOTIFIER: "1",
					GH_PAGER: "cat",
					NO_COLOR: "1",
				},
				onOutput: (chunk, _c, info) => {
					if (info.stream === "stderr") {
						err = (err + chunk).slice(0, 500);
						return;
					}
					if (text.length + chunk.length > 800000) cut = true;
					if (!cut) text += chunk;
				},
			},
			ctx,
		);
		if (!result.ok)
			throw invalid(
				"args",
				"GitHub CLI is unavailable or timed out. Check gh on the repository machine.",
			);
		if (cut)
			throw invalid(
				"args",
				"The GitHub response exceeds the review limit. Open the PR on GitHub.",
			);
		if (result.value.exitCode !== 0)
			throw invalid(
				"args",
				/rate limit/i.test(err)
					? "GitHub rate limit reached. Try again later."
					: /auth login|401/i.test(err)
						? "Sign in to GitHub CLI on the linked machine."
						: /404|not resolve/i.test(err)
							? "Pull request not found or inaccessible."
							: "GitHub request failed. Check the repository, CLI access and network.",
			);
		try {
			return JSON.parse(text);
		} catch {
			throw invalid("args", "GitHub returned an unreadable response.");
		}
	}
	async function read(number: number): Promise<RawPR> {
		const response = await api([
			"graphql",
			"-f",
			`query=${query}`,
			"-f",
			`owner=${owner}`,
			"-f",
			`name=${name}`,
			"-F",
			`num=${number}`,
		]);
		if (response.errors?.length || !response.data?.repository?.pullRequest)
			throw invalid(
				"args",
				"Pull request unavailable. Check your GitHub access.",
			);
		return response.data.repository.pullRequest;
	}
	async function find(branch: string) {
		if (!branch || branch === "HEAD")
			throw invalid("args", "Choose a branch or paste a PR link.");
		const prs = await api([
			"--method",
			"GET",
			`repos/${repo}/pulls?state=open&per_page=2&head=${encodeURIComponent(`${owner}:${branch}`)}`,
			"--jq",
			"[.[].number]",
		]);
		if (prs.length !== 1)
			throw invalid(
				"args",
				"No unique open PR for this branch. Paste its GitHub link instead.",
			);
		return Number(prs[0]);
	}
	async function patch(number: number, path: string, index: number) {
		const files = await api([
			"--method",
			"GET",
			`repos/${repo}/pulls/${number}/files?per_page=1&page=${index + 1}`,
		]);
		const file = files[0];
		if (!file || file.filename !== path)
			throw invalid("args", "The file list changed. Refresh the PR.");
		const raw = file.patch ?? "";
		return { patch: raw.slice(0, 16000), partial: !raw || raw.length > 16000 };
	}
	async function combined(number: number, count: number) {
		const rows = (await api([
			"--method",
			"GET",
			`repos/${repo}/pulls/${number}/files?per_page=12`,
		])) as { filename: string; patch?: string }[];
		const raw = rows
			.map((f) =>
				[
					`File ${JSON.stringify(f.filename)}`,
					f.patch || "[No textual patch supplied]",
				].join("\n"),
			)
			.join("\n\n");
		return {
			patch: raw.slice(0, 16000),
			partial:
				rows.length !== count ||
				rows.some((r) => !r.patch) ||
				raw.length > 16000,
		};
	}
	return { read, find, patch, combined };
}
