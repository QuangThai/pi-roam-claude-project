import { readDraft, writeDraft } from "./drafts.ts";
import { useDiscard } from "./components/discard.tsx";
import { Button, Input, TextArea } from "@earendil-works/elanor-react";
import { ErrorLine, useAction, useMe } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import { useControl } from "./autonomy.tsx";
import { Choice } from "./choice.tsx";
import type { Timer } from "../../contract.ts";
import { upcoming } from "../core/library.ts";
import type { Props } from "./board-types.ts";

import { projectDate as date } from "./board-types.ts";
type Panel = Pick<Props, "held">;
function local(n: number) {
	const d = new Date(n);
	return new Date(n - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
export function Schedules({
	draftKey,
	held,
	model,
	open,
}: Panel & {
	draftKey: string;
	model: Timer["plan"]["model"];
	open: (id: string) => void;
}) {
	const write = held.can.write,
		act = useAction(held),
		me = useMe();
	const { timers, config, links } = held.data;
	const discard = useDiscard();
	const [saved] = useState(() =>
		readDraft<{ plan: Timer["plan"]; id: string } | null>(draftKey, null),
	);
	const [draft, set] = useState(saved?.plan),
		[id, edit] = useState(saved?.id ?? ""),
		[validate, check] = useState(false),
		[now, tick] = useState(Date.now),
		[remove, confirm] = useState("");
	const [zone, reportZone] = useState("");
	const read = held.can.read;
	const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	useEffect(() => {
		if (read)
			void act.run(async (ctx) => reportZone(await read.scheduleZone({}, ctx)));
	}, [read, act.run]);
	const firstRun =
		draft?.next && draft.interval === "Weekdays" && zone === localZone
			? upcoming(draft.next, draft.interval, draft.next - 1)
			: (draft?.next ?? 0);
	const [modified, mark] = useState(!!saved);
	const dirty =
		!!draft &&
		(modified ||
			!!id ||
			!!draft.name ||
			!!draft.prompt ||
			draft.interval !== "Once");
	useEffect(() => {
		writeDraft(draftKey, dirty ? { plan: draft, id } : undefined);
		if (!draft) {
			check(false);
			mark(false);
		}
	}, [draft, id, draftKey, dirty]);
	useEffect(() => {
		let timer: ReturnType<typeof setTimeout>;
		function refresh() {
			const time = Date.now();
			tick(time);
			if (firstRun > time)
				timer = setTimeout(refresh, Math.min(2147483647, firstRun - time + 10));
		}
		refresh();
		return () => clearTimeout(timer);
	}, [firstRun]);
	const due = firstRun > 0 && firstRun <= now;
	const suggestion = useControl({ held })?.draft;
	const ready = links.some((l) => l.id === "coordinator");
	return (
		<section
			className="qp-library qp-schedules"
			data-empty={!timers.length && !draft}
		>
			{!timers.length && !draft ? (
				<div className="qp-schedule-hint">
					<svg
						width="17"
						height="17"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.7"
						aria-hidden="true"
					>
						<circle cx="12" cy="12" r="9" />
						<path d="M12 6v6l4 2" />
					</svg>
					<strong>
						Schedule recurring work, like a morning digest or a weekly report.
					</strong>
				</div>
			) : (
				<h3>Scheduled tasks</h3>
			)}
			{(!!timers.length || draft) && (
				<small>
					Each run starts a new thread. Keep Pi Roam running with background
					actions enabled.
				</small>
			)}
			{(draft || timers.length > 0) && (
				<small className="qp-timezone">
					Times shown in {localZone}.
					{zone && zone !== localZone && (
						<> Repeats follow the server clock in {zone}.</>
					)}
				</small>
			)}
			{!ready && <p>Start the coordinator to schedule tasks.</p>}
			{write && suggestion && !draft && (
				<div>
					<p>
						{suggestion.name} · {suggestion.interval}
					</p>
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						onClick={() => {
							edit("");
							set({ ...suggestion, model });
						}}
					>
						Review schedule
					</Button>
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						onClick={() =>
							act.run((ctx) =>
								write.coordinate({ op: "Clear", id: "schedule" }, ctx),
							)
						}
					>
						Dismiss
					</Button>
				</div>
			)}
			{write && ready && !draft && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={() => {
						edit("");
						set({
							name: "",
							prompt: "",
							interval: "Once",
							next: Math.ceil((Date.now() + 300000) / 60000) * 60000,
							model,
						});
					}}
				>
					New schedule
				</Button>
			)}
			{draft && write && (
				<form
					noValidate
					onSubmit={(e) => {
						e.preventDefault();
						if (act.pending || !draft.model) return;
						check(true);
						const missing = !draft.name.trim()
							? "input"
							: !draft.prompt.trim()
								? "textarea"
								: !draft.next
									? 'input[type="datetime-local"]'
									: null;
						if (missing) {
							e.currentTarget.querySelector<HTMLElement>(missing)?.focus();
							return;
						}
						if (firstRun <= Date.now() && !due) {
							tick(Date.now());
							return;
						}
						act.run(async (ctx) => {
							const status = await write.background({ command: "Attach" }, ctx);
							if (!status.enabled)
								throw Error(
									"Resume background actions in Project messages first.",
								);
							await write.editTask(
								{
									op: id ? "Edit" : "Create",
									plan: draft,
									id: id || crypto.randomUUID(),
									revision: config.revision,
								},
								ctx,
							);
							writeDraft(draftKey);
							set(undefined);
							if (suggestion && suggestion.prompt === draft.prompt)
								await write.coordinate({ op: "Clear", id: "schedule" }, ctx);
						});
					}}
				>
					<h3>
						{id ? "Edit schedule" : "New schedule"}
						{dirty && <span className="qp-unsaved">Unsaved</span>}
					</h3>
					{discard.prompt}
					<label>
						Name
						<Input
							required
							maxLength={100}
							value={draft.name}
							aria-invalid={validate && !draft.name.trim()}
							aria-describedby={
								validate && !draft.name.trim() ? "qp-schedule-name" : undefined
							}
							onChange={(e) => set({ ...draft, name: e.target.value })}
						/>
						{validate && !draft.name.trim() && (
							<small
								className="qp-field-error"
								role="alert"
								id="qp-schedule-name"
							>
								Enter a schedule name.
							</small>
						)}
					</label>
					<label>
						Task instructions
						<TextArea
							rows={4}
							required
							maxLength={4000}
							value={draft.prompt}
							aria-invalid={validate && !draft.prompt.trim()}
							aria-describedby={
								validate && !draft.prompt.trim() ? "qp-prompt" : undefined
							}
							onChange={(e) => set({ ...draft, prompt: e.target.value })}
						/>
						{validate && !draft.prompt.trim() && (
							<small className="qp-field-error" role="alert" id="qp-prompt">
								Enter task instructions.
							</small>
						)}
					</label>
					<div className="qp-timing">
						<label>
							First run
							<input
								type="datetime-local"
								aria-invalid={validate && !draft.next}
								aria-describedby={
									validate && !draft.next ? "qp-next" : undefined
								}
								required
								value={draft.next ? local(draft.next) : ""}
								onChange={(e) => {
									mark(true);
									set({ ...draft, next: Date.parse(e.target.value) || 0 });
								}}
							/>
							{validate && !draft.next && (
								<small className="qp-field-error" role="alert" id="qp-next">
									Choose a valid date and time.
								</small>
							)}
						</label>
						<Choice
							caption="Repeat"
							label="Repeat"
							value={draft.interval}
							onPick={(next) =>
								set({
									...draft,
									interval: next as Timer["plan"]["interval"],
								})
							}
							options={["Once", "Daily", "Weekdays", "Weekly"]}
						/>
					</div>
					{firstRun > 0 && (
						<small role={due ? "alert" : undefined}>
							{due
								? "This time has passed. Approving will start a worker immediately."
								: firstRun !== draft.next
									? "Weekend start moved to Monday, "
									: "First run: "}
							{!due && date(firstRun)}
							{zone && zone !== localZone && (
								<>
									{" "}
									/{" "}
									{new Date(firstRun).toLocaleString("en", { timeZone: zone })}{" "}
									in {zone}
									{draft.interval === "Weekdays"
										? " (weekends move to Monday)"
										: ""}
								</>
							)}
						</small>
					)}
					<small>
						Approve automatic worker runs in{" "}
						{config.repository?.folder || "a new scratch folder"}. Past dates
						run immediately. Native tool permissions still apply.
					</small>
					{!draft.model && <p>Select a worker model in Project settings.</p>}
					<div>
						<Button
							hierarchy="primary"
							density="compact"
							type="submit"
							disabled={act.pending || !draft.model}
						>
							{due ? "Approve and run now" : "Approve schedule"}
						</Button>{" "}
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={act.pending}
							onClick={() => discard.dismiss(dirty, () => set(undefined))}
						>
							Cancel
						</Button>
					</div>
				</form>
			)}
			<ErrorLine text={act.error} />

			{[...timers].reverse().map((t) => {
				const command = (op: "Pause" | "Resume" | "Delete" | "Run") =>
					write && act.run((ctx) => write.editTask({ op, id: t.id }, ctx));
				return (
					<article key={t.id}>
						<strong>{t.plan.name}</strong>
						<small>
							{t.plan.interval} ·{" "}
							{t.active &&
							!t.paused &&
							held.data.threads.some(
								(thread) =>
									thread.id === t.active && thread.status === "Waiting on you",
							)
								? "Waiting on you"
								: t.status}
							{t.plan.next && !t.paused ? ` · Next ${date(t.plan.next)}` : ""}
						</small>
						{t.last > 0 && (
							<time dateTime={new Date(t.last).toISOString()}>
								Last run · {date(t.last)}
							</time>
						)}
						<details>
							<summary>Instructions</summary>
							<p>{t.plan.prompt}</p>
						</details>
						{[t.active || t.lastThread].map((thread) =>
							thread &&
							held.data.threads.some(
								(item) => item.id === thread && !item.archived,
							) ? (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									key={thread}
									onClick={() => open(thread)}
								>
									{t.active ? "Open thread" : "Open last thread"}
								</Button>
							) : null,
						)}
						{write &&
							me?.kind === "person" &&
							t.owner === me.person &&
							!t.active && (
								<div>
									{!!t.plan.next && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											disabled={act.pending}
											onClick={() => command(t.paused ? "Resume" : "Pause")}
										>
											{t.paused ? "Resume" : "Pause"}
										</Button>
									)}
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={act.pending}
										onClick={() => command("Run")}
									>
										Run now
									</Button>
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={!!draft}
										onClick={() => {
											edit(t.id);
											set({
												...t.plan,
												next: t.plan.next || Date.now() + 300000,
												model: t.plan.model ?? model,
											});
										}}
									>
										Edit
									</Button>
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={act.pending}
										onClick={() =>
											remove === t.id ? command("Delete") : confirm(t.id)
										}
									>
										{remove === t.id ? "Confirm delete" : "Delete"}
									</Button>
									{remove === t.id && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											onClick={() => confirm("")}
										>
											Cancel
										</Button>
									)}
								</div>
							)}
					</article>
				);
			})}
		</section>
	);
}
