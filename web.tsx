import { PlanReview } from "./src/ui/plan-review.tsx";
import {
	Button,
	Checkbox,
	IconButton,
	type IconButtonProps,
	Input,
	Modal,
	Search,
	Switch,
	Tabs,
	TextArea,
	Tooltip,
} from "@earendil-works/elanor-react";
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { CodingApp, Project } from "@earendil-works/pi-roam/v1/coding";
import {
	AddIcon,
	ArchiveIcon,
	appView,
	ChatBubbleIcon,
	CheckIcon,
	ChevronLeftIcon,
	CloseIcon,
	CloudIcon,
	DockToRightIcon,
	ErrorLine,
	FolderIcon,
	InboxIcon,
	MemoryIcon,
	Menu,
	MenuBookIcon,
	MoreHorizIcon,
	Popover,
	pageHold,
	SearchIcon,
	SettingsIcon,
	type ThingViewProps,
	thingPage,
	useAction,
	useMe,
	usePopup,
} from "@earendil-works/pi-roam/v1/web";
import {
	CodingRailRows,
	CodingRailSections,
} from "@earendil-works/pi-roam/v1/web/coding";
import {
	LocationPicker,
	useNearestDefaults,
} from "@earendil-works/pi-roam/v1/web/sessions";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { scanRepository } from "./src/core/actions.ts";
import { latestAnswer, projectRequest } from "./src/core/answers.ts";
import { Autonomy, Batches, useControl } from "./src/ui/autonomy.tsx";
import { Choice, projectOptions } from "./src/ui/choice.tsx";
import {
	type BackgroundStatus,
	Board,
	boardView,
	checks,
	type FilePage,
	type Mail,
	standard,
	statuses,
	type Threads,
	type Todo,
	type UsageRow,
} from "./contract.ts";
import { Files, Memory, Schedules } from "./src/ui/modules.tsx";
import { messages, projectPlugin } from "./plugin.ts";
import { PullPanel } from "./src/ui/pull-panel.tsx";
import { pullGroup } from "./src/core/pulls.ts";
import { emptyProof } from "./src/core/queue.ts";
import {
	CoordinatorRail,
	IconPicker,
	LibraryHost,
	ProjectIcon,
	ProjectsApp,
	browse,
	ProjectsPage,
	projectRequested,
	projectRow,
	projectScope,
	storeProject,
} from "./src/ui/rail.tsx";
import { WorktreeReview } from "./src/ui/review.tsx";
import { workflowRequest } from "./src/core/workflow.ts";
import { WorkflowPanel } from "./src/ui/workflow-panel.tsx";
import "./src/ui/board.css";

export default defineFacet((_host, self) => {
	pageHold(self, LibraryHost);
	appView(self, {
		id: ProjectsApp,
		title: messages.message("projects"),
		icon: ArchiveIcon,
		component: ProjectsPage,
	});
	self.contribute(CodingRailRows, [projectRow]);
	self.contribute(CodingRailSections, [
		{
			slot: "header",
			part: projectPlugin.id("coordinator"),
			order: 3,
			component: CoordinatorRail,
		},
	]);
	thingPage(self, Board, {
		title: messages.message("kind"),
		icon: FolderIcon,
		views: [
			{
				id: boardView,
				title: messages.message("view"),
				area: "main",
				component: (props: Props) => (
					<ProjectBoard key={props.thing} {...props} />
				),
				read: [
					"resources",
					"library",
					"timers",
					"controls",
					"worktrees",
					"pulls",
					"todos",
					"threads",
					"config",
					"links",
					"runs",
					"references",
					"folders",
					"archived",
				],
			},
		],
	});
	self.contribute(Translations, messages.translations);
});

