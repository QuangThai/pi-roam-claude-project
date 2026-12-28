import { Button, Checkbox, Input } from "@earendil-works/elanor-react";
import {
	AddIcon,
	ErrorLine,
	useAction,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect, useRef, useState } from "react";
import type { Todo } from "../../../contract.ts";
import type { SessionId } from "@earendil-works/pi-roam/v1";
import type { SessionSummary } from "@earendil-works/pi-roam/v1/sessions";
import { type Props, activity } from "../board-types.ts";
import { ToolButton } from "../components/tool-button.tsx";

const TaskCheckbox = Checkbox.Root;

export function Progress({ session }: { session: SessionId | undefined }) {
	if (!session) return null;
	return <SessionProgress session={session} />;
}
function SessionProgress({ session }: { session: SessionId }) {
	const hold = useWorkspace(session, activity);
	const summary =
		hold.kind === "ready"
			? (hold.held.data.activity.summary as SessionSummary | null)
			: null;
	return (
		<small data-run={hold.kind === "ready" ? summary?.run : undefined}>
			{hold.kind === "failed" ? "Disconnected" : (summary?.run ?? "Connecting")}
		</small>
	);
}
export function ThreadCount({
	count,
}: {
	count?: { done: number; total: number };
}) {
	return count ? (
		<small title="Completed tasks">
			{count.done}/{count.total}
		</small>
	) : null;
}
export function TaskList({
	held,
	thread,
}: {
	held: Props["held"];
	thread?: string;
}) {
	const all = held.data.todos.filter((t) => t.thread === thread);
	const done = all.filter((t) => t.state === "Done").length;
	const [expanded, expand] = useState(true);
	const [editing, edit] = useState<string | null>(null);
	const [removing, confirmRemove] = useState(false);
	const [draft, type] = useState("");
	const field = useRef<HTMLInputElement>(null);
	const write = held.can.write;
	const action = useAction(held);
	const label = thread ? "Thread tasks" : "Project tasks";
	const scope = thread ? { thread } : {};
	function begin(id: string, title: string) {
		confirmRemove(false);
		expand(true);
		edit(id);
		type(title);
	}
	const root = useRef<HTMLElement>(null);
	const edited = useRef<string | null>(null);
	useLayoutEffect(() => {
		if (editing !== null) {
			edited.current = editing;
			if (expanded) field.current?.focus();
			return;
		}
		if (edited.current === null) return;
		const row = Array.from(
			root.current?.querySelectorAll<HTMLElement>("[data-task]") ?? [],
		).find((n) => n.dataset.task === edited.current);
		edited.current = null;
		(
			row?.querySelector<HTMLElement>(".qp-task-actions button:last-child") ??
			root.current?.querySelector<HTMLElement>('[aria-label="Add task"]')
		)?.focus();
	}, [editing, expanded]);
	function change(task: Todo, state: Todo["state"]) {
		if (write)
			action.run((ctx) =>
				write.changeTodo({ ...scope, id: task.id, action: "Set", state }, ctx),
			);
	}
	if (!write && !all.length) return null;
	return (
		<section ref={root} className="qp-todos" aria-label={label}>
			<div className="qp-task-head">
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					aria-expanded={expanded && !!(all.length || editing !== null)}
					onClick={() => {
						if (!all.length && editing === null) begin("", "");
						else expand(!expanded);
					}}
				>
					<svg
						width="16"
						height="16"
						viewBox="0 0 16 16"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.4"
						aria-hidden="true"
					>
						<path d="m1 4 2 2 3-4M8 4h7M8 11h7" />
						<circle cx="3.5" cy="11" r="2.2" />
					</svg>
					{label}
					{!!all.length && (
						<small>
							{done}/{all.length}
						</small>
					)}
				</Button>
				{!!all.length && (
					<progress
						aria-label={`${label} completed`}
						value={done}
						max={all.length}
					/>
				)}
				{write && (
					<ToolButton
						hierarchy="tertiary"
						density="compact"
						type="button"
						disabled={editing !== null || action.pending}
						title="Add task"
						aria-label="Add task"
						onClick={() => begin("", "")}
					>
						<AddIcon />
					</ToolButton>
				)}
			</div>
			{expanded && (
				<div className="qp-task-body">
					{all.map((t) => (
						<div
							key={t.id}
							className="qp-task"
							data-task={t.id}
							data-state={t.state}
						>
							<TaskCheckbox
								checked={t.state === "Done"}
								aria-label={`Complete ${t.title}`}
								disabled={!write || action.pending}
								onCheckedChange={(checked) =>
									change(t, checked ? "Done" : "Pending")
								}
							>
								<Checkbox.Indicator />
							</TaskCheckbox>
							<span>{t.title}</span>
							{t.state === "Doing" && <small>In progress</small>}
							{write && (
								<div className="qp-task-actions">
									{t.state !== "Done" && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											disabled={action.pending}
											onClick={() =>
												change(t, t.state === "Doing" ? "Pending" : "Doing")
											}
										>
											{t.state === "Doing" ? "Pause" : "Begin"}
										</Button>
									)}
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={action.pending || editing !== null}
										onClick={() => begin(t.id, t.title)}
									>
										Edit
									</Button>
								</div>
							)}
						</div>
					))}
					{write && editing !== null && (
						<form
							onSubmit={(e) => {
								e.preventDefault();
								if (!draft.trim() || action.pending) return;
								action.run(async (ctx) => {
									await write.changeTodo(
										{
											...scope,
											id: editing || crypto.randomUUID(),
											action: editing ? "Rename" : "Add",
											title: draft.trim(),
										},
										ctx,
									);
									edit(null);
								});
							}}
							onKeyDown={(e) => {
								if (e.key !== "Escape") return;
								// The thread pane closes its details on Escape. Close only this editor.
								e.preventDefault();
								e.stopPropagation();
								edit(null);
							}}
						>
							<Input
								ref={field}
								aria-label="Task title"
								placeholder="What needs doing?"
								maxLength={240}
								value={draft}
								onChange={(e) => type(e.target.value)}
							/>
							{editing && (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									disabled={action.pending}
									onClick={() =>
										!removing
											? confirmRemove(true)
											: action.run(async (ctx) => {
													await write.changeTodo(
														{ ...scope, id: editing, action: "Remove" },
														ctx,
													);
													edit(null);
												})
									}
								>
									{removing ? "Confirm removal" : "Remove"}
								</Button>
							)}
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								onClick={() => edit(null)}
							>
								Cancel
							</Button>
							<Button
								hierarchy="primary"
								density="compact"
								type="submit"
								disabled={!draft.trim() || action.pending}
							>
								{editing ? "Save" : "Add"}
							</Button>
						</form>
					)}
				</div>
			)}
			<ErrorLine text={action.error} />
		</section>
	);
}
