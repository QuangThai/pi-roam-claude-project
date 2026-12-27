import { Button, Input } from "@earendil-works/elanor-react";
import { ErrorLine, useAction, useMe } from "@earendil-works/pi-roam/v1/web";
import { useState } from "react";
import type { Pull } from "../../contract.ts";
import { orderedChecks, prLink, pullGroup, readable } from "../core/pulls.ts";
import type { Props } from "./board-types.ts";
export function PullPanel({ held, id }: Pick<Props, "held"> & { id: string }) {
	const me = useMe(),
		write = held.can.write,
		act = useAction(held);
	const [value, set] = useState("");
	const p = held.data.pulls.find((r) => r.id === id);
	if (!p && (!held.data.config.repository || !write)) return null;
	const owner = write && me?.kind === "person" && (!p || p.owner === me.person);
	const run = (
		op: "Link" | "Find" | "Refresh" | "Watch" | "Pause" | "Unlink",
	) =>
		write &&
		act.run(async (ctx) => {
			if (op === "Watch") {
				if (!held.data.links.some((l) => l.id === "coordinator"))
					throw Error("Start the coordinator before watching CI.");
				const status = await write.background({ command: "Attach" }, ctx);
				if (!status.enabled)
					throw Error("Resume background actions before watching CI.");
			}
			await write.pull({ id, op, value }, ctx);
			set("");
		});
	return (
		<details className="qp-pull">
			<summary>
				{p ? (
					<>
						<strong>PR #{p.number}</strong> ·{" "}
						{p.error ? "Stale" : p.draft ? "Draft" : readable(p.state)} · CI{" "}
						{p.ci === "NONE" ? "not reported" : readable(p.ci)}
						{p.watch ? " · Watching" : ""}
					</>
				) : (
					"Link pull request"
				)}
			</summary>
			<section>
				{!p ? (
					<>
						<small>
							Use the linked GitHub origin and the machine’s signed-in GitHub
							CLI. Project readers can see PR metadata and check names. Patches
							load only on request.
						</small>
						<Input
							type="text"
							maxLength={320}
							aria-label="Pull request URL or number"
							placeholder="GitHub PR URL or #123"
							value={value}
							onChange={(e) => set(e.target.value)}
						/>
						<div>
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={!value.trim() || act.pending}
								onClick={() => run("Link")}
							>
								Link PR
							</Button>
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={act.pending}
								onClick={() => run("Find")}
							>
								Find by branch
							</Button>
						</div>
					</>
				) : (
					<>
						<a target="_blank" rel="noreferrer" href={prLink(p)}>
							{p.repo} #{p.number} · {p.title} ↗
						</a>
						<code>
							{p.branch} → {p.target} · {p.head.slice(0, 8)}
						</code>
						<small>
							{p.error || pullGroup(p)} ·{" "}
							<time dateTime={new Date(p.at).toISOString()}>
								{new Date(p.at).toLocaleString("en")}
							</time>{" "}
							{p.watch
								? " · Checks every 90s while background actions run"
								: ""}
						</small>
						{p.previous && (
							<small>
								Updated from {p.previous.slice(0, 8)}. Review the latest
								revision.
							</small>
						)}
						{owner && (
							<div>
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									disabled={act.pending}
									onClick={() => run("Refresh")}
								>
									Refresh
								</Button>
								{p.state === "OPEN" && (
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={act.pending}
										onClick={() => run(p.watch ? "Pause" : "Watch")}
									>
										{p.watch ? "Pause CI" : "Watch CI"}
									</Button>
								)}
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									disabled={act.pending}
									onClick={() => run("Unlink")}
								>
									Unlink PR
								</Button>
							</div>
						)}
						<small>
							{p.queued
								? "In merge queue"
								: p.auto
									? "Auto-merge enabled"
									: readable(p.mergeable)}{" "}
							·{" "}
							{p.decision === "NONE"
								? "No review decision"
								: readable(p.decision)}{" "}
							· {p.unresolved}
							{p.moreThreads ? "+" : ""} unresolved
						</small>
						<details>
							<summary>
								Checks · {p.checkCount} ·{" "}
								{p.ci === "NONE" ? "not reported" : readable(p.ci)}
							</summary>
							{!p.checkCount && (
								<small>No check runs reported for this commit.</small>
							)}
							{orderedChecks(p.checks).map((c, i) => (
								<div className="qp-check" key={`${i}-${c.name}`}>
									{c.url ? (
										<a href={c.url} target="_blank" rel="noreferrer">
											{c.name}
										</a>
									) : (
										<span>{c.name}</span>
									)}
									<small data-state={c.state}>{readable(c.state)}</small>
								</div>
							))}
							{p.checkCount > p.checks.length && (
								<small>
									Showing the first {p.checks.length} checks. Open GitHub for
									the rest.
								</small>
							)}
						</details>
						<details>
							<summary>Recent reviews · {p.reviews.length}</summary>
							{p.reviews.length ? (
								p.reviews.map((r, i) => (
									<div className="qp-check" key={r.author + i}>
										<span>{r.author}</span>
										<small>{readable(r.state)}</small>
									</div>
								))
							) : (
								<small>No reviews yet.</small>
							)}
							<a
								href={`${prLink(p)}#discussion_bucket`}
								target="_blank"
								rel="noreferrer"
							>
								Read discussion on GitHub ↗
							</a>
						</details>
						{owner && (
							<Patch
								held={held}
								pr={p}
								key={p.repo + p.number + p.head + p.base}
							/>
						)}
					</>
				)}
				{act.pending && <small>Contacting GitHub…</small>}
				<ErrorLine text={act.error} />
			</section>
		</details>
	);
}
function Patch({ held, pr: p }: Pick<Props, "held"> & { pr: Pull }) {
	const action = useAction(held),
		w = held.can.write;
	const [view, select] = useState<{
			path: string;
			patch: string;
			partial: boolean;
		}>(),
		[sent, mark] = useState(false);
	const input = { id: p.id, head: p.head, base: p.base };
	return (
		<details className="qp-patch">
			<summary>
				Files changed · {p.fileCount} · +{p.added} −{p.removed}
			</summary>
			<Button
				hierarchy="secondary"
				density="compact"
				type="button"
				disabled={action.pending || !p.fileCount}
				onClick={() =>
					w &&
					action.run(async (ctx) => {
						select(undefined);
						mark(false);
						const result = await w.pullPatch({ ...input, path: "" }, ctx);
						select({ ...result, path: "" });
					})
				}
			>
				Preview PR diff
			</Button>
			{p.files.map((f) => (
				<Button
					hierarchy="tertiary"
					density="compact"
					type="button"
					className="qp-file-change"
					key={f.path}
					disabled={action.pending}
					aria-pressed={view?.path === f.path}
					onClick={() =>
						w &&
						action.run(async (ctx) => {
							select(undefined);
							mark(false);
							const result = await w.pullPatch({ ...input, path: f.path }, ctx);
							select({ ...result, path: f.path });
						})
					}
				>
					<span>{f.path}</span>
					<small>
						+{f.added} −{f.removed}
					</small>
				</Button>
			))}
			{p.files.length < p.fileCount && (
				<small>
					Showing {p.files.length} files. Open GitHub for all files.
				</small>
			)}
			{action.pending && <small>Checking revision…</small>}
			<ErrorLine text={action.error} />
			{view && (
				<article>
					<strong>{view.path || "Pull request diff"}</strong>
					{view.partial && (
						<small>
							Partial or unavailable patch. Check GitHub for full changes.
						</small>
					)}
					{view.patch && (
						<>
							<pre>
								{view.patch.split("\n").map((line, i) => (
									<span
										data-sign={line[0]}
										key={`${i}-${line.slice(0, 16)}`}
									>{`${line}\n`}</span>
								))}
							</pre>
							<small>
								Send this patch and CI status to the project coordinator for a
								review in chat. Nothing is posted to GitHub.
							</small>
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={
									sent ||
									action.pending ||
									!held.data.links.some((l) => l.id === "coordinator")
								}
								onClick={() =>
									w &&
									action.run(async (ctx) => {
										await w.pullPatch(
											{
												...input,
												path: view.path,
												send: true,
												expected: view.patch,
											},
											ctx,
										);
										mark(true);
									})
								}
							>
								{sent ? "Sent to coordinator" : "Review with coordinator"}
							</Button>
						</>
					)}
				</article>
			)}
		</details>
	);
}