import type { SessionId } from "@earendil-works/pi-roam/v1";
import { DocumentKind } from "@earendil-works/pi-roam/v1/markdown-documents";
import {
	AgentConversation,
	ROOT_MAIN,
	type SessionSummary,
	SessionWorkspace,
} from "@earendil-works/pi-roam/v1/sessions";
import {
	useNarrowViewport,
	createPortal,
	useHeld,
	useLinks,
	useThings,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";

import { Conversation } from "./src/ui/conversation.tsx";
import {
	firstOffered,
	ModelPicker,
	useSessionModels,
} from "@earendil-works/pi-roam/v1/web/providers";

const PreferenceSwitch = Switch.Root;
const TaskCheckbox = Checkbox.Root;

export type Props = ThingViewProps<
	typeof Board,
	[
		"resources",
		"library",
		"timers",
		"controls",
		"worktrees",
		"pulls",
		"todos",
		"threads",
		"config",
		"links",
		"runs",
		"references",
		"folders",
		"archived",
	]
>;
const activity = ["activity"] as const;
const none = [] as const;
function Progress({ session }: { session: SessionId | undefined }) {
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
// Pi Roam lists initially follow the tail. Restore an earlier reading position
// only inside this mounted session frame, after the host has rendered its entries.
function ThreadCount({ tasks, id }: { tasks: Todo[]; id: string }) {
	const list = tasks.filter((t) => t.thread === id);
	return list.length ? (
		<small title="Completed tasks">
			{list.filter((t) => t.state === "Done").length}/{list.length}
		</small>
	) : null;
}
function TaskList({ held, thread }: { held: Props["held"]; thread?: string }) {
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
	useLayoutEffect(() => {
		if (editing !== null && expanded) field.current?.focus();
	}, [editing, expanded]);
	function change(task: Todo, state: Todo["state"]) {
		if (write)
			action.run((ctx) =>
				write.changeTodo({ ...scope, id: task.id, action: "Set", state }, ctx),
			);
	}
	if (!write && !all.length) return null;
	return (
		<section className="qp-todos" aria-label={label}>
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
						<div key={t.id} className="qp-task" data-state={t.state}>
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
								if (e.key === "Escape") edit(null);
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

function UsageReport({
	held,
	assets = 0,
}: {
	held: Props["held"];
	assets?: number;
}) {
	const [rows, set] = useState<UsageRow[]>([]),
		[all, showAll] = useState(false),
		[updated, stamp] = useState(0);
	const [copied, copy] = useState("");
	const action = useAction(held);
	const read = held.can.read;
	const load = useCallback(() => {
		if (read)
			void action.run(async (ctx) => {
				set(await read.usage({}, ctx));
				stamp(Date.now());
				copy("");
			});
	}, [read, action.run]);
	useEffect(load, [load]);
	const { threads, runs, references, resources } = held.data;
	const metrics = [
		["Threads done", threads.filter((t) => t.status === "Resolved").length],
		["Artifacts", runs.filter((r) => r.report).length],
		["Files", assets + references.length],
	];
	const buckets = ["input", "output", "cacheWrite", "cacheRead"] as const;
	const labels = ["Input", "Output", "Cache write", "Cache read"];
	const colors = ["#5396da", "#df8651", "#40ac99", "#c39b32"];
	const sums = buckets.map((k) => rows.reduce((s, r) => s + r[k], 0));
	const total = sums.reduce((s, v) => s + v, 0);
	const available = rows.some((r) => r.available);
	const count = (r: UsageRow) => buckets.reduce((n, k) => n + r[k], 0);
	const number = (v: number) => v.toLocaleString("en");
	const name = (id: string) =>
		id === "coordinator"
			? "Coordinator"
			: (threads.find((t) => t.id === id)?.title ?? "Archived thread");
	async function report() {
		const lines = [
			...metrics.map((m) => m.join(": ")),
			...sums.map((s, i) => `${labels[i]}: ${number(s)}`),
			...rows.map(
				(r) =>
					`${name(r.id)} — ${r.available ? number(count(r)) : "Unavailable"}`,
			),
		];
		try {
			await navigator.clipboard.writeText(lines.join("\n"));
			copy("Copied");
		} catch {
			copy("Copy unavailable");
		}
	}
	return (
		<div className="qp-usage">
			<header>
				<strong>Activity</strong>
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={load}
					disabled={action.pending}
				>
					Refresh
				</Button>
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={report}
					disabled={action.pending}
				>
					{copied || "Copy report"}
				</Button>
			</header>
			<div className="qp-metrics">
				{metrics.map(([label, n]) => (
					<div key={label}>
						<strong>{n}</strong>
						{label}
					</div>
				))}
			</div>
			<header>
				<strong>Tokens</strong>
				<span>
					{action.pending
						? "Loading…"
						: available
							? number(total)
							: "No token data"}
				</span>
			</header>
			<div className="qp-ledger">
				{sums.map((v, i) => (
					<span
						key={labels[i]}
						style={{
							background: colors[i],
							width: `${total ? (100 * v) / total : 0}%`,
						}}
					/>
				))}
			</div>
			<div className="qp-legend">
				{sums.map((v, i) => (
					<span key={labels[i]}>
						<i style={{ background: colors[i] }} />
						{labels[i]} <b>{available ? number(v) : "—"}</b>
					</span>
				))}
			</div>
			<table>
				<thead>
					<tr>
						<th>Conversation</th>
						<th>Model</th>
						<th>Tokens</th>
						<th>Share</th>
					</tr>
				</thead>
				<tbody>
					{[...rows]
						.sort((a, b) => count(b) - count(a))
						.slice(0, all ? rows.length : 5)
						.map((r) => (
							<tr key={r.id}>
								<td>{name(r.id)}</td>
								<td>{r.model || "—"}</td>
								<td>{r.available ? number(count(r)) : "—"}</td>
								<td>
									{total && r.available
										? `${((100 * count(r)) / total).toFixed(1)}%`
										: "—"}
								</td>
							</tr>
						))}
				</tbody>
			</table>
			{rows.length > 5 && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={() => showAll(!all)}
				>
					{all ? "Show less" : "Show more"}
				</Button>
			)}
			<small>
				{updated > 0 && <>Updated {new Date(updated).toLocaleTimeString()}. </>}
				Recorded usage for accessible main conversations. Missing provider data
				is shown as —. {resources.length} external links are excluded from file
				counts.
			</small>
			<ErrorLine text={action.error} />
		</div>
	);
}
function ResourceLinks({
	sort,
	initial,
	held,
	query,
	adding,
	show,
}: {
	held: Props["held"];
	query: string;
	initial: "Link" | "Drive file" | "Drive folder";
	sort: string;
	adding: boolean;
	show: (on: boolean) => void;
}) {
	const write = held.can.write,
		act = useAction(held);
	const [title, name] = useState(""),
		[url, link] = useState("");
	const [kind, choose] = useState<"Link" | "Drive file" | "Drive folder">(
		initial,
	);
	const rows = held.data.resources
		.filter((r) => r.title.toLowerCase().includes(query.toLowerCase()))
		.sort(
			(a, b) =>
				Number(b.pinned) - Number(a.pinned) ||
				(sort === "Name"
					? a.title.localeCompare(b.title)
					: b.created - a.created),
		);
	return (
		<section className="qp-links">
			{(adding || rows.length > 0) && <strong>Links</strong>}
			{adding && write && (
				<form
					onSubmit={(e) => {
						e.preventDefault();
						if (!title.trim() || !url.trim() || act.pending) return;
						act.run(async (ctx) => {
							await write.resource(
								{
									change: "Add",
									id: crypto.randomUUID(),
									title,
									url: url.trim(),
									type: kind,
								},
								ctx,
							);
							link("");
							name("");
							show(false);
						});
					}}
				>
					<Choice
						label="Link type"
						value={kind}
						onPick={(next) => choose(next as typeof kind)}
						options={[
							{ value: "Drive file", label: "Google Drive file" },
							{ value: "Drive folder", label: "Google Drive folder" },
							{ value: "Link", label: "Web link" },
						]}
					/>
					<Input
						required
						maxLength={240}
						value={title}
						aria-label="Link name"
						placeholder="Name"
						onChange={(e) => name(e.target.value)}
					/>
					<Input
						required
						type="url"
						maxLength={2048}
						aria-label="Link URL"
						placeholder="https://…"
						value={url}
						onChange={(e) => link(e.target.value)}
					/>
					<small>
						Project members can see this URL. The original permissions still
						apply. Contents are not imported.
					</small>
					<Button
						hierarchy="primary"
						density="compact"
						type="submit"
						disabled={act.pending}
					>
						Add link
					</Button>
				</form>
			)}
			{rows.map((r) => (
				<div key={r.id}>
					<a href={r.url} target="_blank" rel="noopener noreferrer">
						{r.title}
						<small>{r.type}</small>
					</a>
					{write && (
						<>
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								onClick={() =>
									act.run((ctx) =>
										write.resource(
											{ id: r.id, change: r.pinned ? "Unpin" : "Pin" },
											ctx,
										),
									)
								}
							>
								{r.pinned ? "Unpin" : "Pin"}
							</Button>
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								onClick={() =>
									act.run((ctx) =>
										write.resource({ id: r.id, change: "Remove" }, ctx),
									)
								}
							>
								Unlink
							</Button>
						</>
					)}
				</div>
			))}
			<ErrorLine text={act.error} />
		</section>
	);
}
function BackgroundSettings({ held }: { held: Props["held"] }) {
	const write = held.can.write,
		action = useAction(held);
	const [state, set] = useState<BackgroundStatus>(),
		[asking, ask] = useState(false);
	const run = useCallback(
		(command: "Status" | "Pause" | "Resume") => {
			if (write)
				action.run(async (ctx) => {
					set(await write.background({ command }, ctx));
					ask(false);
				});
		},
		[write, action.run],
	);
	useEffect(() => {
		run("Status");
	}, [run]);
	return (
		<section className="qp-background">
			<h3>Background actions</h3>
			<small>
				Pausing stops your background actions on this Pi. Existing conversations
				and running workers stay active.
			</small>
			{state &&
				(asking ? (
					<div>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={action.pending}
							onClick={() => run("Pause")}
						>
							Confirm pause
						</Button>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() => ask(false)}
						>
							Cancel
						</Button>
					</div>
				) : (
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						disabled={action.pending}
						onClick={() => (state.enabled ? ask(true) : run("Resume"))}
					>
						{state.enabled
							? "Pause background actions"
							: "Resume background actions"}
					</Button>
				))}
			<ErrorLine text={action.error} />
		</section>
	);
}
function ProjectBoard(props: Props) {
	const { held, workspace, thing } = props;
	const { links, config } = held.data;
	const threads = held.data.threads.filter((t) => !t.archived);
	const navigate = useLinks();
	const write = held.can.write;
	const action = useAction(held);
	const parent = useWorkspace(workspace, ["children"] as const);
	const make = parent.kind === "ready" ? parent.held.can.make : undefined;
	const offered = useSessionModels(workspace, "new");
	const models = offered.kind === "ready" ? offered.rows : undefined;
	const nearest = useNearestDefaults(workspace);
	const defaultModel =
		nearest.kind === "ready"
			? (nearest.defaults?.model ?? firstOffered(models))
			: null;
	const [route, routeTo] = useState({ id: "", message: "", request: "" });
	const targets = threads.filter(
		(t) =>
			t.status !== "Resolved" &&
			held.data.runs.some(
				(r) => r.id === t.id && r.state === "Active" && r.baseline >= 0,
			),
	);
	const positions = useRef(new Map<SessionId, number>());
	const [draft, edit] = useState("");
	const [query, search] = useState("");
	const [filter, select] = useState("");
	const [initial] = useState(() => {
		const current = new URL(location.href);
		const navigation = performance.getEntriesByType?.("navigation")[0]?.name;
		const incoming = navigation ? new URL(navigation) : current;
		const requested =
			current.searchParams.get("projectThread") ??
			(incoming.pathname.replace(/^\/at\//, "/") === current.pathname
				? incoming.searchParams.get("projectThread")
				: null);
		return threads.find((t) => t.id === requested)?.id ?? "";
	});
	const [selected, pick] = useState(initial);
	const workerPane = useRef<HTMLElement>(null);
	const lastWorker = useRef("");
	const [rename, setRename] = useState<string | null>(null);
	useEffect(() => {
		if (selected) setRename(null);
	}, [selected]);
	const [copied, copyStatus] = useState("");
	function threadUrl() {
		const url = new URL(
			navigate.href(
				{ kind: "thing", workspace, thing },
				{ kind: "app", app: CodingApp },
			),
			location.href,
		);
		url.searchParams.set("projectThread", selected);
		return url.href;
	}

	const catalog = useThings(workspace);
	const narrow = useNarrowViewport();
	const [toolbar, bindToolbar] = useState<HTMLDivElement | null>(null);
	const [place, setPlace] = useState<HTMLElement | null>(null);
	useEffect(() => {
		// A hosted coding pane cannot register TitleBarTitle. Yield immediately to Pi's own title.
		const area = toolbar;
		const slot = document.querySelector<HTMLElement>(
			'[data-top-bar="row"] [data-title-bar-slot="title"]',
		);
		if (narrow || !area || !slot) {
			setPlace(null);
			return;
		}
		const sync = () => {
			const r = area.getBoundingClientRect();
			const vacant = Array.from(slot.children).every((child) =>
				child.classList.contains("qp-path"),
			);
			setPlace(r.width && vacant ? slot : null);
			if (r.width && vacant)
				slot.style.setProperty("--qp-start", `${Math.ceil(r.left + 12)}px`);
		};
		const size = new ResizeObserver(sync);
		size.observe(area);
		const native = new MutationObserver(sync);
		native.observe(slot, { childList: true });
		sync();
		return () => {
			size.disconnect();
			native.disconnect();
			slot.style.removeProperty("--qp-start");
		};
	}, [narrow, toolbar]);
	const projectName =
		catalog.kind === "ready"
			? catalog.rows.find((r) => r.thing === thing)?.name
			: "";
	const me = useMe();
	const storeKey = `qp.view.${thing}.${me?.kind === "person" ? me.person : ""}`;
	const [groupBy, group] = useState("Status"),
		[sortBy, sort] = useState("Date created"),
		[wide, expand] = useState(false);
	const [showTasks, showList] = useState(false);

	const [groupOrder, reorder] = useState<string[]>([]);
	const [submenu, openSub] = useState("");
	const [popup, pop] = useState("");

	const menuTrigger = useRef<HTMLButtonElement>(null);
	const artifactTrigger = useRef<HTMLButtonElement>(null);
	const dragging = useRef("");
	const [announcement, announce] = useState("");

	const [section, sectionTo] = useState("General");
	const settings = useRef<HTMLDivElement>(null);

	const returnTo = useRef<HTMLElement | null>(null);
	const overviewButton = useRef<HTMLButtonElement>(null);
	const [settingsOpen, setSettingsOpen] = useState(false);
	useLayoutEffect(() => {
		if (!settingsOpen) return;
		const nav = settings.current?.querySelector("nav");
		if (!nav) return;
		const reveal = () => {
			if (nav.scrollWidth > nav.clientWidth)
				nav
					.querySelector('[aria-pressed="true"]')
					?.scrollIntoView({ inline: "nearest", block: "nearest" });
		};
		reveal();
		const resize = new ResizeObserver(reveal);
		resize.observe(nav);
		return () => resize.disconnect();
	}, [section, settingsOpen]);
	function closeSettings() {
		setSettingsOpen(false);
		sectionTo("General");
		confirm(false);
	}
	function presentSettings() {
		returnTo.current =
			document.activeElement instanceof HTMLElement
				? document.activeElement
				: null;
		setSettingsOpen(true);
	}
	function hideOverview() {
		pick("");
		showOptions(false);
		toggle(false);
		expand(false);
		requestAnimationFrame(() => overviewButton.current?.focus());
	}

	const returnPosition = useRef(0);
	const closedGroups = useRef(new Set<string>());

	const reports = held.data.runs.filter(
		(r) =>
			r.report &&
			threads.some((t) => t.id === r.id) &&
			(!selected || r.id === selected),
	);
	const replies = useRef(
		new Map<string, { message: string; request: string }>(),
	);
	const [, refreshReply] = useState(0);
	const replyText = replies.current.get(selected)?.message ?? "";
	const [tab, open] = useState("Threads");
	const [scheduleOpen, showSchedule] = useState(false);
	const [visible, toggle] = useState(() => !!initial || innerWidth > 900);
	const [prefs, update] = useState(config);
	const control = useControl({ held });
	const [inlinePlan, setInlinePlan] = useState("");
	const delegatedBy = control?.batches.find(
		(b) => b.delegation && b.steps.some((s) => s.thread === selected),
	)?.delegation;
	const [automationPrefs, adjust] = useState(control?.prefs ?? standard);
	const [rules, setRules] = useState(() => {
		try {
			const saved = JSON.parse(
				localStorage.getItem(`${storeKey}.alerts`) ?? "{}",
			);
			return {
				enabled: saved.enabled ?? config.alerts,
				coordinator: saved.coordinator ?? true,
				threads: saved.threads ?? "All activity",
			};
		} catch {
			return {
				enabled: config.alerts,
				coordinator: true,
				threads: "All activity",
			};
		}
	});
	const settingsBase = useRef({
		prefs: config,
		automation: control?.prefs ?? standard,
	});
	const [ruleDraft, changeRules] = useState(rules);
	const [confirmArchive, confirm] = useState(false);
	const [notice, notify] = useState("");
	const busy = useRef(false);
	const [reviewPlan, setReviewPlan] = useState(false);

	const batchIds = useRef(new Map<string, string>());
	function taskId(title: string, batch: boolean) {
		const key = title.trim();
		const pending = batch
			? threads.find(
					(t) =>
						t.title === key &&
						t.status === "Open" &&
						!links.some((l) => l.id === t.id),
				)
			: undefined;
		const id = batchIds.current.get(key) ?? pending?.id ?? crypto.randomUUID();
		batchIds.current.set(key, id);
		return id;
	}
	const current = threads.find((t) => t.id === selected);
	const resolved = current?.status === "Resolved";
	const projectActions = usePopup(),
		newTab = usePopup(),
		viewOptions = usePopup();
	const localProject = projectScope(
		workspace,
		me?.kind === "person" ? me.person : "",
	);
	useEffect(() => {
		if (me?.kind !== "person") return;
		try {
			storeProject(`${localProject}.unread.${thing}`, "0");
			storeProject(`${localProject}.seen.${thing}`, String(Date.now()));
		} catch {}
	}, [localProject, thing, me?.kind]);
	function flagged(key: string) {
		try {
			return localStorage.getItem(`${localProject}.${key}.${thing}`) === "1";
		} catch {
			return false;
		}
	}
	function toggleFlag(key: string) {
		try {
			storeProject(`${localProject}.${key}.${thing}`, flagged(key) ? "0" : "1");
		} catch {
			notify("Could not save the project preference.");
		}
		projectActions.onOpenChange(false);
	}
	const [nativeTools, showNative] = useState(false);
	const [pins, pin] = useState<string[]>(() => {
		try {
			const data = JSON.parse(localStorage.getItem(`${storeKey}.pins`) ?? "[]");
			return Array.isArray(data) ? data : [];
		} catch {
			return [];
		}
	});
	const overviewTab = ["Context", "Memory", "Scheduled tasks"].includes(tab)
		? tab
		: "Threads";
	const tabStrip = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const strip = tabStrip.current;
		if (!strip || !visible) return;
		function reveal() {
			if (!strip) return;
			const current = strip.querySelector<HTMLElement>(
				'[aria-selected="true"]',
			);
			if (!current) return;
			const view = strip.getBoundingClientRect(),
				item = current.getBoundingClientRect();
			if (item.right > view.right) strip.scrollLeft += item.right - view.right;
			else if (item.left < view.left) strip.scrollLeft -= view.left - item.left;
		}
		reveal();
		const resize = new ResizeObserver(reveal);
		resize.observe(strip);
		return () => resize.disconnect();
	}, [overviewTab, visible, scheduleOpen]);
	const tabMenu = useRef<HTMLButtonElement>(null);
	const viewList = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!viewOptions.open) openSub("");
	}, [viewOptions.open]);
	function drill(label: string) {
		openSub(label);
		requestAnimationFrame(() =>
			viewList.current
				?.querySelector<HTMLElement>(
					'[role="menuitem"]:not([aria-disabled="true"])',
				)
				?.focus(),
		);
	}
	const [options, showOptions] = useState(false);
	const session = (id: string) => links.find((l) => l.id === id)?.session;
	const [mailView, setMailView] = useState<"messages" | "workflows" | null>(
		null,
	);
	const [awaiting, setAwaiting] = useState(false);
	const active = session("coordinator"),
		worker = session(selected);
	const overview = useRef<HTMLElement>(null);
	useEffect(() => {
		const key = `qp.open.${thing}`;
		function visit(target: string) {
			settingsBase.current = {
				prefs: config,
				automation: control?.prefs ?? standard,
			};
			update(config);
			adjust(control?.prefs ?? standard);
			changeRules(rules);
			sectionTo(target === "Notifications" ? target : "General");
			confirm(target === "Archive");
			presentSettings();
			requestAnimationFrame(() => {
				if (target === "Archive")
					settings.current
						?.querySelector(".qp-archive-action")
						?.scrollIntoView({ block: "center" });
				else settings.current?.querySelector("form")?.scrollTo(0, 0);
			});
		}
		function requested(event: Event) {
			const { detail } = event as CustomEvent<{
				thing: string;
				target: string;
			}>;
			if (detail.thing !== thing) return;
			event.preventDefault();
			visit(detail.target);
		}
		window.addEventListener(projectRequested, requested);
		try {
			const target = sessionStorage.getItem(key);
			if (target) {
				sessionStorage.removeItem(key);
				visit(target);
			}
		} catch {}
		return () => window.removeEventListener(projectRequested, requested);
	}, [thing, config, control?.prefs, rules]);
	const display = (name: string) => {
		pop("");
		showOptions(false);
		if (name === "Settings") {
			settingsBase.current = {
				prefs: config,
				automation: control?.prefs ?? standard,
			};
			update(config);
			adjust(control?.prefs ?? standard);
			changeRules(rules);
			confirm(false);
			sectionTo("General");
			presentSettings();
			settings.current?.querySelector("form")?.scrollTo(0, 0);
			return;
		}
		if (tab === "Threads" && !selected && name !== "Threads")
			returnPosition.current = overview.current?.scrollTop ?? 0;
		if (tab !== name || selected) {
			if (overview.current) overview.current.scrollTop = 0;
			confirm(false);
		}
		if (name === "Scheduled tasks") showSchedule(true);
		open(name);
		pick("");
		toggle(true);
	};
	const groups = [
		"Waiting on you",
		"Failed",
		"Ready for review",
		"Working",
		"Landing",
		"Queued",
		"Stopped",
		"Idle",
		"Open",
		"Resolved",
	];
	const presence = new Map(
		(parent.kind === "ready" ? parent.held.data.children.rows : []).map(
			(child) => [child.workspace, child.presence],
		),
	);
	const latest = new Map(held.data.runs.map((run) => [run.id, run]));
	const annotated = threads.map((t) => {
		const bound = session(t.id);
		const child = bound ? presence.get(bound) : undefined;
		const activity = child?.kind === "present" ? child : undefined;
		const run = latest.get(t.id);
		const state = activity?.summary as SessionSummary | null;
		const pull = held.data.pulls.find((p) => p.id === t.id);
		let label: string = t.status;
		if (activity?.attention === "needs-you") label = "Waiting on you";
		else if (state?.run === "busy" || activity?.attention === "working")
			label = "Working";
		else if (t.status !== "Resolved") {
			if (run?.state === "Queued") label = "Queued";
			else if (activity?.attention === "failed" || state?.run === "failed")
				label = "Failed";
			else if (state?.run === "stopped") label = "Stopped";
			else if (pull && t.status !== "Waiting on you" && pullGroup(pull))
				label = pullGroup(pull);
			else if (t.status === "Open" && state?.run === "idle") label = "Idle";
		}
		return {
			...t,
			pull,
			label,
			running: state?.run === "busy" || activity?.attention === "working",
			updated: activity?.touchedAt,
		};
	});
	const coordinatorAttention = active ? presence.get(active) : undefined;
	const alerts = rules.enabled
		? Number(
				rules.coordinator &&
					coordinatorAttention?.kind === "present" &&
					["needs-you", "failed"].includes(
						coordinatorAttention.attention ?? "",
					),
			) +
			(rules.threads === "Off"
				? 0
				: annotated.filter(
						(t) =>
							["Waiting on you", "Failed"].includes(t.label) ||
							(rules.threads === "All activity" &&
								t.label === "Ready for review"),
					).length)
		: 0;
	useEffect(() => {
		try {
			const v = JSON.parse(localStorage.getItem(storeKey) ?? "{}");

			showList(v.tasks === true);
			if (Array.isArray(v.order))
				reorder(v.order.filter((name: unknown) => typeof name === "string"));
			if (["Status", "Date", "None"].includes(v.group)) group(v.group);
			if (["Last activity", "Name", "Date created"].includes(v.sort))
				sort(v.sort);
		} catch {}
	}, [storeKey]);
	function view(
		g: string,
		b: string,

		tasks = showTasks,
		order = groupOrder,
	) {
		showList(tasks);
		reorder(order);
		group(g);
		sort(b);
		try {
			localStorage.setItem(
				storeKey,
				JSON.stringify({ group: g, sort: b, tasks, order }),
			);
		} catch {}
	}
	useLayoutEffect(() => {
		if (tab !== "Threads") return;
		if (!selected && overview.current) {
			overview.current.scrollTop = returnPosition.current;
			if (lastWorker.current) {
				const rows =
					overview.current.querySelectorAll<HTMLButtonElement>(".qp-item");
				Array.from(rows)
					.find((r) => r.dataset.thread === lastWorker.current)
					?.focus({ preventScroll: true });
			}
		} else
			workerPane.current
				?.querySelector<HTMLButtonElement>(".qp-worker-head button")
				?.focus({ preventScroll: true });
		lastWorker.current = selected;
	}, [selected, tab]);
	const rows = annotated.filter(
		(t) =>
			[t.title, t.pull?.title, t.pull ? `#${t.pull.number}` : ""]
				.join(" ")
				.toLowerCase()
				.includes(query.trim().toLowerCase()) &&
			(!filter || filter === t.label),
	);
	const dateOf = (t: (typeof rows)[number]) => t.updated || t.created;
	const dateLabel = (n?: number) =>
		n
			? new Date(n).toLocaleDateString("en", { month: "short", day: "numeric" })
			: "Earlier";
	const ordered = [...rows]
		.reverse()
		.sort((a, b) =>
			sortBy === "Name"
				? a.title.localeCompare(b.title)
				: sortBy === "Last activity"
					? (dateOf(b) ?? 0) - (dateOf(a) ?? 0)
					: (b.created ?? 0) - (a.created ?? 0),
		);
	const groupOf = (t: (typeof rows)[number]) =>
		groupBy === "None"
			? "All threads"
			: groupBy === "Date"
				? dateLabel(dateOf(t))
				: t.label;
	const headings = [
		"Pinned",
		...(groupBy === "Status" ? groups : [...new Set(ordered.map(groupOf))]),
	];
	const rank = (name: string) => {
		const index = groupOrder.indexOf(name);
		return index < 0 ? groupOrder.length : index;
	};
	if (groupBy === "Status") headings.sort((a, b) => rank(a) - rank(b));
	const visibleGroups = headings.filter((name) =>
		ordered.some((t) => (pins.includes(t.id) ? "Pinned" : groupOf(t)) === name),
	);
	function moveGroup(name: string, to: string) {
		if (
			groupBy !== "Status" ||
			name === to ||
			!visibleGroups.includes(name) ||
			!visibleGroups.includes(to)
		)
			return;
		const next = [...headings];
		const from = next.indexOf(name),
			end = next.indexOf(to);
		next.splice(from, 1);
		next.splice(end, 0, name);
		view(groupBy, sortBy, showTasks, next);
		announce([name, "moved", from < end ? "below" : "above", to].join(" "));
	}
	const sequence = headings.flatMap((name) =>
		ordered.filter(
			(t) => (pins.includes(t.id) ? "Pinned" : groupOf(t)) === name,
		),
	);
	const position = sequence.findIndex((t) => t.id === selected);
	function jump(step: number) {
		pop("");
		const next = sequence[position + step];
		if (next) {
			showOptions(false);
			pick(next.id);
		}
	}
	function togglePin() {
		pop("");
		const next = pins.includes(selected)
			? pins.filter((id) => id !== selected)
			: [...pins, selected];
		pin(next);
		try {
			localStorage.setItem(`${storeKey}.pins`, JSON.stringify(next));
		} catch {}
	}
	function reopen(id: string) {
		pop("");
		if (write && !action.pending)
			action.run(async (ctx) => {
				await write.setStatus({ id, status: "Open" }, ctx);
				showOptions(false);
			});
	}

	function create(id: string) {
		if (!make || !write || busy.current || session(id)) return;
		const model =
			(id === "coordinator" ? config.coordinator : config.worker) ??
			defaultModel;
		if (!model) {
			notify("Choose an available model in Project settings first.");
			return;
		}
		busy.current = true;
		action.run(async (ctx) => {
			try {
				await write.provision({ id, model, revision: config.revision }, ctx);
				notify("");
			} finally {
				busy.current = false;
			}
		});
	}
	const goals = draft
		.split(/\n/)
		.map((x) => x.trim())
		.filter(Boolean);
	const assignments = new Set(goals);
	const tooLong = goals.findIndex((title) => title.length > 240);
	const issue =
		goals.length > 12
			? "Keep up to 12 assignments."
			: tooLong >= 0
				? `Assignment ${tooLong + 1} exceeds 240 characters.`
				: "";
	const propose = (plan: string) => {
		setReviewPlan(false);
		edit(plan);
		display("New thread");
	};
	if (held.data.archived)
		return (
			<section className="qt-project">
				<h2>Archived project</h2>
				<p>
					Threads, notes and settings are retained. Native sessions are managed
					separately.
				</p>
				{write && (
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						onClick={() =>
							action.run((ctx) => write.setArchived({ archived: false }, ctx))
						}
					>
						Restore project
					</Button>
				)}
				<ErrorLine text={action.error} />
			</section>
		);
	return (
		<section className={`qt-project qp-workspace${visible ? " qp-show" : ""}`}>
			<ErrorLine text={action.error} />
			{notice && <p>{notice}</p>}
			<div
				className="qp-columns"
				data-worker={!!current && visible}
				data-wide={wide && visible && !current}
			>
				<div
					inert={settingsOpen || (!!current && visible)}
					className="qp-main"
					data-native={nativeTools}
				>
					{place &&
						projectName &&
						createPortal(
							<span className="qp-path">
								<Button
									hierarchy="tertiary"
									density="compact"
									type="button"
									onClick={() => browse()}
								>
									Projects
								</Button>
								<ChevronLeftIcon />
								<span title={projectName}>{projectName}</span>
							</span>,
							place,
						)}
					<div ref={bindToolbar} className="qp-line qp-toolbar">
						<div className="qp-project-actions">
							<Menu.Root popup={projectActions}>
								<Menu.Trigger
									className="qp-title-action"
									aria-label="Project actions"
								>
									<ProjectIcon index={config.icon} />
									{awaiting && <output>Waiting for reply</output>}
									<strong>
										{!place && !narrow
											? projectName || "Coordinator"
											: "Coordinator"}
									</strong>
									<ChevronLeftIcon />
								</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner align="start">
										<Menu.Popup className="qp-menu">
											<Menu.Item
												onClick={() => {
													window.open(
														navigate.href(
															{ kind: "thing", workspace, thing },
															{ kind: "app", app: CodingApp },
														),
														"_blank",
														"noopener,noreferrer",
													);
													projectActions.onOpenChange(false);
												}}
											>
												Open in new window
											</Menu.Item>
											{active && (
												<Menu.Item onClick={() => setMailView("messages")}>
													Project messages
												</Menu.Item>
											)}
											<Menu.Item onClick={() => toggleFlag("pin")}>
												{flagged("pin") ? "Unpin" : "Pin"}
											</Menu.Item>
											<Menu.Item onClick={() => toggleFlag("unread")}>
												{flagged("unread") ? "Mark as read" : "Mark as unread"}
											</Menu.Item>
											{write && (
												<Menu.Item
													onClick={() => {
														projectActions.onOpenChange(false);
														navigate.open(
															{ kind: "thing", workspace, thing },
															{ kind: "settings" },
														);
													}}
												>
													Rename
												</Menu.Item>
											)}
											<Menu.Item
												onClick={() => {
													projectActions.onOpenChange(false);
													display("Settings");
													sectionTo("Notifications");
												}}
											>
												<span className="qp-nav-entry">
													Notifications{" "}
													<span className="qp-alert-summary">
														{!rules.enabled ||
														(!rules.coordinator && rules.threads === "Off")
															? "Off"
															: rules.coordinator
																? rules.threads === "Off"
																	? "Coordinator"
																	: "Both"
																: "Threads"}
													</span>
												</span>
											</Menu.Item>
											{write && (
												<Menu.Item
													onClick={() => {
														projectActions.onOpenChange(false);
														display("Settings");
														sectionTo("General");
														confirm(true);
														requestAnimationFrame(() =>
															settings.current
																?.querySelector(".qp-archive-action")
																?.scrollIntoView({ block: "center" }),
														);
													}}
												>
													Archive
												</Menu.Item>
											)}
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
						</div>
						<ToolButton
							hierarchy="tertiary"
							density="compact"
							type="button"
							title="Session tools"
							aria-label="Session tools"
							aria-pressed={nativeTools}
							onClick={() => showNative(!nativeTools)}
						>
							<MoreHorizIcon />
						</ToolButton>
						{write && (
							<Button
								hierarchy="tertiary"
								density="compact"
								type="button"
								className="qp-top-add"
								aria-label="+ New thread"
								onClick={() => propose(draft)}
							>
								<AddIcon /> New thread
							</Button>
						)}
						<ToolButton
							hierarchy="tertiary"
							density="compact"
							type="button"
							title="Project settings"
							aria-label="Project settings"
							onClick={() => display("Settings")}
						>
							<SettingsIcon />
						</ToolButton>
						<Button
							hierarchy="tertiary"
							density="compact"
							type="button"
							className="qp-top-toggle"
							ref={overviewButton}
							aria-expanded={visible}
							title={visible ? "Hide overview" : "Overview"}
							aria-label={visible ? "Hide overview" : "Overview"}
							onClick={() => {
								if (visible) hideOverview();
								else {
									toggle(true);
									requestAnimationFrame(() =>
										overview.current
											?.querySelector<HTMLButtonElement>(
												".qp-tabs [role=tab][aria-selected=true]",
											)
											?.focus(),
									);
								}
							}}
						>
							<svg
								width="16"
								height="16"
								viewBox="0 0 16 16"
								fill="none"
								stroke="currentColor"
								aria-hidden="true"
							>
								<rect x="1.5" y="2" width="13" height="12" rx="2" />
								<path d="M10 2v12" />
							</svg>
							<span>Overview</span>
							{alerts > 0 && <small aria-hidden="true">{alerts}</small>}
						</Button>
					</div>

					{active && (
						<ProjectMail
							key={thing}
							{...props}
							session={active}
							view={mailView}
							change={setMailView}
							notify={setAwaiting}
						/>
					)}
					{active ? (
						<Conversation
							board={props}
							onInline={setInlinePlan}
							model={config.worker ?? defaultModel}
							positions={positions.current}
							session={active}
							onPlan={(text) => {
								propose(text);
								setReviewPlan(true);
							}}
							onRoute={(title, message) => {
								const matches = targets.filter(
									(t) => t.title.toLowerCase() === title.toLowerCase(),
								);
								routeTo({
									id: matches.length === 1 ? (matches[0]?.id ?? "") : "",
									message,
									request: crypto.randomUUID(),
								});
								display("Route");
							}}
						/>
					) : (
						<div className="qp-empty">
							<h2>Start a project conversation</h2>
							<p>
								Plan work together, then assign each thread to a separate
								session.
							</p>
							<Repository workspace={workspace} held={held} />
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								onClick={() => {
									display("Settings");
									sectionTo("Environment");
								}}
							>
								Manage in project settings
							</Button>
							{write && (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									disabled={!make || action.pending}
									onClick={() => create("coordinator")}
								>
									Start coordinator
								</Button>
							)}
						</div>
					)}
				</div>
				{current && visible && tab === "Threads" && (
					<aside
						inert={settingsOpen}
						onKeyDown={(e) => {
							if (e.key === "Escape" && options && !popup) showOptions(false);
							if (
								e.ctrlKey &&
								e.altKey &&
								e.key === "Enter" &&
								resolved &&
								worker
							) {
								e.preventDefault();
								reopen(selected);
							}
						}}
						data-resolved={resolved}
						data-options={options}
						ref={workerPane}
						className="qp-worker-pane"
						hidden={!visible}
						aria-label={current.title}
					>
						<div className="qp-tab-panel">
							<div className="qp-line qp-worker-head" data-bound={!!worker}>
								<IconButton
									hierarchy="tertiary"
									density="compact"
									type="button"
									aria-label="‹ Threads"
									title="Back to threads and coordinator"
									onClick={() => {
										showOptions(false);
										pick("");
									}}
								>
									<ChevronLeftIcon />
								</IconButton>
								<strong title={current.title}>{current.title}</strong>
								<Progress session={worker} />
								{reports.length > 0 && (
									<Popover.Root
										popup={{
											open: popup === "artifacts",
											onOpenChange: (open) => pop(open ? "artifacts" : ""),
										}}
									>
										<Popover.Trigger
											ref={artifactTrigger}
											className="qp-report-trigger"
										>
											<MenuBookIcon />
											{reports.length}{" "}
											{reports.length === 1 ? "artifact" : "artifacts"}
										</Popover.Trigger>
										<Popover.Portal>
											<Popover.Positioner align="end">
												<Popover.Popup
													className="qp-thread-flyout"
													aria-label="Artifacts"
												>
													<section className="qp-report-popup">
														<header>
															<strong>Artifacts</strong>
															<ToolButton
																hierarchy="tertiary"
																density="compact"
																type="button"
																aria-label="Dismiss artifacts"
																onClick={() => {
																	pop("");
																	artifactTrigger.current?.focus();
																}}
															>
																<CloseIcon />
															</ToolButton>
														</header>
														{[...reports].reverse().map((r, i) => (
															<details key={r.request} open={i === 0}>
																<summary>
																	Report {reports.length - i}
																	{r.proof.answerAt > 0 && (
																		<time
																			dateTime={new Date(
																				r.proof.answerAt,
																			).toISOString()}
																		>
																			{dateLabel(r.proof.answerAt)}
																		</time>
																	)}
																</summary>
																<pre>{r.report}</pre>
																<a
																	href={
																		"data:text/plain;charset=utf-8," +
																		encodeURIComponent(r.report)
																	}
																	download="report.md"
																>
																	Download report
																</a>
															</details>
														))}
													</section>
												</Popover.Popup>
											</Popover.Positioner>
										</Popover.Portal>
									</Popover.Root>
								)}
								<Menu.Root
									popup={{
										open: popup === "commands",
										onOpenChange: (open) => {
											if (open) copyStatus("");
											pop(open ? "commands" : "");
										},
									}}
								>
									<Menu.Trigger
										ref={menuTrigger}
										render={
											<IconButton
												hierarchy="tertiary"
												density="compact"
												className="qp-options"
												aria-label="Thread controls"
												title="Thread controls"
											/>
										}
									>
										<MoreHorizIcon />
									</Menu.Trigger>
									<Menu.Portal>
										<Menu.Positioner align="end">
											<Menu.Popup className="qp-menu qp-thread-menu">
												<Menu.Item
													disabled={position <= 0}
													onClick={() => jump(-1)}
												>
													Previous thread
												</Menu.Item>
												<Menu.Item
													disabled={
														position < 0 || position === sequence.length - 1
													}
													onClick={() => jump(1)}
												>
													Next thread
												</Menu.Item>
												<Menu.Item
													onClick={() => {
														window.open(
															threadUrl(),
															"_blank",
															"noopener,noreferrer",
														);
														pop("");
													}}
												>
													Open in new window
												</Menu.Item>
												<Menu.Item
													closeOnClick={false}
													onClick={async () => {
														try {
															await navigator.clipboard.writeText(threadUrl());
															copyStatus(selected);
														} catch {
															copyStatus("error");
														}
													}}
												>
													{copied === selected
														? "Copied"
														: copied === "error"
															? "Copy unavailable"
															: "Copy link"}
												</Menu.Item>
												{write && config.threadControl && (
													<Menu.Item onClick={() => setRename(current.title)}>
														Rename
													</Menu.Item>
												)}
												<Menu.Item onClick={togglePin}>
													{pins.includes(selected) ? "Unpin" : "Pin"}
												</Menu.Item>
												{write && resolved && (
													<Menu.Item
														disabled={action.pending}
														onClick={() => reopen(selected)}
													>
														Reopen
													</Menu.Item>
												)}
												{worker && (
													<Menu.Item
														onClick={() => {
															pop("");
															showOptions(!options);
														}}
													>
														{options ? "Hide thread details" : "Thread details"}
													</Menu.Item>
												)}
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.Root>
								{write && rename !== null && (
									<Modal.Root
										open
										onOpenChange={(open) => {
											if (!open) setRename(null);
										}}
									>
										<Modal.Portal>
											<Modal.Backdrop />
											<Modal.Viewport>
												<Modal.Popup
													className="qp-rename-dialog"
													finalFocus={menuTrigger}
												>
													<Modal.Title>Rename thread</Modal.Title>
													<form
														onSubmit={(e) => {
															e.preventDefault();
															action.run(async (ctx) => {
																await write.manage(
																	{
																		action: "Rename",
																		title: rename.trim(),
																		expected: current.title,
																		id: selected,
																	},
																	ctx,
																);
																setRename(null);
															});
														}}
													>
														<Input
															required
															aria-label="Rename thread"
															value={rename}
															maxLength={240}
															onChange={(e) => setRename(e.target.value)}
														/>
														<Button
															hierarchy="primary"
															density="compact"
															type="submit"
															disabled={!rename.trim() || action.pending}
														>
															Save name
														</Button>
														<Button
															hierarchy="secondary"
															density="compact"
															type="button"
															onClick={() => setRename(null)}
														>
															Cancel
														</Button>
													</form>
												</Modal.Popup>
											</Modal.Viewport>
										</Modal.Portal>
									</Modal.Root>
								)}
								{write && (
									<Choice
										label="Review status"
										value={current.status}
										onPick={(next) => {
											const status = statuses.find((s) => s === next);
											if (status)
												action.run((ctx) =>
													write
														.setStatus({ id: selected, status }, ctx)
														.then(() => {
															if (status === "Resolved") showOptions(false);
														}),
												);
										}}
										options={statuses}
									/>
								)}
							</div>
							<PullPanel held={held} id={selected} key={`pr-${selected}`} />
							{delegatedBy && (
								<small className="qp-origin">
									Delegated by {delegatedBy.name} · Reports return to that
									project
								</small>
							)}
							<WorktreeReview
								held={held}
								id={selected}
								key={`review-${selected}`}
							/>
							{(!worker || options) && (
								<TaskList held={held} thread={selected} key={selected} />
							)}
							{worker ? (
								<>
									<Assignment
										key={`assignment-${worker}-${held.data.runs.filter((r) => r.id === selected).at(-1)?.request}`}
										coordinator={active}
										held={held}
										id={selected}
										title={current.title}
										session={worker}
									/>
									<Conversation
										positions={positions.current}
										key={worker}
										session={worker}
									/>
									{resolved && (
										<>
											<footer className="qp-resolved">
												<svg
													width="17"
													height="17"
													viewBox="0 0 18 18"
													fill="none"
													stroke="currentColor"
													strokeWidth="1.5"
													aria-hidden="true"
												>
													<circle cx="9" cy="9" r="7.25" />
													<path d="m5.6 9 2.3 2.4 4.6-5" />
												</svg>
												<span>This thread is resolved.</span>
												{write && <small>Send a message to reopen it.</small>}
												{write && (
													<Button
														hierarchy="secondary"
														density="compact"
														type="button"
														disabled={action.pending}
														onClick={() =>
															action.run(async (ctx) => {
																await write.setStatus(
																	{ id: selected, status: "Open" },
																	ctx,
																);
																showOptions(false);
															})
														}
													>
														Reopen
													</Button>
												)}
											</footer>
											{write && (
												<form
													className="qp-reply"
													onSubmit={(e) => {
														e.preventDefault();
														const pending = replies.current.get(selected);
														if (!pending?.message.trim() || action.pending)
															return;
														action.run(async (ctx) => {
															await write.replyResolved(
																{ id: selected, ...pending },
																ctx,
															);
															replies.current.delete(selected);
															refreshReply((v) => v + 1);
														});
													}}
												>
													<Input
														aria-label="Reply in thread"
														placeholder="Reply in thread"
														maxLength={12000}
														disabled={action.pending}
														value={replyText}
														onChange={(e) => {
															const message = e.target.value;
															refreshReply((v) => v + 1);
															replies.current.set(selected, {
																message,
																request: crypto.randomUUID(),
															});
														}}
													/>
													<Button
														hierarchy="primary"
														density="compact"
														type="submit"
														aria-label="Send reply"
														disabled={!replyText.trim() || action.pending}
													>
														↑
													</Button>
												</form>
											)}
										</>
									)}
								</>
							) : (
								write && (
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={!make || action.pending}
										onClick={() => create(selected)}
									>
										Create worker session
									</Button>
								)
							)}
						</div>
					</aside>
				)}
				<aside
					inert={settingsOpen}
					ref={overview}
					hidden={!visible}
					aria-label="Overview"
				>
					<Tabs.Root
						className="qp-tab-root"
						value={overviewTab}
						onValueChange={(name) => {
							if (typeof name === "string") display(name);
						}}
					>
						<div className="qp-line qp-tabs">
							<Tabs.List
								aria-label="Project overview"
								activateOnFocus
								ref={tabStrip}
								className="qp-tab-list"
							>
								{[
									"Threads",
									"Context",
									...(tab === "Memory"
										? ["Memory"]
										: scheduleOpen
											? ["Scheduled tasks"]
											: []),
								].map((name) => (
									<Tabs.Tab
										key={name}
										value={name}
										aria-label={name}
										onClick={() => {
											if (name === overviewTab && (selected || tab !== name))
												display(name);
										}}
									>
										{name === "Threads" ? (
											<InboxIcon />
										) : name === "Context" ? (
											<MenuBookIcon />
										) : name === "Memory" ? (
											<MemoryIcon />
										) : null}
										{name === "Scheduled tasks" ? "Scheduled" : name}
									</Tabs.Tab>
								))}
							</Tabs.List>
							{(tab === "Memory" || scheduleOpen) && (
								<Button
									hierarchy="tertiary"
									density="compact"
									type="button"
									className="qp-close-extra"
									title="Close tab"
									aria-label="Close tab"
									onClick={() => {
										if (tab !== "Memory") showSchedule(false);
										if (tab === "Memory" || tab === "Scheduled tasks")
											display("Threads");
										requestAnimationFrame(() => tabMenu.current?.focus());
									}}
								>
									<CloseIcon />
								</Button>
							)}
							<Menu.Root popup={newTab}>
								<Menu.Trigger
									ref={tabMenu}
									aria-label="New tab"
									title="New tab"
								>
									<AddIcon />
								</Menu.Trigger>
								<Menu.Portal>
									<Menu.Positioner align="end">
										<Menu.Popup className="qp-menu">
											{["Scheduled tasks", "Memory"]
												.filter(
													(name) =>
														!(
															name === "Scheduled tasks" &&
															scheduleOpen &&
															tab !== "Memory"
														) && name !== tab,
												)
												.map((name) => (
													<Menu.Item
														key={name}
														onClick={() => {
															display(name);
														}}
													>
														{name === "Memory" ? (
															<MemoryIcon />
														) : (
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
														)}
														{name}
													</Menu.Item>
												))}
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.Root>
							<ToolButton
								hierarchy="tertiary"
								density="compact"
								type="button"
								className="qp-phone-settings"
								aria-label="Project settings"
								onClick={() => display("Settings")}
							>
								<SettingsIcon />
							</ToolButton>
							<Button
								hierarchy="tertiary"
								density="compact"
								type="button"
								className="qp-grow"
								hidden={!!current}
								aria-label={wide ? "Restore panel" : "Expand panel"}
								title={wide ? "Restore panel" : "Expand panel"}
								onClick={() => expand(!wide)}
							>
								<svg
									aria-hidden="true"
									viewBox="0 0 20 20"
									width="16"
									height="16"
									fill="none"
									stroke="currentColor"
									strokeWidth="1.6"
								>
									<path
										d={
											wide
												? "M2 8h6V2m10 10h-6v6M8 8 2 2m10 10 6 6"
												: "M3 11v6h6m8-8V3h-6M3 17l5-5m9-9-5 5"
										}
									/>
								</svg>
							</Button>
							<ToolButton
								hierarchy="tertiary"
								density="compact"
								type="button"
								title="Close overview"
								aria-label="Close overview"
								onClick={hideOverview}
							>
								<DockToRightIcon />
							</ToolButton>
						</div>
						<Tabs.Panel className="qp-tab-panel" value={overviewTab}>
							{scheduleOpen && (
								<div
									className="qp-schedule-pane"
									hidden={tab !== "Scheduled tasks"}
								>
									<Schedules
										held={held}
										model={config.worker ?? defaultModel}
										open={(id) => {
											display("Threads");
											pick(id);
										}}
									/>
								</div>
							)}
							{tab === "Route" ? (
								<form
									onSubmit={(e) => {
										e.preventDefault();
										if (
											!write ||
											!route.message.trim() ||
											!route.id ||
											action.pending
										)
											return;
										action.run(async (ctx) => {
											await write.follow(route, ctx);
											display("Threads");
											pick(route.id);
										});
									}}
								>
									<h3>Review follow-up</h3>
									<Choice
										caption="Worker"
										label="Worker destination"
										required
										value={route.id}
										onPick={(next) => routeTo({ ...route, id: next })}
										options={[
											{ value: "", label: "Choose the intended thread" },
											...targets.map((t) => ({
												value: t.id,
												label: `${t.title} · ${t.id.slice(0, 6)}`,
											})),
										]}
									/>
									<TextArea
										aria-label="Follow-up"
										rows={5}
										maxLength={4000}
										value={route.message}
										onChange={(e) =>
											routeTo({ ...route, message: e.target.value })
										}
									/>
									<Button
										hierarchy="primary"
										density="compact"
										type="submit"
										disabled={
											!route.id ||
											!route.message.trim() ||
											action.pending ||
											!write
										}
									>
										Send to worker
									</Button>
								</form>
							) : tab === "New thread" ? (
								<form
									className="qp-proposals"
									onSubmit={(e) => {
										e.preventDefault();
										const batch =
											(e.nativeEvent as SubmitEvent).submitter?.getAttribute(
												"value",
											) === "start";
										if (!write || !goals.length || issue || action.pending)
											return;
										action.run(async (ctx) => {
											const model = config.worker ?? defaultModel;
											if (batch && (!model || !make))
												throw Error("Choose a worker model before starting.");
											for (const title of assignments) {
												const id = taskId(title, batch);
												await write.add({ title, id }, ctx);
												if (batch && make && model && !session(id)) {
													await write.provision(
														{ id, model, revision: config.revision },
														ctx,
													);
													await write.enqueue(
														{
															id,
															request: crypto.randomUUID(),
															approved: true,
														},
														ctx,
													);
												}
											}
											setReviewPlan(false);
											batchIds.current.clear();
											edit("");
											search("");
											select("");
											display("Threads");
										});
									}}
								>
									<PlanReview
										review={reviewPlan}
										draft={draft}
										edit={edit}
										issue={issue}
										count={assignments.size}
										duplicate={assignments.size < goals.length}
										disabled={!write || action.pending}
										location={
											config.repository
												? config.isolate
													? "Separate Git worktrees"
													: `Shared folder: ${config.repository.folder}`
												: "Private sessions"
										}
									/>
								</form>
							) : tab === "Memory" ? (
								<Memory held={held} />
							) : tab === "Scheduled tasks" ? null : tab === "Context" ? (
								<div className="qp-context">
									<h3>Project context</h3>
									<Button
										hierarchy="tertiary"
										density="compact"
										type="button"
										className="qp-instructions"
										onClick={() => display("Settings")}
									>
										<strong>Instructions</strong>
										<span>
											{config.guide ||
												"Tell the coordinator how to work in this project."}
										</span>
									</Button>
									<Materials workspace={workspace} held={held} />

									<h3>Working folder</h3>
									<Repository workspace={workspace} held={held} />
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() => {
											display("Settings");
											sectionTo("Environment");
										}}
									>
										Manage in project settings
									</Button>
									<FolderLinks workspace={workspace} held={held} />
									{config.repository && write && (
										<details>
											<summary>Browse repository files</summary>
											<RepoReader target={thing} held={held} />
										</details>
									)}
									{config.notes && (
										<>
											<h3>Decisions and notes</h3>
											<p>{config.notes}</p>
										</>
									)}
								</div>
							) : (
								<>
									<Batches
										inline={inlinePlan}
										held={held}
										model={config.worker ?? defaultModel}
										open={pick}
										show={display}
									/>
									<div className="qp-line qp-filter">
										<label>
											<Search
												rootClassName="qp-search-field"
												type="search"
												aria-label="Search threads"
												onKeyDown={(e) => {
													if (e.key === "Escape") search("");
												}}
												placeholder="Search threads"
												value={query}
												onChange={(e) => search(e.target.value)}
											/>
										</label>
										{write && (
											<ToolButton
												hierarchy="tertiary"
												density="compact"
												type="button"
												title="New thread"
												aria-label="+ New thread"
												onClick={() => propose(draft)}
											>
												<AddIcon />
											</ToolButton>
										)}
										<Menu.Root popup={viewOptions}>
											<Menu.Trigger
												title="View options"
												aria-label="View options"
											>
												<svg
													aria-hidden="true"
													width="18"
													height="18"
													viewBox="0 0 18 18"
													stroke="currentColor"
													strokeWidth="1.5"
												>
													<path d="M1 3h16M4 8h10M7 13h4" />
												</svg>
											</Menu.Trigger>
											<Menu.Portal>
												<Menu.Positioner align="end">
													<Menu.Popup
														ref={viewList}
														className="qp-menu"
														onKeyDown={(e) => {
															if (
																submenu &&
																(e.key === "ArrowLeft" || e.key === "Escape")
															) {
																e.preventDefault();
																e.stopPropagation();
																drill("");
															}
														}}
													>
														{submenu && (
															<Menu.Item
																closeOnClick={false}
																onClick={() => drill("")}
																icon={<ChevronLeftIcon />}
															>
																Back
															</Menu.Item>
														)}
														{[
															{
																label: "Group by",
																value: groupBy,
																items: ["None", "Status", "Date"],
															},
															{
																label: "Sort by",
																value: sortBy,
																items: [
																	"Last activity",
																	"Name",
																	"Date created",
																],
															},
															{
																label: "Show",
																value: "",
																items: ["Project tasks"],
															},
															{
																label: "Filter status",
																value: filter || "All states",
																items: ["All states", ...groups],
															},
														].map(({ label, value, items }) =>
															!submenu ? (
																<Menu.Item
																	key={label}
																	aria-label={label}
																	closeOnClick={false}
																	onClick={() => drill(label)}
																	onKeyDown={(e) => {
																		if (e.key === "ArrowRight") {
																			e.preventDefault();
																			drill(label);
																		}
																	}}
																>
																	<span className="qp-nav-entry">
																		{label}
																		<span className="qp-trailing">
																			{value}
																			<ChevronLeftIcon />
																		</span>
																	</span>
																</Menu.Item>
															) : submenu === label ? (
																items.map((item) => {
																	const checked =
																		label === "Show"
																			? showTasks
																			: item === value;
																	return (
																		<Menu.Item
																			closeOnClick={false}
																			key={item}
																			aria-label={item}
																			data-selected={checked}
																			endAdornment={
																				checked ? <CheckIcon /> : undefined
																			}
																			onClick={() => {
																				if (label === "Group by")
																					view(item, sortBy);
																				else if (label === "Sort by")
																					view(groupBy, item);
																				else if (label === "Show") {
																					view(
																						groupBy,
																						sortBy,
																						item === "Project tasks"
																							? !showTasks
																							: showTasks,
																					);
																					return;
																				} else
																					select(
																						item === "All states" ? "" : item,
																					);
																				drill("");
																			}}
																		>
																			{item}
																		</Menu.Item>
																	);
																})
															) : null,
														)}
														{!submenu && (
															<>
																<Menu.Separator />
																<Menu.Item
																	disabled={
																		groupBy === "Status" &&
																		sortBy === "Date created" &&
																		!filter &&
																		!showTasks &&
																		!groupOrder.length
																	}
																	onClick={() => {
																		view(
																			"Status",
																			"Date created",

																			false,
																			[],
																		);
																		select("");
																		openSub("");
																	}}
																>
																	Reset to defaults
																</Menu.Item>
															</>
														)}
													</Menu.Popup>
												</Menu.Positioner>
											</Menu.Portal>
										</Menu.Root>
									</div>
									<output className="qp-sr">{announcement}</output>
									{showTasks && <TaskList held={held} />}
									{filter && (
										<Button
											hierarchy="tertiary"
											density="compact"
											type="button"
											className="qp-clear"
											onClick={() => select("")}
										>
											{filter} ×
										</Button>
									)}
									{!rows.length && (
										<div className="qp-no-results">
											<p>
												{threads.length
													? "No matching threads."
													: "No threads yet."}
											</p>
											{query || filter ? (
												<Button
													hierarchy="secondary"
													density="compact"
													type="button"
													onClick={() => {
														search("");
														select("");
													}}
												>
													Clear filters
												</Button>
											) : (
												<span>Ask the coordinator to start a thread.</span>
											)}
										</div>
									)}
									{headings.map((status) => {
										const group = ordered.filter(
											(t) =>
												(pins.includes(t.id) ? "Pinned" : groupOf(t)) ===
												status,
										);
										return (
											group.length > 0 && (
												<details
													className="qp-group"
													key={status}
													open={!!query || !closedGroups.current.has(status)}
													onToggle={(e) => {
														if (!query) {
															if (e.currentTarget.open)
																closedGroups.current.delete(status);
															else closedGroups.current.add(status);
														}
													}}
												>
													{/* biome-ignore lint/a11y/noStaticElementInteractions: Native summary has disclosure semantics and supports keyboard reordering. */}
													<summary
														draggable={
															groupBy === "Status" && visibleGroups.length > 1
														}
														title={
															groupBy === "Status" && visibleGroups.length > 1
																? "Drag or press Alt + Up / Down to reorder"
																: undefined
														}
														onDragStart={(e) => {
															dragging.current = status;
															e.dataTransfer.effectAllowed = "move";
															e.dataTransfer.setData("text/plain", status);
														}}
														onDragOver={(e) => {
															if (dragging.current) e.preventDefault();
														}}
														onDragEnd={() => {
															dragging.current = "";
														}}
														onDrop={(e) => {
															e.preventDefault();
															moveGroup(dragging.current, status);
															dragging.current = "";
														}}
														onKeyDown={(e) => {
															if (
																e.altKey &&
																(e.key === "ArrowUp" || e.key === "ArrowDown")
															) {
																e.preventDefault();
																moveGroup(
																	status,
																	visibleGroups[
																		visibleGroups.indexOf(status) +
																			(e.key === "ArrowUp" ? -1 : 1)
																	],
																);
															}
														}}
													>
														{status} <small>· {group.length}</small>
													</summary>
													{group.map((t) => (
														<div className="qp-thread" key={t.id}>
															<button
																type="button"
																className="qp-item"
																data-thread={t.id}
																aria-current={
																	selected === t.id ? "true" : undefined
																}
																onClick={() => {
																	showOptions(false);
																	returnPosition.current =
																		overview.current?.scrollTop ?? 0;
																	pick(t.id);
																}}
															>
																<i
																	role="img"
																	aria-label={t.label}
																	title={t.label}
																	data-status={t.label}
																>
																	{t.label === "Resolved" ? (
																		<CheckIcon />
																	) : null}
																</i>
																<span>{t.title}</span>
																{t.pull && (
																	<small
																		className="qp-pr-number"
																		title={t.pull.title}
																	>
																		#{t.pull.number} ·{" "}
																		{t.pull.error
																			? "Stale"
																			: t.pull.ci === "NONE"
																				? "No CI"
																				: t.pull.ci}
																	</small>
																)}
																{t.running && (
																	<small className="qp-live">Running</small>
																)}
																<ThreadCount
																	tasks={held.data.todos}
																	id={t.id}
																/>
																{dateOf(t) && (
																	<small
																		title={new Date(
																			dateOf(t) ?? 0,
																		).toLocaleString("en")}
																	>
																		{dateLabel(dateOf(t))}
																	</small>
																)}
															</button>
															{write && t.status === "Resolved" && (
																<Button
																	hierarchy="tertiary"
																	density="compact"
																	type="button"
																	className="qp-reopen"
																	aria-label={`Reopen ${t.title}`}
																	disabled={action.pending}
																	onClick={() => reopen(t.id)}
																>
																	Reopen
																</Button>
															)}
														</div>
													))}
												</details>
											)
										);
									})}
								</>
							)}
						</Tabs.Panel>
					</Tabs.Root>
				</aside>
				<Modal.Root
					open={settingsOpen}
					onOpenChange={(next) => {
						if (!next) closeSettings();
					}}
				>
					<Modal.Portal>
						<div className="qt-project qp-workspace qp-overlay">
							<Modal.Backdrop />
							<Modal.Viewport>
								<Modal.Popup
									ref={settings}
									finalFocus={returnTo}
									className="qp-settings"
									aria-label="Project settings"
								>
									<header>
										<strong>Project settings</strong>
										<ToolButton
											hierarchy="tertiary"
											density="compact"
											type="button"
											aria-label="Close settings"
											onClick={() => closeSettings()}
										>
											<CloseIcon />
										</ToolButton>
									</header>
									<div className="qp-settings-body">
										<nav>
											{[
												"General",
												"Notifications",
												"Memory",
												"Environment",
												"Usage",
												"Advanced",
											].map((name, i) => {
												const Icon =
													[
														SettingsIcon,
														InboxIcon,
														MemoryIcon,
														CloudIcon,
														MenuBookIcon,
														MoreHorizIcon,
													][i] ?? SettingsIcon;
												return (
													<Button
														hierarchy="tertiary"
														density="compact"
														type="button"
														key={name}
														aria-pressed={section === name}
														onClick={() => {
															sectionTo(name);
															settings.current
																?.querySelector("form")
																?.scrollTo(0, 0);
														}}
													>
														<Icon />
														{name}
													</Button>
												);
											})}
										</nav>
										<form
											className="qp-prefs"
											onSubmit={(e) => {
												e.preventDefault();
												if (action.pending) return;
												action.run(async (ctx) => {
													const localChange = ruleDraft !== rules;
													const sharedChange =
														prefs !== settingsBase.current.prefs ||
														automationPrefs !== settingsBase.current.automation;
													if (localChange) {
														localStorage.setItem(
															`${storeKey}.alerts`,
															JSON.stringify(ruleDraft),
														);
														setRules(ruleDraft);
													}
													if (
														!write ||
														(!sharedChange && section !== "Advanced")
													) {
														closeSettings();
														return;
													}
													if (
														automationPrefs.start &&
														!prefs.worker &&
														!defaultModel
													)
														throw Error("Choose a worker model first.");
													if (
														active &&
														(section === "Advanced" ||
															automationPrefs !== (control?.prefs ?? standard))
													)
														await write.enableActions(
															{ checkOnly: false },
															ctx,
														);
													await write.configure(prefs, ctx);
													if (
														section === "Advanced" ||
														control ||
														automationPrefs !== standard
													) {
														await write.coordinate(
															{
																op: "Settings",
																id: "settings",
																prefs: automationPrefs,
																model: prefs.worker ?? defaultModel,
																revision: prefs.revision + 1,
															},
															ctx,
														);
													}
													try {
														localStorage.setItem(
															`quangthai.project.last.${workspace}.${me?.kind === "person" ? me.person : ""}.icon.${thing}`,
															String(prefs.icon ?? 0),
														);
													} catch {}
													closeSettings();
												});
											}}
										>
											<section hidden={section !== "General"}>
												<h3>General</h3>
												<small>
													Set the name, instructions and default models for this
													project.
												</small>
												<div className="qp-profile">
													<span>Name and icon</span>
													<IconPicker
														label="Change icon"
														value={prefs.icon}
														change={(icon) => update({ ...prefs, icon })}
													/>
													<Button
														hierarchy="tertiary"
														density="compact"
														type="button"
														className="qp-name-action"
														aria-label="Manage name"
														title="Manage name"
														onClick={() => {
															closeSettings();
															navigate.open(
																{ kind: "thing", workspace, thing },
																{ kind: "settings" },
															);
														}}
													>
														<strong>{projectName}</strong>
														<ChevronLeftIcon />
													</Button>
												</div>
												<label>
													Project instructions{" "}
													<small className="qp-count">
														{prefs.guide.length.toLocaleString("en")} / 32,768
													</small>
													<TextArea
														rows={5}
														maxLength={32768}
														value={prefs.guide}
														onChange={(e) =>
															update({ ...prefs, guide: e.target.value })
														}
													/>
												</label>
												<h3>Models</h3>
												<small>
													Changes apply to new sessions. Existing conversations
													keep their current model.
												</small>
												<fieldset className="qp-pref-list" aria-label="Models">
													{(["coordinator", "worker"] as const).map((key) => (
														<div className="qp-model-row" key={key}>
															<p>
																{key === "coordinator"
																	? "Coordinator model"
																	: "New thread model"}
															</p>
															<ModelPicker
																models={models}
																value={prefs[key] ?? defaultModel}
																onChange={(value) =>
																	update({ ...prefs, [key]: value })
																}
																addProvidersAt={workspace}
																variant="ghost"
															/>
														</div>
													))}
												</fieldset>
												<label>
													Concurrent assignments (1–6)
													<input
														type="number"
														min="1"
														max="6"
														required
														disabled={!!prefs.repository && !prefs.isolate}
														value={
															prefs.repository && !prefs.isolate
																? 1
																: prefs.limit
														}
														onChange={(e) =>
															update({
																...prefs,
																limit: Number(e.target.value),
															})
														}
													/>
												</label>
												{write && (
													<div className="qp-archive-row">
														<h3>Archive project</h3>
														<p>
															Hide this board until restored. This does not stop
															or delete native sessions.
														</p>
														{confirmArchive ? (
															<>
																<Button
																	hierarchy="tertiary"
																	density="compact"
																	className="qp-archive-action"
																	type="button"
																	onClick={() => {
																		confirm(false);
																		action.run((ctx) =>
																			write.setArchived(
																				{ archived: true },
																				ctx,
																			),
																		);
																	}}
																>
																	Confirm archive
																</Button>
																<Button
																	hierarchy="secondary"
																	density="compact"
																	type="button"
																	onClick={() => confirm(false)}
																>
																	Cancel
																</Button>
															</>
														) : (
															<Button
																hierarchy="secondary"
																density="compact"
																type="button"
																onClick={() => confirm(true)}
															>
																Archive project
															</Button>
														)}
													</div>
												)}
											</section>
											<section hidden={section !== "Notifications"}>
												<h3>Notifications</h3>
												<small>
													Choose which events add a badge to Overview on this
													device.
												</small>
												<fieldset
													className="qp-pref-list"
													aria-label="Notifications"
												>
													<label className="qp-rule">
														Notify me about this project
														<PreferenceSwitch
															checked={ruleDraft.enabled}
															onCheckedChange={(checked) =>
																changeRules({ ...ruleDraft, enabled: checked })
															}
														>
															<Switch.Thumb />
														</PreferenceSwitch>
													</label>
													<label className="qp-rule">
														Coordinator
														<PreferenceSwitch
															disabled={!ruleDraft.enabled}
															checked={ruleDraft.coordinator}
															onCheckedChange={(checked) =>
																changeRules({
																	...ruleDraft,
																	coordinator: checked,
																})
															}
														>
															<Switch.Thumb />
														</PreferenceSwitch>
													</label>
													<Choice
														caption="Threads"
														className="qp-rule"
														label="Threads"
														disabled={!ruleDraft.enabled}
														value={ruleDraft.threads}
														onPick={(next) =>
															changeRules({ ...ruleDraft, threads: next })
														}
														options={[
															{
																value: "All activity",
																label: "Needs you and reviews",
															},
															"When they need you",
															"Off",
														]}
													/>
												</fieldset>
											</section>
											<section hidden={section !== "Memory"}>
												<h3>Memory</h3>
												<label>
													Initial goal{" "}
													<small className="qp-count">
														{(prefs.goal?.length ?? 0).toLocaleString("en")} /
														8,000
													</small>
													<TextArea
														rows={5}
														maxLength={8000}
														value={prefs.goal ?? ""}
														onChange={(e) =>
															update({ ...prefs, goal: e.target.value })
														}
													/>
												</label>
												<Button
													type="button"
													density="compact"
													hierarchy="secondary"
													disabled={
														prefs !== settingsBase.current.prefs ||
														automationPrefs !==
															settingsBase.current.automation ||
														ruleDraft !== rules ||
														prefs.notes !== config.notes
													}
													onClick={() => {
														closeSettings();
														display("Memory");
													}}
												>
													Open project memory
												</Button>
												<label>
													Decisions and notes
													<TextArea
														rows={4}
														maxLength={12000}
														value={prefs.notes}
														onChange={(e) =>
															update({ ...prefs, notes: e.target.value })
														}
													/>
												</label>
											</section>
											<section hidden={section !== "Environment"}>
												<h3>Environment</h3>
												<small>
													Choose where new threads work. Existing sessions keep
													their folders.
												</small>
												<div className="qp-location-rule">
													<div>
														<strong>
															{prefs.repository?.machine === "local"
																? "This computer"
																: prefs.repository?.machine || "Pi Roam host"}
														</strong>
														<small>
															{prefs.repository?.folder ||
																"New sessions use private scratch folders."}
														</small>
													</div>
													<Button
														hierarchy="secondary"
														density="compact"
														type="button"
														disabled={
															prefs !== settingsBase.current.prefs ||
															automationPrefs !==
																settingsBase.current.automation ||
															ruleDraft !== rules
														}
														onClick={() => {
															closeSettings();
															display("Context");
															requestAnimationFrame(() =>
																overview.current
																	?.querySelector(".qp-repository")
																	?.scrollIntoView({ block: "center" }),
															);
														}}
													>
														Manage in Context
													</Button>
												</div>
												<h3>Git worktrees</h3>
												<label className="qp-rule">
													Isolate new worker threads
													<PreferenceSwitch
														disabled={!prefs.repository}
														checked={!!prefs.repository && !!prefs.isolate}
														onCheckedChange={(checked) =>
															update({ ...prefs, isolate: checked })
														}
													>
														<Switch.Thumb />
													</PreferenceSwitch>
												</label>
												<small>
													{!prefs.repository
														? "Link a Git repository in Context to enable parallel coding."
														: prefs.isolate
															? "Each new thread starts from committed HEAD on a separate pi-roam/ branch beside the repository. Local edits and ignored files stay in the original folder. Archiving keeps the worktree. Set concurrency in General."
															: "New workers share the linked folder and run one at a time. Existing sessions keep their folders."}
												</small>
												<h3>Project access</h3>
												<fieldset
													className="qp-pref-list"
													aria-label="Project access"
												>
													<div className="qp-access-row">
														<label className="qp-rule">
															Accept delegated work
															<PreferenceSwitch
																disabled={prefs.messaging === false}
																checked={
																	!!prefs.delegate && prefs.messaging !== false
																}
																onCheckedChange={(checked) =>
																	update({ ...prefs, delegate: checked })
																}
															>
																<Switch.Thumb />
															</PreferenceSwitch>
														</label>
														<small>
															Allow editors of both projects to start approved
															tasks here. Reports can return to the requesting
															project. Messaging alone never starts a worker.
														</small>
													</div>
													<div className="qp-access-row">
														<label className="qp-rule">
															Let this project and other projects message each
															other
															<PreferenceSwitch
																checked={prefs.messaging !== false}
																onCheckedChange={(checked) =>
																	update({ ...prefs, messaging: checked })
																}
															>
																<Switch.Thumb />
															</PreferenceSwitch>
														</label>
														<small>
															Turning this off clears saved messaging
															permissions.
														</small>
													</div>
													<div className="qp-access-row">
														<label className="qp-rule">
															Let other projects read this project’s context
															<PreferenceSwitch
																checked={!!prefs.access}
																onCheckedChange={(checked) =>
																	update({ ...prefs, access: checked })
																}
															>
																<Switch.Thumb />
															</PreferenceSwitch>
														</label>
														<small>
															Editors can import instructions, notes, thread
															titles, reviewed reports, the latest answer and
															linked documents.
														</small>
													</div>
													<div className="qp-access-row">
														<label className="qp-rule">
															Allow other projects to read repository files
															<PreferenceSwitch
																disabled={!prefs.repository}
																checked={
																	!!prefs.repository && !!prefs.repoAccess
																}
																onCheckedChange={(checked) =>
																	update({ ...prefs, repoAccess: checked })
																}
															>
																<Switch.Thumb />
															</PreferenceSwitch>
														</label>
														<small>
															{prefs.repository
																? "Editors can browse text files and send excerpts to their coordinator. Changing folders resets this permission."
																: "Link a working folder in Context first."}
														</small>
													</div>
													<div className="qp-access-row">
														<label className="qp-rule">
															Allow other projects to manage threads
															<PreferenceSwitch
																checked={!!prefs.threadControl}
																onCheckedChange={(checked) =>
																	update({ ...prefs, threadControl: checked })
																}
															>
																<Switch.Thumb />
															</PreferenceSwitch>
														</label>
														<small>
															Editors can stop workers, rename, archive and
															restore threads.
														</small>
													</div>
												</fieldset>
											</section>
											<section hidden={section !== "Usage"}>
												<h3>Usage</h3>
												{section === "Usage" && (
													<UsageReport
														held={held}
														assets={
															held.data.library.files.filter(
																(f) => f.kind !== "Folder",
															).length
														}
													/>
												)}
											</section>
											<section hidden={section !== "Advanced"}>
												<details className="qp-automation">
													<summary>
														Coordinator automation (
														{
															Object.values(automationPrefs).filter(Boolean)
																.length
														}{" "}
														enabled)
													</summary>
													<Autonomy
														value={automationPrefs}
														change={adjust}
														control={control}
													/>
												</details>
												<h3>Background activity</h3>
												{active && write && section === "Advanced" && (
													<BackgroundSettings held={held} />
												)}
												<Button
													hierarchy="secondary"
													density="compact"
													type="button"
													onClick={() =>
														navigate.open(
															{ kind: "thing", workspace, thing },
															{ kind: "settings" },
														)
													}
												>
													Manage access and name
												</Button>
											</section>
											<ErrorLine text={action.error} />
											<footer className="qp-submit">
												<Button
													hierarchy="primary"
													density="compact"
													type="submit"
													disabled={
														(!write && ruleDraft === rules) || action.pending
													}
												>
													Save settings
												</Button>
											</footer>
										</form>
									</div>
								</Modal.Popup>
							</Modal.Viewport>
						</div>
					</Modal.Portal>
				</Modal.Root>
			</div>
		</section>
	);
}
function Assignment({
	session,
	id,
	title,
	held: board,
	coordinator,
}: {
	session: SessionId;
	id: string;
	title: string;
	held: Props["held"];
	coordinator: SessionId | undefined;
}) {
	const hold = useWorkspace(session, activity);
	const summary =
		hold.kind === "ready"
			? (hold.held.data.activity.summary as SessionSummary | null)
			: null;
	const feed = useHeld(
		AgentConversation,
		{ session, conversation: summary?.main ?? ROOT_MAIN },
		none,
	);
	const held = feed.kind === "ready" ? feed.held : undefined;
	const send = held?.can.send,
		action = useAction(held);
	const history = board.data.runs.filter((r) => r.id === id);
	const run = history.at(-1);
	const write = board.can.write;
	const [proof, setProof] = useState(emptyProof);
	const nav = useLinks();
	const [report, setReport] = useState("");
	const [sent, setSent] = useState("");
	const [shared, mark] = useState("");
	const parent = useHeld(
		AgentConversation,
		coordinator ? { session: coordinator, conversation: ROOT_MAIN } : undefined,
		none,
	);
	const relay = parent.kind === "ready" ? parent.held.can.send : undefined;
	const inactive = summary !== null && summary.run !== "busy";
	const read = held?.can.read;
	if (!write) return null;
	return (
		<div className="qp-run">
			{run && (
				<small>
					Attempt {history.length} ·{" "}
					{run.state === "Active"
						? summary?.run === "stopped"
							? "Stopped"
							: run.baseline >= 0
								? "Sent"
								: "Reserved"
						: run.state}
				</small>
			)}
			{(!run ||
				run.state === "Cancelled" ||
				run.state === "Reported" ||
				run.state === "Reviewed") && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					disabled={action.pending || !inactive}
					onClick={() =>
						action.run((ctx) =>
							write.enqueue({ id, request: crypto.randomUUID() }, ctx),
						)
					}
				>
					{run ? "New attempt" : "Queue assignment"}
				</Button>
			)}
			{run?.state === "Active" && send && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					disabled={
						!inactive ||
						action.pending ||
						run.baseline >= 0 ||
						sent === run.request
					}
					onClick={() =>
						action.run(async (ctx) => {
							await write.dispatch({ request: run.request }, ctx);
							setSent(run.request);
						})
					}
				>
					{run.baseline >= 0 || sent === run.request
						? "Submitted"
						: "Send assignment"}
				</Button>
			)}
			{run?.state === "Active" && held?.can.stop && summary?.run === "busy" && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={() => action.run((ctx) => held.can.stop?.abort(ctx))}
				>
					Stop worker
				</Button>
			)}
			{run &&
				(run.state === "Queued" || (run.state === "Active" && inactive)) && (
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						disabled={action.pending}
						onClick={() =>
							action.run((ctx) =>
								write.finish(
									{ request: run.request, state: "Cancelled", report: "" },
									ctx,
								),
							)
						}
					>
						Cancel attempt
					</Button>
				)}
			{run?.state === "Active" &&
				run.baseline >= 0 &&
				summary &&
				summary.answeredAt > run.baseline &&
				inactive &&
				read && (
					<details>
						<summary>Review worker report</summary>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() =>
								action.run(async (ctx) => {
									const response = await read.entries(
										{ limit: 12, order: "descending" },
										ctx,
									);
									setProof({ ...emptyProof, answerAt: summary.answeredAt });
									setReport(latestAnswer(response.items).slice(0, 12000));
								})
							}
						>
							Load latest answer
						</Button>
						<TextArea
							aria-label="Report"
							value={report}
							maxLength={12000}
							onChange={(e) => setReport(e.target.value)}
						/>
						{proof.answerAt > 0 && proof.answerAt !== summary.answeredAt && (
							<p>A new answer arrived. Reload it before saving.</p>
						)}
						<Choice
							caption="Checks"
							label="Checks"
							value={proof.checks}
							onPick={(next) => {
								const choice = checks.find((c) => c === next);
								if (choice) setProof({ ...proof, checks: choice });
							}}
							options={checks}
						/>
						<TextArea
							aria-label="Files and evidence"
							placeholder="Files and evidence"
							maxLength={2000}
							rows={2}
							value={proof.files}
							onChange={(e) => setProof({ ...proof, files: e.target.value })}
						/>
						<TextArea
							aria-label="Risks and next steps"
							placeholder="Risks and next steps"
							maxLength={2000}
							rows={2}
							value={proof.risks}
							onChange={(e) => setProof({ ...proof, risks: e.target.value })}
						/>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={
								!report.trim() ||
								proof.answerAt !== summary.answeredAt ||
								action.pending
							}
							onClick={() =>
								action.run(async (ctx) => {
									await write.finish(
										{ request: run.request, state: "Reviewed", report, proof },
										ctx,
									);
									await write.setStatus(
										{ id, status: "Ready for review" },
										ctx,
									);
									setReport("");
								})
							}
						>
							Save report
						</Button>
					</details>
				)}
			{history
				.filter((r) => r.report)
				.map((r) => (
					<details key={r.request}>
						<summary>Saved report · {history.indexOf(r) + 1}</summary>
						<p>{r.report}</p>
						{r.proof.answerAt > 0 && (
							<>
								<p>Checks · {r.proof.checks}</p>
								{r.proof.files && <p>Evidence · {r.proof.files}</p>}
								{r.proof.risks && <p>Risks · {r.proof.risks}</p>}
							</>
						)}
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() =>
								nav.open({ kind: "workspace", workspace: session })
							}
						>
							Open source session
						</Button>
						{relay && (
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={shared === r.request || action.pending}
								onClick={() =>
									action.run(async (ctx) => {
										await relay.submit(
											{
												parts: [
													"Worker report for " +
														title +
														" (reference material only):\n" +
														[
															r.report,
															r.proof.answerAt
																? `Checks: ${r.proof.checks}`
																: "",
															r.proof.files,
															r.proof.risks,
														]
															.filter(Boolean)
															.join("\n"),
												],
												requestId: `report-${r.request}`,
												whenBusy: "followUp",
											},
											ctx,
										);
										mark(r.request);
									})
								}
							>
								{shared === r.request ? "Sent" : "Send to coordinator"}
							</Button>
						)}
					</details>
				))}
			<ErrorLine text={action.error} />
		</div>
	);
}

