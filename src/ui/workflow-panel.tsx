import { poll } from "./poll.ts";
import { Button, Input, TextArea } from "@earendil-works/elanor-react";
import type { ThingId } from "@earendil-works/pi-roam/v1";
import { ErrorLine, useAction, useLinks } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useLayoutEffect, useState } from "react";
import { Choice, projectOptions } from "./choice.tsx";
import type { Timer, Workflow } from "../../contract.ts";
import type { Props } from "./board-types.ts";
import { useDraft } from "./use-draft.ts";
import type { workflowRequest } from "../core/workflow.ts";

type Row = { target: string; title: string; after: number };
type Draft = { title: string; jobs: Row[] };
const blank = (): Row => ({ target: "", title: "", after: -1 });
const suggestion = (
	proposal: NonNullable<ReturnType<typeof workflowRequest>>,
	rows: { thing: ThingId; name: string }[],
): Draft => ({
	title: "",
	jobs: proposal.map((p) => {
		const matches = rows.filter(
			(r) => r.name.toLowerCase() === p.name.toLowerCase(),
		);
		return {
			target: matches.length === 1 ? (matches[0]?.thing ?? "") : "",
			title: p.title,
			after: p.after,
		};
	}),
});
export function WorkflowPanel({
	held,
	workspace,
	rows,
	model,
	proposal,
	clear,
	draftKey,
}: Pick<Props, "held" | "workspace"> & {
	rows: { thing: ThingId; name: string }[];
	model: Timer["plan"]["model"];
	proposal: ReturnType<typeof workflowRequest>;
	clear: () => void;
	draftKey: string;
}) {
	const write = held.can.write,
		action = useAction(held),
		sync = useAction(held),
		nav = useLinks();
	const [flows, set] = useState<Workflow[]>([]),
		[confirm, ask] = useState("");
	// A suggestion is shown first. An unfinished workflow stays saved behind "Continue draft".
	const [own, saveOwn] = useDraft<Draft | null>(draftKey, null),
		[suggested, offer] = useDraft<Draft | null>(
			draftKey && `${draftKey}.suggested`,
			null,
		),
		[resting, rest] = useState(false);
	useLayoutEffect(() => {
		if (!proposal) return;
		offer(suggestion(proposal, rows));
		clear();
	});
	const draft = suggested ?? (resting ? null : own);
	const editing = draft !== null;
	const { title, jobs } = draft ?? { title: "", jobs: [] };
	const save = (next: Draft) => {
		rest(false);
		if (suggested) offer(next);
		else saveOwn(next);
	};
	const finish = () => {
		rest(!!suggested);
		if (suggested) offer(null);
		else saveOwn(null);
	};
	const rename = (next: string) => save({ title: next, jobs });
	const change = (next: Row[]) => save({ title, jobs: next });
	const [revision, refresh] = useState(0);
	useEffect(() => {
		if (!write) return;
		return poll(
			() => sync.run((ctx) => write.workflowList({}, ctx)),
			(data) => {
				set(data);
				return data.some((r) => r.state === "Running") ? 2500 : 0;
			},
		);
	}, [write, sync.run, revision]);
	if (!write) return null;
	const patch = (i: number, part: Partial<Row>) =>
		change(jobs.map((j, n) => (n === i ? { ...j, ...part } : j)));
	const send = (op: "Review" | "Approve" | "Cancel" | "Resume", id: string) =>
		action.run(async (ctx) => {
			if (op === "Approve" || op === "Resume") {
				const status = await write.background({ command: "Attach" }, ctx);
				if (!status.enabled)
					throw Error("Resume background actions before starting a workflow.");
			}
			await write.workflowAction(
				{
					op,
					id,
					...(op === "Review"
						? {
								model,
								name:
									title.trim() ||
									jobs[0]?.title.trim().slice(0, 80) ||
									"Workflow",
								jobs: jobs.map((j) => ({ ...j, target: j.target as ThingId })),
							}
						: {}),
				},
				ctx,
			);
			refresh((n) => n + 1);
			ask("");
			if (op === "Review") {
				finish();
			}
		});
	return (
		<section className="qp-flow" aria-label="Cross-project workflows">
			{!editing && (
				<div className="qp-actions">
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						onClick={() => save(own ?? { title: "", jobs: [blank()] })}
					>
						{own ? "Continue draft" : "New workflow"}
					</Button>
				</div>
			)}
			{!editing && !flows.length && (
				<small>
					Assign work to other projects and bring their reports back here.
					Enable delegated work in each destination’s Environment settings.
				</small>
			)}
			{editing && (
				<>
					<Input
						aria-label="Workflow name"
						value={title}
						onChange={(e) => rename(e.target.value)}
						placeholder="Workflow name (optional)"
						maxLength={100}
					/>
					{jobs.map((j, i) => (
						<article key={`step-${i}`}>
							<div className="qp-line">
								<strong>Task {i + 1}</strong>
								{i > 0 && i === jobs.length - 1 && (
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() => change(jobs.slice(0, -1))}
									>
										Remove task
									</Button>
								)}
							</div>
							<Choice
								label={`Project for task ${i + 1}`}
								value={j.target}
								onPick={(next) => patch(i, { target: next })}
								options={projectOptions(rows)}
							/>
							<TextArea
								rows={2}
								maxLength={240}
								value={j.title}
								aria-label={`Assignment ${i + 1}`}
								placeholder="Describe one assignment"
								onChange={(e) => patch(i, { title: e.target.value })}
							/>
							{i > 0 && (
								<Choice
									label={`Dependency for task ${i + 1}`}
									value={String(j.after)}
									onPick={(next) => patch(i, { after: Number(next) })}
									options={[
										{ value: "-1", label: "Run independently" },
										...jobs.slice(0, i).map((_, n) => ({
											value: String(n),
											label: `After task ${n + 1} · share report excerpt`,
										})),
									]}
								/>
							)}
						</article>
					))}
					<div className="qp-actions">
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={jobs.length >= 6}
							onClick={() => change([...jobs, blank()])}
						>
							Add task
						</Button>
						<Button
							hierarchy="primary"
							density="compact"
							type="button"
							disabled={
								action.pending || jobs.some((j) => !j.target || !j.title.trim())
							}
							onClick={() => send("Review", crypto.randomUUID())}
						>
							Review workflow
						</Button>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={finish}
						>
							Cancel
						</Button>
					</div>
				</>
			)}
			<ErrorLine text={action.error || sync.error} />
			{!editing &&
				[...flows].reverse().map((f, i) => (
					<details key={f.id} open={i === 0}>
						<summary>
							{f.name} · {f.state}
						</summary>
						<small>
							Updated{" "}
							<time dateTime={new Date(f.updated).toISOString()}>
								{new Date(f.updated).toLocaleString("en")}
							</time>
						</small>
						{f.jobs.map((j, n) => (
							<article key={j.key}>
								<strong>
									{n + 1}. {j.name} · {j.status}
								</strong>
								<p>{j.title}</p>
								<small>
									{j.after < 0
										? "Independent"
										: `Receives up to 1,800 characters from task ${j.after + 1}`}{" "}
									· {j.model?.model} · {j.isolated ? "Git worktree · " : ""}
									{j.folder || "Private scratch folder"}
								</small>
								{j.result && (
									<>
										<p>{j.result}</p>
										<small>Checks · {j.checks}</small>
									</>
								)}
								<div className="qp-actions">
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() =>
											nav.open({ kind: "thing", workspace, thing: j.target })
										}
									>
										Open project
									</Button>
									{j.result && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											disabled={
												action.pending ||
												held.data.library.entries.some((e) => e.id === j.key)
											}
											onClick={() =>
												action.run((ctx) =>
													write.editLibrary(
														{
															op: "Remember",
															id: j.key,
															text: j.result.slice(0, 3000),
															source: `${j.name} · ${j.title}`.slice(0, 240),
														},
														ctx,
													),
												)
											}
										>
											{held.data.library.entries.some((e) => e.id === j.key)
												? "Saved to memory"
												: "Save report to memory"}
										</Button>
									)}
								</div>
							</article>
						))}
						{f.note && <p>{f.note}</p>}
						{f.state === "Review" && (
							<small>
								Approving starts these workers under your account in each
								project. Each uses its own project context. Reports return here
								and the coordinator receives up to 2,000 characters per task.
								Review all destinations and shared excerpts.
							</small>
						)}
						<div className="qp-actions">
							{f.state === "Review" && (
								<Button
									hierarchy="primary"
									density="compact"
									type="button"
									disabled={action.pending}
									onClick={() => send("Approve", f.id)}
								>
									Approve workflow
								</Button>
							)}
							{f.state === "Blocked" &&
								!f.jobs.some((j) => j.status === "Failed") && (
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={action.pending}
										onClick={() => send("Resume", f.id)}
									>
										Resume workflow
									</Button>
								)}
							{["Review", "Running", "Blocked"].includes(f.state) && (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									disabled={action.pending}
									onClick={() =>
										f.state === "Review" || confirm === f.id
											? send("Cancel", f.id)
											: ask(f.id)
									}
								>
									{f.state === "Review"
										? "Discard"
										: confirm === f.id
											? "Confirm cancellation"
											: "Cancel workflow"}
								</Button>
							)}
						</div>
						{confirm === f.id && (
							<small>
								Stops future dispatch and report collection. Already submitted
								workers may finish.
							</small>
						)}
					</details>
				))}
		</section>
	);
}
