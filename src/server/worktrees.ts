import { type Context, invalid } from "@earendil-works/pi-roam/v1";
import {
	type ExecutionEnv,
	placedFolder,
} from "@earendil-works/pi-roam/v1/server";
import type { Tree } from "../../contract.ts";
export function cleanPath(path: string) {
	const normalized = path.replaceAll("\\", "/").replace(/\/+$/, "");
	return /^[a-z]:\//i.test(normalized)
		? normalized[0]?.toUpperCase() + normalized.slice(1)
		: normalized;
}
export function overlap(a: string[], b: string[]) {
	const paths = new Set(b);
	return a.filter((p) => paths.has(p));
}
// Compare changed ranges in base coordinates. Insertions share a boundary rather than a line.
export function overlappingHunks(a: string, b: string) {
	function spans(text: string) {
		return [...text.matchAll(/^@@ -(\d+)(?:,(\d+))? \+\d+(?:,\d+)? @@/gm)].map(
			(m) => {
				const n = Number(m[1]),
					count = Number(m[2] ?? 1);
				return count === 0
					? ([n * 2, n * 2] as const)
					: ([n * 2 - 1, (n + count - 1) * 2 - 1] as const);
			},
		);
	}
	const left = spans(a),
		right = spans(b);
	let j = 0;
	for (const [from, to] of left) {
		while (j < right.length && (right[j]?.[1] ?? Infinity) < from) j++;
		if ((right[j]?.[0] ?? Infinity) <= to) return true;
	}
	return false;
}
export function repositoryGit(env: ExecutionEnv, ctx: Context) {
	const flags = [
		"--no-optional-locks",
		"--literal-pathspecs",
		"-c",
		"core.hooksPath=/dev/null",
		"-c",
		"core.fsmonitor=false",
		"-c",
		"core.untrackedCache=false",
		"-c",
		"submodule.recurse=false",
		"-c",
		"maintenance.auto=false",
		"-c",
		"gc.auto=0",
		"-c",
		"color.ui=false",
	];
	const drivers = new Map<string, string[]>();
	async function command(
		cwd: string,
		args: string[],
		filters: string[],
		allowEmpty = false,
	) {
		let out = "",
			err = "",
			truncated = false;
		const result = await env.exec(
			["git", ...flags, ...filters, ...args],
			{
				cwd,
				timeout: 60000,
				env: {
					GIT_NO_LAZY_FETCH: "1",
					GIT_TERMINAL_PROMPT: "0",
					GIT_CONFIG_NOSYSTEM: "1",
					GIT_OPTIONAL_LOCKS: "0",
					GIT_PAGER: "cat",
					LC_ALL: "C",
				},
				onOutput: (text, _ctx, info) => {
					if (info.stream === "stderr") {
						err = (err + text).slice(0, 500);
						return;
					}
					if (out.length < 524288) out += text.slice(0, 524289 - out.length);
					else truncated = true;
				},
			},
			ctx,
		);
		if (!result.ok)
			throw invalid(
				"args",
				"Git unavailable or timed out. Check the linked machine and Git installation.",
			);
		if (
			(truncated || out.length > 524288) &&
			args[0] === "diff" &&
			args.includes("--patch") &&
			result.value.exitCode === 0
		)
			return out.slice(0, 524288);
		if (truncated || out.length > 524288)
			throw invalid(
				"args",
				"Git output exceeds the review limit. Inspect this checkout locally.",
			);
		if (
			result.value.exitCode !== 0 &&
			!(allowEmpty && result.value.exitCode === 1 && !err)
		)
			throw invalid(
				"args",
				`Git ${args[0]} failed. ${err.split("\n")[0] || "Check the repository and branch."}`,
			);
		return out;
	}
	async function git(folder: string, ...args: string[]) {
		let filters = drivers.get(folder);
		if (!filters) {
			const keys = await command(
				folder,
				["config", "--name-only", "--get-regexp", "^filter\\."],
				[],
				true,
			);
			const names = new Set(
				keys
					.split(/\r?\n/)
					.map((k) => /^filter\.(.+)\.[^.]+$/.exec(k)?.[1])
					.filter(Boolean),
			);
			filters = [...names].flatMap((n) => [
				"-c",
				`filter.${n}.required=false`,
				"-c",
				`filter.${n}.clean=`,
				"-c",
				`filter.${n}.smudge=`,
				"-c",
				`filter.${n}.process=`,
			]);
			drivers.set(folder, filters);
		}
		return command(folder, args, filters);
	}
	async function root(folder: string) {
		const where = await placedFolder(env, folder, ctx);
		if (!where.ok || cleanPath(where.value) !== cleanPath(folder))
			throw invalid("args", "The working folder moved.");
		const top = (await git(folder, "rev-parse", "--show-toplevel")).trimEnd();
		if (cleanPath(top) !== cleanPath(folder))
			throw invalid("args", "Link the Git repository root, not a subfolder.");
		const base = (
			await git(folder, "rev-parse", "--verify", "HEAD^{commit}")
		).trim();
		if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(base))
			throw invalid("args", "Commit the repository before enabling worktrees.");
		return base;
	}
	async function verify(t: Tree, strict = true) {
		const head = await root(t.folder);
		const branch = (
			await git(t.folder, "rev-parse", "--abbrev-ref", "HEAD")
		).trim();
		const common = async (folder: string) =>
			cleanPath(
				(
					await git(
						folder,
						"rev-parse",
						"--path-format=absolute",
						"--git-common-dir",
					)
				).trimEnd(),
			);
		if (
			branch !== t.branch ||
			(await common(t.folder)) !== (await common(t.source.folder))
		)
			throw invalid(
				"args",
				"The worktree branch or Git repository changed. Restore the original checkout.",
			);
		await git(t.folder, "merge-base", "--is-ancestor", t.base, "HEAD");
		if (strict && (await git(t.folder, "ls-files", "-u", "-z")))
			throw invalid(
				"args",
				"Resolve Git conflicts before dispatching more work.",
			);
		return head;
	}
	async function create(t: Tree) {
		const list = (
			await git(t.source.folder, "worktree", "list", "--porcelain", "-z")
		).split("\0");
		if (
			!list.some(
				(l) =>
					l.startsWith("worktree ") &&
					cleanPath(l.slice(9)) === cleanPath(t.folder),
			)
		) {
			await git(
				t.source.folder,
				"worktree",
				"add",
				"--no-track",
				"-b",
				t.branch,
				t.folder,
				t.base,
			);
		}
		await verify(t);
		const placed = await placedFolder(env, t.folder, ctx);
		if (!placed.ok) throw invalid("args", "Git checkout unavailable.");
		return placed.value;
	}
	async function changes(folder: string, base: string) {
		const tracked = await git(
			folder,
			"diff",
			"--no-ext-diff",
			"--no-textconv",
			"--no-renames",
			"--name-only",
			"-z",
			base,
			"--",
		);
		const extra = await git(
			folder,
			"ls-files",
			"--others",
			"--exclude-standard",
			"-z",
		);
		return [...new Set((tracked + extra).split("\0").filter(Boolean))].sort();
	}
	async function review(t: Tree, peers: Tree[]) {
		const head = await verify(t, false);
		const paths = await changes(t.folder, t.base);
		const conflicts = (
			await git(t.folder, "diff", "--name-only", "--diff-filter=U", "-z")
		)
			.split("\0")
			.filter(Boolean);
		const changed = new Set<string>(),
			lines = new Set<string>();
		const patch = (folder: string, path: string) =>
			git(
				folder,
				"diff",
				"--no-ext-diff",
				"--no-textconv",
				"--no-renames",
				"--unified=0",
				t.base,
				"--",
				path,
			);
		let budget = 16,
			partial = false;
		async function compare(folder: string, base: string, label: string) {
			const shared = overlap(paths, await changes(folder, base));
			for (const path of shared) {
				changed.add(path);
				if (base !== t.base || budget-- <= 0) {
					partial = true;
					continue;
				}
				try {
					const [a, b] = await Promise.all([
						patch(t.folder, path),
						patch(folder, path),
					]);
					if (overlappingHunks(a, b)) lines.add(`${path} · ${label}`);
					else if (!a.includes("@@ ") || !b.includes("@@ ")) partial = true;
				} catch {
					partial = true;
				}
			}
		}
		await compare(t.source.folder, t.base, "source");

		const others = peers.filter((p) => p.id !== t.id).reverse();
		let unavailable = Math.max(0, others.length - 12);
		for (const peer of others.slice(0, 12)) {
			if (peer.id === t.id) continue;
			try {
				await verify(peer, false);
				await compare(peer.folder, peer.base, peer.branch.slice(0, 16));
			} catch {
				unavailable++;
			}
		}
		const diff = await git(
			t.folder,
			"diff",
			"--no-ext-diff",
			"--no-textconv",
			"--stat",
			"--patch",
			t.base,
			"--",
		);
		return {
			head,
			paths,
			conflicts,
			overlaps: [...changed],
			lines: [...lines],
			partial,
			unavailable,
			diff: diff.slice(0, 48000),
			truncated: diff.length > 48000,
		};
	}
	return {
		root,
		create,
		review,
		verify,
		origin: async (folder: string) =>
			(await git(folder, "remote", "get-url", "origin")).trim(),
		branch: async (folder: string) =>
			(await git(folder, "rev-parse", "--abbrev-ref", "HEAD")).trim(),
	};
}