function Materials({ workspace, held }: Pick<Props, "workspace" | "held">) {
	const all = useThings(workspace);
	const parent = useWorkspace(workspace, none);
	const make = parent.kind === "ready" ? parent.held.can.make : undefined;
	const action = useAction(held);
	const links = useLinks();
	const [query, search] = useState("");
	const [name, setName] = useState("");
	const [content, setContent] = useState("");
	const write = held.can.write;
	const docs =
		all.kind === "ready"
			? all.rows.filter((row) => row.kind === DocumentKind.name)
			: [];
	const refs = held.data.references;
	const [sort, order] = useState("Date modified"),
		[type, filter] = useState("All types"),
		filterMenu = usePopup();
	const favorites = held.data.library.files.filter(
		(f) =>
			f.pinned &&
			f.path.toLowerCase().includes(query.trim().toLowerCase()) &&
			(type === "All types" || ["Text", "Binary"].includes(f.kind)),
	);
	const favoriteLinks = held.data.resources.filter(
		(r) =>
			r.pinned &&
			type === "All types" &&
			r.title.toLowerCase().includes(query.trim().toLowerCase()),
	);
	const extra = favorites.length + favoriteLinks.length;
	const [source, setSource] = useState<"Drive file" | "Drive folder" | "Link">(
		"Link",
	);
	const [makeFolder, folder] = useState(false);
	const [onlyReports, reports] = useState(false);
	const root = useRef<HTMLElement>(null);
	const [searching, showSearch] = useState(false);
	const [uploading, upload] = useState(false);
	const [linking, showLink] = useState(false);
	const addMenu = usePopup();
	const [adding, add] = useState(false);
	const counts: Record<string, number> = {
		Images: held.data.library.files.filter((f) => f.kind === "Image").length,
		Documents:
			docs.length +
			held.data.library.files.filter((f) => ["Text", "Binary"].includes(f.kind))
				.length,
		Artifacts:
			held.data.runs.filter((r) => r.report).length +
			held.data.library.files.filter((f) => f.kind === "Artifact").length,
		Links: held.data.resources.length,
	};
	const filtered = docs
		.filter((d) => d.name.toLowerCase().includes(query.trim().toLowerCase()))
		.sort((a, b) => (sort === "Name" ? a.name.localeCompare(b.name) : 0));
	return (
		<section className="qp-docs" ref={root}>
			<div className="qp-doc-actions">
				{write && (
					<div className="qp-add-material">
						<Menu.Root popup={addMenu}>
							<Menu.Trigger
								render={
									<IconButton
										aria-label="Add to project"
										title="Add to project"
										hierarchy="tertiary"
										density="compact"
									/>
								}
							>
								<AddIcon />
							</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner align="end">
									<Menu.Popup className="qp-menu">
										<Menu.Group>
											{[
												"Upload files",
												"New document",
												"Add link",
												"Add a Google Drive file",
												"Add a Google Drive folder",
												"Add an artifact",
												"New folder",
												"Link local folder",
											].map((item, index) =>
												index === 1 && !make ? null : (
													<Menu.Item
														icon={
															index === 0 ? (
																<AddIcon />
															) : index === 1 ? (
																<MenuBookIcon />
															) : index === 5 ? (
																<ArchiveIcon />
															) : index >= 6 ? (
																<FolderIcon />
															) : (
																<CloudIcon />
															)
														}
														key={item}
														onClick={() => {
															add(index === 1);
															upload(index === 0);
															showLink(index >= 2 && index <= 4);
															setSource(
																index === 3
																	? "Drive file"
																	: index === 4
																		? "Drive folder"
																		: "Link",
															);
															folder(index === 6);
															reports(index === 5);
															filter(index === 5 ? "Artifacts" : "All types");
															search("");
															if (index === 7) {
																const el =
																	root.current?.parentElement?.querySelector<HTMLButtonElement>(
																		".qp-repository button",
																	);
																el?.scrollIntoView({ block: "center" });
																el?.focus();
																el?.click();
															}
														}}
													>
														{item}
													</Menu.Item>
												),
											)}
										</Menu.Group>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					</div>
				)}
				<IconButton
					hierarchy="tertiary"
					density="compact"
					type="button"
					title="Search Context"
					aria-label="Search Context"
					onClick={() => {
						showSearch(!searching);
						search("");
					}}
				>
					<SearchIcon />
				</IconButton>
				<div className="qp-add-material qp-type">
					<Menu.Root popup={filterMenu}>
						<Menu.Trigger
							render={
								<IconButton
									aria-label="Context view options"
									title="Context view options"
									hierarchy="tertiary"
									density="compact"
								/>
							}
						>
							<svg
								aria-hidden="true"
								width="18"
								height="18"
								viewBox="0 0 18 18"
								stroke="currentColor"
								strokeWidth="1.5"
							>
								<path d="M1 3h16M4 8h10M7 13h4" />
							</svg>
						</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner align="end">
								<Menu.Popup className="qp-menu">
									<Menu.Group>
										<Menu.GroupLabel>Type</Menu.GroupLabel>
										{[
											"All types",
											"Images",
											"Documents",
											"Artifacts",
											"Links",
										].map((name) => (
											<Menu.Item
												key={name}
												aria-label={name}
												data-empty={counts[name] === 0}
												data-selected={type === name}
												onClick={() => {
													filter(name);
													reports(false);
												}}
											>
												{name}
												{counts[name] !== undefined && (
													<span aria-hidden="true">{counts[name]}</span>
												)}
												{type === name && <CheckIcon />}
											</Menu.Item>
										))}
										<Menu.GroupLabel>Sort by</Menu.GroupLabel>
										{["Name", "Date modified"].map((name) => (
											<Menu.Item
												key={name}
												data-selected={sort === name}
												onClick={() => {
													order(name);
												}}
											>
												{name}
												{sort === name && <CheckIcon />}
											</Menu.Item>
										))}
									</Menu.Group>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				</div>
			</div>
			<Search
				rootClassName="qp-search-field"
				hidden={!searching}
				type="search"
				aria-label="Search documents"
				placeholder="Search files, documents and links"
				value={query}
				onChange={(e) => search(e.target.value)}
			/>
			{write && make && (
				<details
					open={adding}
					onToggle={(e) => add(e.currentTarget.open)}
					className="qp-create-doc"
				>
					<summary>New workspace document</summary>
					<form
						onSubmit={(e) => {
							e.preventDefault();
							if (!name.trim() || action.pending) return;
							action.run(async (ctx) => {
								const { thing } = await make.makeThing(
									{
										kind: DocumentKind.name,
										name: name.trim(),
										input: { markdown: content },
									},
									ctx,
								);
								await write.reference({ thing, state: "Linked" }, ctx);
								setName("");
								setContent("");
								add(false);
							});
						}}
					>
						<Input
							aria-label="Document name"
							required
							placeholder="Name"
							value={name}
							onChange={(e) => setName(e.target.value)}
						/>
						<TextArea
							aria-label="Document content"
							placeholder="Markdown"
							value={content}
							onChange={(e) => setContent(e.target.value)}
						/>
						<Button
							hierarchy="primary"
							density="compact"
							type="submit"
							disabled={action.pending}
						>
							Create document
						</Button>
					</form>
				</details>
			)}
			{(type === "All types" || type === "Documents") &&
				["Pinned", "Linked", "Available in workspace"].map((group) => {
					const files = filtered.filter(
						(d) =>
							(refs.find((r) => r.thing === d.thing)?.state ??
								"Available in workspace") === group,
					);
					return (
						<details
							className="qp-group"
							key={group}
							onDragOver={(e) => {
								if (write && group === "Pinned") e.preventDefault();
							}}
							onDrop={(e) => {
								if (!write || group !== "Pinned") return;
								e.preventDefault();
								const key = e.dataTransfer.getData("application/x-qp-item");
								const doc = docs.find((d) => d.thing === key);
								if (doc)
									action.run((ctx) =>
										write.reference({ thing: doc.thing, state: "Pinned" }, ctx),
									);
								else if (held.data.library.files.some((f) => f.id === key))
									action.run((ctx) =>
										write.editLibrary({ op: "Pin", id: key, on: true }, ctx),
									);
							}}
							open={!!query || group !== "Available in workspace"}
						>
							<summary>
								{group}{" "}
								<small>{files.length + (group === "Pinned" ? extra : 0)}</small>
							</summary>
							{group === "Pinned" &&
								favorites.map((f) => (
									<div key={f.id}>
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											onClick={() => {
												const item = Array.from(
													root.current?.querySelectorAll<HTMLDetailsElement>(
														"details[data-file]",
													) ?? [],
												).find((el) => el.dataset.file === f.id);
												if (item) {
													item.open = true;
													item.scrollIntoView({ block: "nearest" });
												} else {
													showSearch(true);
													search(f.path);
												}
											}}
										>
											<FolderIcon />
											{f.path}
										</Button>
										{write && (
											<Button
												hierarchy="secondary"
												density="compact"
												type="button"
												onClick={() =>
													action.run((ctx) =>
														write.editLibrary(
															{ op: "Pin", id: f.id, on: false },
															ctx,
														),
													)
												}
											>
												Unpin
											</Button>
										)}
									</div>
								))}
							{group === "Pinned" &&
								favoriteLinks.map((r) => (
									<div key={r.id}>
										<a target="_blank" rel="noreferrer" href={r.url}>
											{r.title}
										</a>
										{write && (
											<Button
												hierarchy="secondary"
												density="compact"
												type="button"
												onClick={() =>
													action.run((ctx) =>
														write.resource({ id: r.id, change: "Unpin" }, ctx),
													)
												}
											>
												Unpin
											</Button>
										)}
									</div>
								))}
							{!files.length && !extra && group === "Pinned" && (
								<p>Drag a file here to pin it</p>
							)}
							{files.map((d) => (
								<div key={d.thing}>
									<Button
										hierarchy="secondary"
										density="compact"
										draggable={!!write}
										onDragStart={(e) =>
											e.dataTransfer.setData("application/x-qp-item", d.thing)
										}
										type="button"
										onClick={() =>
											links.open({ kind: "thing", workspace, thing: d.thing })
										}
									>
										<MenuBookIcon />
										{d.name}
									</Button>
									{write && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											disabled={action.pending}
											onClick={() =>
												action.run((ctx) =>
													write.reference(
														{
															thing: d.thing,
															state: group === "Linked" ? "Pinned" : "Linked",
														},
														ctx,
													),
												)
											}
										>
											{group === "Pinned"
												? "Unpin"
												: group === "Linked"
													? "Pin"
													: "Link"}
										</Button>
									)}
									{write && group !== "Available in workspace" && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											onClick={() =>
												action.run((ctx) =>
													write.reference(
														{ thing: d.thing, state: "Removed" },
														ctx,
													),
												)
											}
										>
											Unlink
										</Button>
									)}
								</div>
							))}
						</details>
					);
				})}
			{(type === "All types" || type === "Links") && (
				<ResourceLinks
					sort={sort}
					key={source}
					initial={source}
					held={held}
					query={query}
					adding={linking}
					show={showLink}
				/>
			)}
			<Files
				held={held}
				query={query}
				uploading={uploading}
				type={type}
				sort={sort}
				creating={makeFolder}
				picking={onlyReports}
				close={() => {
					upload(false);
					folder(false);
					reports(false);
				}}
			/>
			<ErrorLine text={action.error} />
		</section>
	);
}

