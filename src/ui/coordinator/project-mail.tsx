import { Button, IconButton, TextArea } from "@earendil-works/elanor-react";
import {
	CloseIcon,
	ErrorLine,
	useAction,
	useHeld,
	useThings,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";
import { useEffect, useRef, useState } from "react";
import { latestAnswer, projectRequest } from "../../core/answers.ts";
import { Choice, projectOptions } from "../choice.tsx";
import { Board, type Mail } from "../../../contract.ts";
import { workflowRequest } from "../../core/workflow.ts";
import { WorkflowPanel } from "../workflow-panel.tsx";
import type { SessionId } from "@earendil-works/pi-roam/v1";
import {
	AgentConversation,
	ROOT_MAIN,
	type SessionSummary,
} from "@earendil-works/pi-roam/v1/sessions";
import {
	firstOffered,
	useSessionModels,
} from "@earendil-works/pi-roam/v1/web/providers";
import { type Props, activity, none } from "../board-types.ts";
import { RepoReader, RemoteThreads } from "./remote.tsx";
import { useChatActions } from "./background.tsx";

export function ProjectMail({
	held,
	thing,
	workspace,
	session,
	view,
	change,
	notify,
}: Props & {
	session: SessionId;
	view: "messages" | "workflows" | null;
	change: (view: "messages" | "workflows" | null) => void;
	notify: (waiting: boolean) => void;
}) {
	const list = useThings(workspace);
	const rows =
		list.kind === "ready"
			? list.rows.filter((r) => r.kind === Board.name && r.thing !== thing)
			: [];
	const write = held.can.write;
	const act = useAction(held),
		check = useAction(held),
		sync = useAction(held);
	const open = view !== null;
	const [body, edit] = useState(""),
		[target, to] = useState(""),
		[mode, setMode] = useState<Mail["mode"] | "Repository" | "Manage threads">(
			"Message",
		),
		[mail, setMail] = useState<Mail[]>([]),
		[refresh, bump] = useState(0);
	const [permission, setPermission] = useState<{
		allowed: boolean;
		access: boolean;
		enabled: boolean;
	}>();
	const dest = rows.find((r) => r.thing === target);
	const [notice, tell] = useState("");
	const feed = useHeld(
		AgentConversation,
		{ session, conversation: ROOT_MAIN },
		none,
	);
	const read = feed.kind === "ready" ? feed.held.can.read : undefined;
	const visit = useWorkspace(session, activity);
	const answered =
		visit.kind === "ready"
			? (visit.held.data.activity.summary as SessionSummary | null)?.answeredAt
			: 0;
	const last = useRef(0);
	const draft = useRef(false);
	const names = JSON.stringify(rows.map((r) => [r.thing, r.name]));
	const workflows = view === "workflows";
	const [plan, propose] = useState<ReturnType<typeof workflowRequest>>();
	const offered = useSessionModels(workspace, "new");
	const nearest = useNearestDefaults(workspace);
	const fallback =
		nearest.kind === "ready"
			? (nearest.defaults?.model ??
				firstOffered(offered.kind === "ready" ? offered.rows : undefined))
			: null;
	const operations = useChatActions({ held, open });
	const suggest = useAction(held);
	useEffect(() => {
		if (
			!answered ||
			!read ||
			!write ||
			names === "[]" ||
			last.current === answered
		)
			return;
		void suggest.run(async (ctx) => {
			const answer = latestAnswer(
				(await read.entries({ limit: 12, order: "descending" }, ctx)).items,
			);
			const multi = workflowRequest(answer);
			if (multi && !draft.current) {
				last.current = answered;
				const key = `qp.workflow.${thing}.${answered}`;
				try {
					if (sessionStorage.getItem(key)) return;
					sessionStorage.setItem(key, "shown");
				} catch {}
				propose(multi);
				change("workflows");
				return;
			}
			const proposal = projectRequest(answer);
			last.current = answered;
			if (!proposal || draft.current) return;
			const key = `qp.proposal.${thing}.${answered}`;
			try {
				if (sessionStorage.getItem(key)) return;
				sessionStorage.setItem(key, "shown");
			} catch {}
			const matches = (JSON.parse(names) as string[][]).filter(
				(r) => r[1]?.toLowerCase() === proposal.name.toLowerCase(),
			);
			to(matches.length === 1 ? (matches[0]?.[0] ?? "") : "");
			edit(proposal.body);
			draft.current = true;
			change("messages");
			setMode("Message");
			tell(
				matches.length === 1
					? ""
					: "Choose the intended project before sending.",
			);
		});
	}, [answered, read, write, names, thing, suggest.run, change]);
	useEffect(() => {
		let live = true;
		setPermission(undefined);
		if (open && dest && write)
			void check.overlap(async (ctx) => {
				const p = await write.permission({ target: dest.thing }, ctx);
				if (live) setPermission(p);
			});
		return () => {
			live = false;
		};
	}, [
		open,
		dest?.thing,
		write,
		check.overlap,
		held.data.config.revision,
		refresh,
	]);
	const waiting = mail.filter((r) => r.status === "Waiting");
	useEffect(() => notify(waiting.length > 0), [notify, waiting.length]);
	const pendingIds = JSON.stringify(waiting.map((r) => r.request));
	useEffect(() => {
		if (!write) return;
		let live = true;
		const load = () =>
			sync.run(async (ctx) => {
				const rows = await write.inbox({}, ctx);
				if (live) setMail(rows);
			});
		void load();
		const ids = JSON.parse(pendingIds) as string[];
		if (!ids.length)
			return () => {
				live = false;
			};
		const timer = setInterval(() => {
			void load();
		}, 2200);
		return () => {
			live = false;
			clearInterval(timer);
		};
	}, [pendingIds, write, sync.run, refresh]);
	if (!write) return null;
	function submit(choice: "Allow once" | "Always allow" | "Send" | "Deny") {
		if (
			!dest ||
			!write ||
			!body.trim() ||
			mode === "Repository" ||
			mode === "Manage threads"
		)
			return;
		void act.run(async (ctx) => {
			await write.exchange(
				{
					target: dest.thing,
					mode,
					body: body.trim(),
					request: crypto.randomUUID(),
					choice,
				},
				ctx,
			);
			edit("");
			draft.current = false;
			tell(
				choice === "Deny"
					? "Denied. Nothing was sent."
					: mode === "Read context"
						? "Context delivered."
						: `Sent to ${dest.name}. Replies return here.`,
			);
			bump((x) => x + 1);
		});
	}
	const context = mode === "Read context";
	return (
		<div className="qp-mail">
			{operations.feedback}
			{open && (
				<div className="qp-mail-panel">
					<div className="qp-mail-head">
						<strong>{workflows ? "Workflows" : "Project messages"}</strong>
						<IconButton
							hierarchy="tertiary"
							density="compact"
							type="button"
							aria-label="Close project panel"
							onClick={() => change(null)}
						>
							<CloseIcon />
						</IconButton>
						<Button
							hierarchy="tertiary"
							density="compact"
							type="button"
							aria-pressed={workflows}
							onClick={() => change(workflows ? "messages" : "workflows")}
						>
							{workflows ? "Back to messages" : "Workflows"}
						</Button>
						{!workflows && !operations.installed && (
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={operations.installed}
								onClick={operations.install}
							>
								{operations.installed
									? "Chat actions enabled"
									: "Enable chat actions"}
							</Button>
						)}
					</div>
					{workflows ? (
						<WorkflowPanel
							held={held}
							workspace={workspace}
							rows={rows}
							model={fallback}
							proposal={plan}
							clear={() => propose(undefined)}
						/>
					) : (
						<>
							<div className="qp-mail-fields">
								<Choice
									label="Destination project"
									value={target}
									onPick={(next) => {
										to(next);
										tell("");
										setPermission(undefined);
									}}
									options={projectOptions(rows)}
								/>
								<Choice
									label="Project action"
									value={mode}
									onPick={(next) => {
										setMode(next as typeof mode);
										tell("");
									}}
									options={[
										"Message",
										"Hand off",
										"Read context",
										"Repository",
										"Manage threads",
									]}
								/>
							</div>
							{mode === "Repository" || mode === "Manage threads" ? (
								dest ? (
									mode === "Repository" ? (
										<RepoReader
											key={dest.thing}
											held={held}
											target={dest.thing}
										/>
									) : (
										<RemoteThreads
											key={dest.thing}
											held={held}
											target={dest.thing}
										/>
									)
								) : (
									<small>Choose a project.</small>
								)
							) : dest &&
								permission &&
								(context ? !permission.access : !permission.enabled) ? (
								<p>
									{context
										? "Enable access in the other project’s settings to read its context."
										: "Messaging is off. Enable it in both projects and reopen this panel."}
								</p>
							) : (
								<>
									<TextArea
										aria-label="Project message"
										rows={2}
										maxLength={3000}
										placeholder={
											context
												? "What should this coordinator check?"
												: "Ask a question or share a decision…"
										}
										value={body}
										onChange={(e) => {
											draft.current = !!e.target.value;
											edit(e.target.value);
											tell("");
										}}
									/>
									{dest && permission && body.trim() && (
										<>
											<small>
												{context
													? "Read instructions, notes, thread titles, reviewed reports, recent answer and up to four linked documents into this chat."
													: mode === "Hand off"
														? "Send this request for planning. The destination must approve any work."
														: permission.allowed
															? "Messaging is allowed between these projects."
															: "Allow this project to message " +
																dest.name +
																"? Always allow works in both directions."}
											</small>
											<div className="qp-line">
												{context || permission.allowed ? (
													<Button
														hierarchy="secondary"
														density="compact"
														type="button"
														disabled={act.pending}
														onClick={() => submit("Send")}
													>
														{context ? "Read project context" : "Send message"}
													</Button>
												) : (
													<>
														<Button
															hierarchy="secondary"
															density="compact"
															type="button"
															disabled={act.pending}
															onClick={() => submit("Allow once")}
														>
															Allow once
														</Button>
														<Button
															hierarchy="secondary"
															density="compact"
															type="button"
															disabled={act.pending}
															onClick={() => submit("Always allow")}
														>
															Always allow
														</Button>
														<Button
															hierarchy="secondary"
															density="compact"
															type="button"
															disabled={act.pending}
															onClick={() => submit("Deny")}
														>
															Deny
														</Button>
													</>
												)}
											</div>
										</>
									)}
								</>
							)}
							<output>{notice}</output>
							<ErrorLine text={act.error || check.error || sync.error} />
							{operations.settings}
							{[...mail].reverse().map((r) => (
								<details key={r.request}>
									<summary>
										{r.name} · {r.mode} · {r.status}
									</summary>
									<p>{r.body}</p>
									{r.reply && <p>{r.reply}</p>}
									{r.status === "Waiting" && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											onClick={() =>
												act.run(async (ctx) => {
													await write.collect(
														{ request: r.request, cancel: true },
														ctx,
													);
													bump((x) => x + 1);
												})
											}
										>
											Stop waiting
										</Button>
									)}
								</details>
							))}
						</>
					)}
				</div>
			)}
		</div>
	);
}
