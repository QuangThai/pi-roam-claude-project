import { Button, Switch } from "@earendil-works/elanor-react";

import { ErrorLine, useAction, useMe } from "@earendil-works/pi-roam/v1/web";
import type { Control, Options, Timer } from "../../contract.ts";
import { conflict } from "../core/coordination.ts";
import type { Props } from "./board-types.ts";

const PreferenceSwitch = Switch.Root;

type Panel = Pick<Props, "held">;
export function Autonomy({
	value,
	change,
	control,
}: {
	value: Options;
	change: (v: Options) => void;
	control?: Control;
}) {
	const labels: Record<keyof Options, string> = {
		start: "Start new threads automatically",
		route: "Route named follow-ups automatically",
		reports: "Send batch reports to the coordinator",
		retry: "Retry failed workers once",
		learn: "Suggest project memory for review",
		profile: "Include repository overview in new assignments",
	};
	return (
		<>
			<h3>Coordinator</h3>
			<small>
				For your account in this project. Automatic work uses the selected
				worker model and working folder. Native permission requests still need
				your approval.
			</small>
			<fieldset className="qp-pref-list" aria-label="Coordinator automation">
				{(Object.keys(labels) as (keyof Options)[]).map((k) => (
					<label className="qp-rule" key={k}>
						{labels[k]}
						<PreferenceSwitch
							checked={value[k]}
							onCheckedChange={() => change({ ...value, [k]: !value[k] })}
						>
							<Switch.Thumb />
						</PreferenceSwitch>
					</label>
				))}
			</fieldset>
			{value.retry && (
				<small>
					Retrying may repeat partial work. Stopped threads are never retried.
				</small>
			)}
			{value.profile && (
				<small>
					Includes root names, package scripts, dependencies and excerpts from
					README.md and AGENTS.md. Refreshes every five minutes while active.
				</small>
			)}
			{value.profile && control?.brief && (
				<details>
					<summary>Repository overview</summary>
					<pre style={{ whiteSpace: "pre-wrap" }}>{control.brief}</pre>
				</details>
			)}
		</>
	);
}
export function useControl({ held }: Panel) {
	const me = useMe();
	return held.data.controls.find(
		(c) => me?.kind === "person" && c.owner === me.person,
	);
}
export function Batches({
	inline,
	held,
	model,
	open,
	show,
}: Panel & {
	inline: string;
	model: Timer["plan"]["model"];
	open: (id: string) => void;
	show: (name: string) => void;
}) {
	const c = useControl({ held }),
		w = held.can.write,
		a = useAction(held);
	if (!c || !w) return null;
	const rows = c.batches.filter(
		(b) =>
			b.state !== "Delivered" && !(b.id === inline && b.state === "Proposed"),
	);
	if (!c.stop && !rows.length && !c.draft && !c.ideas.length) return null;
	return (
		<section className="qp-batches" aria-label="Coordinator activity">
			{c.stop && (
				<div>
					<p>
						Stop {c.stop.requests.length} of your active or queued assignments?
						Future schedules stay enabled.
					</p>
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						disabled={a.pending}
						onClick={() =>
							a.run((ctx) =>
								w.coordinate({ op: "Stop", id: c.stop?.id ?? "expired" }, ctx),
							)
						}
					>
						Confirm stop
					</Button>
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						onClick={() =>
							a.run((ctx) => w.coordinate({ op: "Keep", id: "keep" }, ctx))
						}
					>
						Keep running
					</Button>
				</div>
			)}
			{c.draft && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={() => show("Scheduled tasks")}
				>
					Review schedule · {c.draft.name}
				</Button>
			)}
			{c.ideas.length > 0 && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={() => show("Memory")}
				>
					Review memory · {c.ideas.length}
				</Button>
			)}
			{rows.map((b) => (
				<details key={b.id} open={b.state !== "Running"}>
					<summary>
						{b.state} · {b.steps.length}{" "}
						{b.steps.length === 1 ? "task" : "tasks"}
					</summary>
					{b.steps.map((s, i) => {
						const thread = held.data.threads.find((t) => t.id === s.thread),
							run = held.data.runs.find((r) => r.request === s.request);
						return (
							<div key={s.request}>
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									disabled={!thread}
									onClick={() => open(s.thread)}
								>
									{i + 1}.{" "}
									{thread && thread.title !== s.title
										? `${thread.title} → `
										: ""}
									{s.title}
								</Button>
								<small>
									{run?.state ??
										(s.after.length
											? `After ${s.after.map((n) => n + 1).join(", ")}`
											: b.state)}
								</small>
							</div>
						);
					})}
					{b.note && <p>{b.note}</p>}
					{b.state === "Proposed" && (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={!model || a.pending}
							onClick={() =>
								a.run((ctx) =>
									w.coordinate({ op: "Approve", id: b.id, model }, ctx),
								)
							}
						>
							Approve and start
						</Button>
					)}
					{b.state !== "Running" && (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={a.pending}
							onClick={() =>
								a.run((ctx) => w.coordinate({ op: "Dismiss", id: b.id }, ctx))
							}
						>
							Dismiss
						</Button>
					)}
				</details>
			))}
			<ErrorLine text={a.error} />
		</section>
	);
}
export function Ideas({ held }: Panel) {
	const c = useControl({ held }),
		w = held.can.write,
		a = useAction(held);
	if (!w || !c?.ideas.length) return null;
	return (
		<div className="qp-batches">
			<h3>Suggested memory</h3>
			{c.ideas.map((i) => {
				const related = conflict(
					i.text,
					held.data.library.entries.map((e) => e.text),
				);
				return (
					<article key={i.id}>
						<small>{i.source}</small>
						<p>{i.text}</p>
						{related && <p>Compare with existing note · {related}</p>}
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={a.pending}
							onClick={() =>
								a.run(async (ctx) => {
									await w.editLibrary(
										{
											op: "Remember",
											id: i.id,
											text: i.text,
											source: i.source,
										},
										ctx,
									);
									await w.coordinate({ op: "Forget", id: i.id }, ctx);
								})
							}
						>
							Accept note
						</Button>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={a.pending}
							onClick={() =>
								a.run((ctx) => w.coordinate({ op: "Forget", id: i.id }, ctx))
							}
						>
							Dismiss
						</Button>
					</article>
				);
			})}
			<ErrorLine text={a.error} />
		</div>
	);
}