function withoutFolder(config: Props["held"]["data"]["config"]) {
	const { repository: _repository, ...rest } = config;
	return rest;
}
function Repository({ workspace, held }: Pick<Props, "workspace" | "held">) {
	const { config, links } = held.data,
		write = held.can.write,
		action = useAction(held);
	const repository = config.repository;
	function change(location?: typeof repository) {
		if (!write || action.pending) return;
		action.run((ctx) =>
			write.configure(
				location
					? { ...config, repository: location, repoAccess: false }
					: { ...withoutFolder(config), isolate: false, repoAccess: false },
				ctx,
			),
		);
	}
	if (!write && !repository) return null;
	return (
		<div className="qp-repository">
			<LocationPicker
				workspace={workspace}
				look="pill"
				empty={messages.message("chooseFolder")}
				value={repository ?? null}
				onChange={write && !action.pending ? change : undefined}
			/>
			{repository && (
				<>
					<small>
						{held.data.config.isolate
							? "New workers use separate Git worktrees."
							: "New sessions share this folder. Assignments run one at a time."}
					</small>
					{write && (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={action.pending}
							onClick={() => change()}
						>
							Unlink folder
						</Button>
					)}
				</>
			)}
			{action.pending && <small>Saving folder...</small>}
			{links.length > 0 && (
				<small>
					Changes apply to new sessions only. Existing sessions keep their
					folders.
				</small>
			)}
			<ErrorLine text={action.error} />
		</div>
	);
}
function ChatReferences({
	workspace,
	held,
}: Pick<Props, "workspace" | "held">) {
	const source = useWorkspace(workspace, ["children"] as const);
	const links = useLinks(),
		write = held.can.write,
		action = useAction(held);
	if (source.kind !== "ready") return null;
	const chats = source.held.data.children.rows.filter(
		(r) =>
			r.kind === SessionWorkspace.name &&
			r.presence.kind === "present" &&
			held.data.folders.includes(r.workspace),
	);
	if (!chats.length) return null;
	return (
		<section className="qp-linked-chats">
			<h3>Linked chats</h3>
			{chats.map((chat) => (
				<div key={chat.workspace} className="qp-folder">
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						onClick={() =>
							links.open(
								{ kind: "workspace", workspace: chat.workspace },
								{ kind: "app", app: CodingApp },
							)
						}
					>
						<ChatBubbleIcon />
						{chat.name}
					</Button>
					{write && (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={action.pending}
							aria-label={`Unlink ${chat.name}`}
							onClick={() =>
								action.run((ctx) =>
									write.folder(
										{ workspace: chat.workspace, linked: false },
										ctx,
									),
								)
							}
						>
							Unlink
						</Button>
					)}
				</div>
			))}
			<small>Only people with existing access can open these chats.</small>
			<ErrorLine text={action.error} />
		</section>
	);
}
function FolderLinks({ workspace, held }: Pick<Props, "workspace" | "held">) {
	const source = useWorkspace(workspace, ["children"] as const);
	const [query, search] = useState("");
	const rows =
		source.kind === "ready"
			? source.held.data.children.rows
					.filter(
						(r) =>
							r.kind === Project.name &&
							r.presence.kind === "present" &&
							r.name.toLowerCase().includes(query.trim().toLowerCase()),
					)
					.sort((a, b) => a.name.localeCompare(b.name))
			: [];
	const linked = held.data.folders;
	return (
		<section>
			<ChatReferences workspace={workspace} held={held} />
			<h3>
				Coding project references ·{" "}
				{rows.filter((r) => linked.includes(r.workspace)).length}
			</h3>
			{source.kind === "ready" ? (
				<>
					{rows
						.filter((r) => linked.includes(r.workspace))
						.map((r) => (
							<Folder
								key={r.workspace}
								workspace={r.workspace}
								held={held}
								name={r.name}
							/>
						))}
					<details>
						<summary>Link a Coding project</summary>
						<Search
							rootClassName="qp-search-field"
							type="search"
							aria-label="Search folders"
							placeholder="Search folders"
							value={query}
							onChange={(e) => search(e.target.value)}
						/>
						{!rows.length && (
							<p>
								No matching Coding projects. Create a project with a local
								folder from New.
							</p>
						)}
						{rows
							.filter((r) => !linked.includes(r.workspace))
							.map((r) => (
								<Folder
									key={r.workspace}
									workspace={r.workspace}
									held={held}
									name={r.name}
								/>
							))}
						<small>
							Opens the original project. This never grants file access or
							redirects workers.
						</small>
					</details>
				</>
			) : (
				<p>
					{source.kind === "loading"
						? "Loading folders…"
						: "Folders unavailable."}
				</p>
			)}
		</section>
	);
}
function Folder({
	workspace,
	held,
	name,
}: Pick<Props, "workspace" | "held"> & { name: string }) {
	const nearest = useNearestDefaults(workspace);
	const target = nearest.kind === "ready" ? nearest.defaults?.location : null;
	const links = useLinks(),
		write = held.can.write,
		action = useAction(held);
	const linked = held.data.folders.includes(workspace);
	return (
		<div className="qp-folder">
			<Button
				hierarchy="secondary"
				density="compact"
				type="button"
				onClick={() => links.open({ kind: "workspace", workspace })}
			>
				<FolderIcon />
				{name}
			</Button>
			{write && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					disabled={action.pending}
					onClick={() =>
						action.run((ctx) =>
							write.folder({ workspace, linked: !linked }, ctx),
						)
					}
				>
					{linked ? "Remove reference" : "Link folder"}
				</Button>
			)}
			{target?.kind === "folder" && (
				<>
					<small>{target.location.folder}</small>
					{write && linked && (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={action.pending}
							onClick={() =>
								action.run((ctx) =>
									write.configure(
										{ ...held.data.config, repository: target.location },
										ctx,
									),
								)
							}
						>
							Use as working folder
						</Button>
					)}
				</>
			)}
			<ErrorLine text={action.error} />
		</div>
	);
}

