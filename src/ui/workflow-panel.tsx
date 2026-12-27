import { Button, Input, TextArea } from "@earendil-works/elanor-react";
import type { ThingId } from "@earendil-works/pi-roam/v1";
import { ErrorLine, useAction, useLinks } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import { Choice, projectOptions } from "./choice.tsx";
import type { Timer, Workflow } from "../../contract.ts";
import type { Props } from "./board-types.ts";
import type { workflowRequest } from "../core/workflow.ts";

type Row = { target: string; title: string; after: number };
const blank = (): Row => ({ target: "", title: "", after: -1 });
export function WorkflowPanel({
	held,
	workspace,
	rows,
	model,
	proposal,
	clear,
}: Pick<Props, "held" | "workspace"> & {
	rows: { thing: ThingId; name: string }[];
	model: Timer["plan"]["model"];
	proposal: ReturnType<typeof workflowRequest>;
	clear: () => void;
}) {
	const write = held.can.write,
		action = useAction(held),
		sync = useAction(held),
		nav = useLinks();
	const [flows, set] = useState<Workflow[]>([]),
		[editing, edit] = useState(!!proposal),
		[title, rename] = useState(""),
		[confirm, ask] = useState("");
	const [jobs, change] = useState<Row[]>(
		() =>
			proposal?.map((p) => {
				const matches = rows.filter(
					(r) => r.name.toLowerCase() === p.name.toLowerCase(),
				);
				return {
					target: matches.length === 1 ? (matches[0]?.thing ?? "") : "",
					title: p.title,
					after: p.after,
				};
			}) ?? [blank()],
	);
	const live = flows.some((r) => r.state === "Running");
	useEffect(() => {
		if (!write) return;
		let on = true;
		const load = () =>
			sync.run(async (ctx) => {
				const data = await write.workflowList({}, ctx);
				if (on) set(data);
			});
		void load();
		const timer = live ? setInterval(() => void load(), 2500) : undefined;
		return () => {
			on = false;
			if (timer) clearInterval(timer);
		};
	}, [write, sync.run, live]);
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
			set(await write.workflowList({}, ctx));
			ask("");
			if (op === "Review") {
				clear();
				edit(false);
				rename("");
				change([blank()]);
			}
		});
	return (
		<section className="qp-flow" aria-label="Cross-project workflows">
			<div className="qp-line">
				{!editing && (
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						onClick={() => edit(true)}
					>
						New workflow
					</Button>
				)}
			</div>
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
					<div>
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
							onClick={() => {
								edit(false);
								clear();
								change([blank()]);
								rename("");
							}}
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
							</article>
						))}
						{f.note && <p>{f.note}</p>}
						{f.state === "Review" && (
							<>
								<small>
									Approving starts these workers under your account in each
									project. Each uses its own project context. Reports return
									here and the coordinator receives up to 2,000 characters per
									task. Review all destinations and shared excerpts.
								</small>
								<Button
									hierarchy="primary"
									density="compact"
									type="button"
									disabled={action.pending}
									onClick={() => send("Approve", f.id)}
								>
									Approve workflow
								</Button>
							</>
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