function ProjectMail({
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

type OtherProps = {
	held: Props["held"];
	target: import("@earendil-works/pi-roam/v1").ThingId;
};
function RepoReader({ held, target }: OtherProps) {
	const work = useAction(held),
		write = held.can.write;
	const [page, set] = useState<FilePage>(),
		[path, enter] = useState(""),
		[query, search] = useState(""),
		[question, ask] = useState(""),
		[offset, move] = useState(0),
		[sent, confirm] = useState(false);
	const run = work.run;
	const cancel = useRef(false);
	const [scanning, mark] = useState(false),
		[progress, describe] = useState(""),
		[matches, found] = useState<
			Array<{ path: string; line: string; offset: number }>
		>([]);
	useEffect(
		() => () => {
			cancel.current = true;
		},
		[],
	);
	function scan() {
		if (!write || !query.trim() || work.pending) return;
		cancel.current = false;
		found([]);
		set(undefined);
		confirm(false);
		void run(async (ctx) => {
			mark(true);
			try {
				await scanRepository(write, ctx, target, query, cancel, describe, (m) =>
					found((old) => [...old, m]),
				);
			} finally {
				mark(false);
			}
		});
	}
	function browse(path: string, query = "", offset = 0, send = false) {
		if (!write) return;
		confirm(false);
		void run(async (ctx) => {
			const data = await write.browse(
				{
					target,
					path,
					query,
					offset,
					...(send && page
						? {
								revision: page.revision,
								expected: page.text,
								ask: question,
								request: crypto.randomUUID(),
							}
						: {}),
				},
				ctx,
			);
			set(data);
			enter(path);
			search(query);
			move(offset);
			confirm(send);
			ask("");
		});
	}
	useEffect(() => {
		if (!write) return;
		void run(async (ctx) =>
			set(await write.browse({ target, path: "", query: "", offset: 0 }, ctx)),
		);
	}, [write, target, run]);
	const up = page?.path.split("/").slice(0, -1).join("/") ?? "";
	return (
		<section className="qp-remote">
			<form
				className="qp-lookup"
				onSubmit={(e) => {
					e.preventDefault();
					set(undefined);
					found([]);
					describe("");
					browse(path.trim(), query);
				}}
			>
				<Input
					aria-label="Repository path"
					value={path}
					onChange={(e) => enter(e.target.value)}
					placeholder="Repository root"
				/>
				<Search
					rootClassName="qp-search-field"
					type="search"
					aria-label="Find files"
					placeholder="File name or source text"
					maxLength={200}
					value={query}
					onChange={(e) => search(e.target.value)}
				/>
				<div className="qp-form-actions">
					<Button
						hierarchy="primary"
						density="compact"
						type="submit"
						disabled={work.pending}
					>
						Open
					</Button>
					{scanning ? (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() => {
								cancel.current = true;
							}}
						>
							Stop search
						</Button>
					) : (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={work.pending || !query.trim()}
							onClick={scan}
						>
							Search all text
						</Button>
					)}
				</div>
			</form>
			<ErrorLine text={work.error} />
			<output>{progress}</output>
			{!page &&
				matches.map((m) => (
					<Button
						hierarchy="tertiary"
						density="compact"
						key={m.path}
						className="qp-entry"
						type="button"
						disabled={work.pending}
						onClick={() => browse(m.path, "", m.offset)}
					>
						{m.path} · {m.line}
					</Button>
				))}
			{page && (
				<>
					<div className="qp-line">
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={work.pending}
							onClick={() => browse("")}
						>
							Root
						</Button>
						{page.path && (
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={work.pending}
								onClick={() => browse(up)}
							>
								Up
							</Button>
						)}
						<strong>{page.path || "Repository files"}</strong>
					</div>
					{page.file ? (
						<>
							<pre>{page.text}</pre>
							<div className="qp-line">
								{offset > 0 && (
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={work.pending}
										onClick={() => browse(page.path, "", offset - 12000)}
									>
										Previous excerpt
									</Button>
								)}
								{page.partial && (
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={work.pending}
										onClick={() => browse(page.path, "", offset + 12000)}
									>
										Next excerpt
									</Button>
								)}
							</div>
							<TextArea
								aria-label="File question"
								value={question}
								onChange={(e) => ask(e.target.value)}
								maxLength={2000}
								placeholder="Ask about this excerpt…"
								rows={2}
							/>
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={!question.trim() || work.pending}
								onClick={() => browse(page.path, "", offset, true)}
							>
								Send excerpt to coordinator
							</Button>
							{sent && <output>Excerpt sent to this conversation.</output>}
						</>
					) : (
						<>
							{page.entries.map((e) => (
								<Button
									hierarchy="tertiary"
									density="compact"
									type="button"
									className="qp-entry"
									disabled={work.pending}
									key={e.path}
									onClick={() => browse(e.path)}
								>
									{e.path}
									{e.kind === "directory" ? "/" : ""}
								</Button>
							))}
							{!page.entries.length && <p>No matching files.</p>}
							{!query && offset > 0 && (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									onClick={() => browse(page.path, "", offset - 200)}
								>
									Previous files
								</Button>
							)}
							{!query && page.partial && (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									onClick={() => browse(page.path, "", offset + 200)}
								>
									More files
								</Button>
							)}
							{query && page.partial && (
								<small>
									Partial results. Refine the search or open a relative path.
								</small>
							)}
						</>
					)}
				</>
			)}
		</section>
	);
}
function RemoteThreads({ held, target }: OtherProps) {
	const work = useAction(held),
		write = held.can.write;
	const [threads, set] = useState<Threads>([]),
		[id, select] = useState(""),
		[title, edit] = useState(""),
		[result, tell] = useState(""),
		[confirm, choose] = useState<"Stop" | "Rename" | "Archive" | "Restore">();
	const run = work.run;
	const current = threads.find((r) => r.id === id);
	const load = useCallback(() => {
		if (!write) return;
		set([]);
		choose(undefined);
		tell("");
		void run(async (ctx) => set(await write.remoteThreads({ target }, ctx)));
	}, [target, write, run]);
	useEffect(load, [load]);
	function apply() {
		if (!current || !confirm || !write) return;
		tell("");
		void run(async (ctx) => {
			const rows = await write.remoteThreads(
				{
					target,
					change: {
						id,
						action: confirm,
						title: confirm === "Rename" ? title.trim() : current.title,
						expected: current.title,
					},
				},
				ctx,
			);
			set(rows);
			tell(
				confirm === "Stop"
					? "Stop requested. Review the worker before releasing its assignment."
					: confirm === "Rename"
						? "Thread renamed."
						: confirm === "Archive"
							? "Thread archived."
							: "Thread restored.",
			);
			choose(undefined);
			edit("");
		});
	}
	return (
		<section className="qp-remote">
			<div className="qp-line">
				<Choice
					label="Remote thread"
					value={id}
					onPick={(next) => {
						select(next);
						choose(undefined);
						edit("");
						tell("");
					}}
					options={[
						{ value: "", label: "Choose a thread" },
						...threads.map((t) => ({
							value: t.id,
							label: `${t.archived ? "Archived" : t.status} · ${t.title}`,
						})),
					]}
				/>
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={load}
					disabled={work.pending}
				>
					Refresh
				</Button>
			</div>
			{current && (
				<>
					<strong title={current.title}>{current.title}</strong>
					{!confirm ? (
						<div className="qp-line">
							{current.archived ? (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									onClick={() => choose("Restore")}
								>
									Restore thread
								</Button>
							) : (
								<>
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() => choose("Rename")}
									>
										Rename thread
									</Button>
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() => choose("Stop")}
									>
										Stop worker
									</Button>
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() => choose("Archive")}
									>
										Archive thread
									</Button>
								</>
							)}
						</div>
					) : (
						<div className="qp-line">
							{confirm === "Rename" && (
								<Input
									aria-label="New thread name"
									maxLength={200}
									placeholder="New thread name"
									value={title}
									onChange={(e) => edit(e.target.value)}
								/>
							)}
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={
									work.pending || (confirm === "Rename" && !title.trim())
								}
								onClick={apply}
							>
								Confirm {confirm.toLowerCase()}
							</Button>
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={work.pending}
								onClick={() => choose(undefined)}
							>
								Cancel
							</Button>
						</div>
					)}
				</>
			)}
			<output>{result}</output>
			<ErrorLine text={work.error} />
		</section>
	);
}

function useChatActions({
	held,
	open,
}: {
	held: Props["held"];
	open: boolean;
}) {
	const write = held.can.write;
	const action = useAction(held),
		monitor = useAction(held),
		status = useAction(held);
	const [state, set] = useState<BackgroundStatus>();
	const [installed, mark] = useState(false);
	useEffect(() => {
		if (!open || !write || installed) return;
		void status.run(async (ctx) =>
			mark(await write.enableActions({ checkOnly: true }, ctx)),
		);
	}, [open, write, status.run, installed]);
	useEffect(() => {
		if (!write) return;
		let live = true;
		const load = (command: "Attach" | "Status") =>
			monitor.run(async (ctx) => {
				const current = await write.background({ command }, ctx);
				if (live) set(current);
			});
		void load("Attach");
		const id = setInterval(() => {
			void load("Status");
		}, 1500);
		return () => {
			live = false;
			clearInterval(id);
		};
	}, [write, monitor.run]);
	const control = (command: "Pause" | "Resume" | "Cancel") =>
		write &&
		action.run(async (ctx) => set(await write.background({ command }, ctx)));
	const pending = state?.pending;
	return {
		install: () =>
			write &&
			action.run(async (ctx) => {
				await write.enableActions({ checkOnly: false }, ctx);
				mark(true);
			}),
		installed,
		settings: state && (
			<div className="qp-mail-status">
				<small>
					{state.enabled
						? "Background actions stay on when you close this tab."
						: "Background actions paused. Sessions may still run."}
				</small>
				{state.completed > 0 && (
					<small>
						Last delivery{" "}
						<time dateTime={new Date(state.completed).toISOString()}>
							{new Date(state.completed).toLocaleTimeString("en-GB")}
						</time>
					</small>
				)}
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					aria-label={
						state.enabled
							? "Pause background actions"
							: "Resume background actions"
					}
					disabled={action.pending}
					onClick={() => control(state.enabled ? "Pause" : "Resume")}
				>
					{state.enabled ? "Pause" : "Resume"}
				</Button>
			</div>
		),
		feedback: (
			<>
				{pending && (
					<div className="qp-confirm">
						<strong>
							{pending.action} · {pending.name} · {pending.expected}
							{pending.action === "Rename" ? ` → ${pending.title}` : ""}
						</strong>
						<div>
							Reply <code>{pending.token}</code> within 3 minutes. Any other
							message cancels.
						</div>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() => control("Cancel")}
						>
							Cancel request
						</Button>
					</div>
				)}
				{(state?.working || state?.notice) && (
					<output className="qp-action-note">
						{state.working || state.notice}
						{state.working.startsWith("Searching") && (
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								onClick={() => control("Cancel")}
							>
								Stop search
							</Button>
						)}
					</output>
				)}
				<ErrorLine text={action.error || monitor.error} />
			</>
		),
	};
}

function ToolButton({ children, title, ...props }: IconButtonProps) {
	return (
		<Tooltip.Root>
			<Tooltip.Trigger render={<IconButton {...props} />}>
				{children}
			</Tooltip.Trigger>
			<Tooltip.Portal>
				<Tooltip.Positioner side="bottom">
					<Tooltip.Popup>{title ?? props["aria-label"]}</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	);
}
