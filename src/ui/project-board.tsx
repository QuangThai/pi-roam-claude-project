import { readDraft, writeDraft } from "./drafts.ts";
import { useDiscard } from "./components/discard.tsx";
import { useTabStrip } from "./threads/tab-strip.ts";
import { groups, dateOf, dateLabel, threadList } from "./threads/list.ts";
import { PlanReview } from "./plan-review.tsx";
import {
	Button,
	IconButton,
	Input,
	Modal,
	Search,
	Tabs,
	TextArea,
} from "@earendil-works/elanor-react";
import { CodingApp } from "@earendil-works/pi-roam/v1/coding";
import {
	AddIcon,
	CheckIcon,
	ChevronLeftIcon,
	CloseIcon,
	CloudIcon,
	DockToRightIcon,
	ErrorLine,
	InboxIcon,
	MemoryIcon,
	Menu,
	MenuBookIcon,
	MoreHorizIcon,
	Popover,
	SettingsIcon,
	useAction,
	useMe,
	usePopup,
	useNarrowViewport,
	createPortal,
	useLinks,
	useThings,
} from "@earendil-works/pi-roam/v1/web";
import { useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Autonomy, Batches, useControl } from "./autonomy.tsx";
import { Choice } from "./choice.tsx";
import { standard, statuses } from "../../contract.ts";
import { Memory } from "./memory.tsx";
import { Schedules } from "./schedules.tsx";
import { PullPanel } from "./pull-panel.tsx";
import { useThreadOverview } from "./threads/overview.ts";
import { IconPicker, ProjectIcon } from "./components/project-icon.tsx";
import {
	browse,
	projectRequested,
	projectScope,
	storeProject,
} from "./library/navigation.ts";
import { WorktreeReview } from "./review.tsx";
import type { SessionId } from "@earendil-works/pi-roam/v1";

import { Conversation } from "./conversation.tsx";
import {
	firstOffered,
	ModelPicker,
	useSessionModels,
} from "@earendil-works/pi-roam/v1/web/providers";
import type { Props } from "./board-types.ts";
import { ToolButton } from "./components/tool-button.tsx";
import { Progress, ThreadCount, TaskList } from "./threads/tasks.tsx";
import { Assignment } from "./threads/assignment.tsx";
import { Materials } from "./context/materials.tsx";
import { Repository, FolderLinks } from "./context/repositories.tsx";
import { ProjectMail } from "./coordinator/project-mail.tsx";
import { RepoReader } from "./coordinator/remote.tsx";
import { BackgroundSettings } from "./coordinator/background.tsx";
import { UsageReport } from "./usage.tsx";

import { ProjectPreferences } from "./project-preferences.tsx";

export function ProjectBoard(props: Props) {
	const person = useMe();
	return (
		<ScopedBoard
			key={JSON.stringify([
				props.workspace,
				props.thing,
				person?.kind === "person" ? person.person : "",
			])}
			{...props}
		/>
	);
}
function ScopedBoard(props: Props) {
	const { held, workspace, thing } = props;
	const { config, runs } = held.data;
	const {
		make,
		threads,
		threadIds,
		sessions,
		latest,
		targets,
		counts,
		annotated,
		coordinatorAttention,
	} = useThreadOverview(props);
	const navigate = useLinks();
	const write = held.can.write;
	const action = useAction(held);
	const offered = useSessionModels(workspace, "new");
	const models = offered.kind === "ready" ? offered.rows : undefined;
	const nearest = useNearestDefaults(workspace);
	const defaultModel =
		nearest.kind === "ready"
			? (nearest.defaults?.model ?? firstOffered(models))
			: null;
	const [route, routeTo] = useState({ id: "", message: "", request: "" });
	const positions = useRef(new Map<SessionId, number>());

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
	const scope =
		me?.kind === "person" ? JSON.stringify([workspace, thing, me.person]) : "";
	const draftKey = (field: string) =>
		scope ? `qp.draft.${field}${scope}` : "";
	const [draft, edit] = useState(() =>
		readDraft<string>(draftKey("thread"), ""),
	);
	useEffect(() => {
		writeDraft(draftKey("thread"), draft);
	}, [draft, scope]);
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

	const discard = useDiscard();
	const returnTo = useRef<HTMLElement | null>(null);
	const overviewOrigin = useRef<HTMLButtonElement | null>(null);
	const overviewButton = useRef<HTMLButtonElement>(null);
	const [invalidLimit, setInvalidLimit] = useState(false);
	const limitInput = useRef<HTMLInputElement>(null);
	const [settingsOpen, setSettingsOpen] = useState(false);
	useLayoutEffect(() => {
		if (!settingsOpen) return;
		const nav = settings.current?.querySelector("nav");
		if (!nav) return;
		const reveal = () => {
			if (nav.scrollWidth > nav.clientWidth)
				(
					nav.querySelector(":focus") ??
					nav.querySelector('[aria-pressed="true"]')
				)?.scrollIntoView({ inline: "nearest", block: "nearest" });
		};
		reveal();
		const resize = new ResizeObserver(reveal);
		resize.observe(nav);
		return () => resize.disconnect();
	}, [section, settingsOpen]);
	function closeSettings() {
		setInvalidLimit(false);
		writeDraft(draftKey("settings"));
		if (!returnTo.current?.getClientRects().length) {
			const buttons = overview.current
				?.closest(".qp-columns")
				?.querySelectorAll<HTMLElement>(
					'button[aria-label="Project settings"]',
				);
			returnTo.current =
				Array.from(buttons ?? []).find((b) => b.getClientRects().length) ??
				overviewButton.current;
		}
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
		const trigger = overviewOrigin.current;
		overviewOrigin.current = null;
		requestAnimationFrame(() =>
			(trigger?.getClientRects().length
				? trigger
				: overviewButton.current
			)?.focus(),
		);
	}

	const returnPosition = useRef(0);
	const reportOrigin = useRef<{
		button: HTMLButtonElement;
		overview: boolean;
	} | null>(null);
	const closedGroups = useRef(new Set<string>());

	const reports = useMemo(
		() =>
			runs.filter(
				(r) =>
					r.report && threadIds.has(r.id) && (!selected || r.id === selected),
			),
		[runs, threadIds, selected],
	);
	const replies = useRef(
		new Map<string, { message: string; request: string }>(),
	);
	const [, refreshReply] = useState(0);
	const replyText = replies.current.get(selected)?.message ?? "";
	const [tab, open] = useState("Threads");
	const [memoryOpened, showMemory] = useState(false);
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
	function restoreSettings() {
		const saved = readDraft<Pick<
			typeof config,
			"guide" | "goal" | "notes" | "revision"
		> | null>(draftKey("settings"), null);
		if (!saved || saved.revision !== config.revision || !write) return config;
		return {
			...config,
			guide: saved.guide,
			notes: saved.notes,
			goal: saved.goal,
		};
	}
	useEffect(() => {
		if (!settingsOpen) return;
		const { guide, goal, notes, revision } = prefs;
		const base = settingsBase.current.prefs;
		writeDraft(
			draftKey("settings"),
			guide !== base.guide || goal !== base.goal || notes !== base.notes
				? { guide, goal, notes, revision }
				: undefined,
		);
	}, [settingsOpen, prefs, scope]);
	function settingsDirty() {
		const changed = (a: unknown, b: unknown) =>
			a !== b && JSON.stringify(a) !== JSON.stringify(b);
		return (
			changed(prefs, settingsBase.current.prefs) ||
			changed(automationPrefs, settingsBase.current.automation) ||
			changed(ruleDraft, rules)
		);
	}
	function manageName() {
		discard.dismiss(settingsDirty(), () => {
			closeSettings();
			navigate.open({ kind: "thing", workspace, thing }, { kind: "settings" });
		});
	}
	function requestClose() {
		if (!action.pending) discard.dismiss(settingsDirty(), closeSettings);
	}
	const [confirmArchive, confirm] = useState(false);
	const [notice, notify] = useState("");
	const busy = useRef(false);
	const [reviewPlan, setReviewPlan] = useState(false);

	const batchIds = useRef(new Map<string, string>());
	function taskId(title: string, batch: boolean) {
		const key = title.trim();
		const pending = batch
			? threads.find(
					(t) => t.title === key && t.status === "Open" && !sessions.has(t.id),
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
	const tabStrip = useTabStrip(overviewTab, visible, scheduleOpen);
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
	const session = (id: string) => sessions.get(id);
	const [mailView, setMailView] = useState<"messages" | "workflows" | null>(
		null,
	);
	const [awaiting, setAwaiting] = useState(false);
	const active = session("coordinator"),
		worker = session(selected);
	const overview = useRef<HTMLElement>(null);
	const [folded, foldDetails] = useState(false);
	const detailsVisible = options && !folded;
	useLayoutEffect(() => {
		const pane = workerPane.current;
		if (!pane || !worker || !visible) return;
		let short: boolean | undefined;
		const observer = new ResizeObserver(() => {
			const next = pane.clientHeight < 460;
			if (next !== short) {
				short = next;
				foldDetails(
					next && !pane.querySelector(".qp-todos :focus, .qp-run :focus"),
				);
			}
		});
		observer.observe(pane);
		return () => observer.disconnect();
	}, [worker, visible]);
	// Resize only the visible project pane. Do not scroll the entire host page.
	useLayoutEffect(() => {
		const panes = [
			overview.current,
			workerPane.current,
			settings.current,
		].filter((el): el is HTMLElement => !!el);
		let frame = 0;
		const observer = new ResizeObserver(() => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => {
				const target = document.activeElement;
				if (
					!(target instanceof HTMLElement) ||
					!target.matches(
						'input, textarea, [contenteditable="true"], [role="textbox"]',
					)
				)
					return;
				const pane = panes.find((p) => p.contains(target));
				if (!pane || !target.getClientRects().length) return;
				const rect = target.getBoundingClientRect(),
					bounds = pane.getBoundingClientRect();
				if (
					rect.top < bounds.top ||
					rect.bottom > bounds.bottom ||
					rect.bottom > innerHeight ||
					rect.top < 0
				)
					target.scrollIntoView({ block: "center", inline: "nearest" });
			});
		});
		for (const pane of panes) observer.observe(pane);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
		};
	}, [selected, visible, settingsOpen, tab]);
	useEffect(() => {
		const key = `qp.open.${thing}`;
		function visit(target: string) {
			settingsBase.current = {
				prefs: config,
				automation: control?.prefs ?? standard,
			};
			update(restoreSettings());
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
			update(restoreSettings());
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
		if (name === "Memory") showMemory(true);
		const keepWorker =
			selected &&
			(name === "Context" || (tab === "Context" && name === "Threads"));
		open(name);
		if (!keepWorker) pick("");
		toggle(true);
	};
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
								["Reports received", "Ready for review"].includes(t.label)),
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
		if (tab !== "Threads" || (selected && selected === lastWorker.current))
			return;
		if (!selected && reportOrigin.current) {
			const origin = reportOrigin.current;
			reportOrigin.current = null;
			origin.button.focus({ preventScroll: true });
		} else if (!selected && overview.current) {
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
	const { headings, visibleGroups, buckets, sequence } = useMemo(
		() =>
			threadList(annotated, {
				query,
				filter,
				sortBy,
				groupBy,
				groupOrder,
				pins,
			}),
		[annotated, query, filter, sortBy, groupBy, groupOrder, pins],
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
										<span className="qp-session-name">
											{!place && !narrow
												? projectName || "Coordinator"
												: "Coordinator"}
										</span>
										<span className="qp-chat-name">Chat</span>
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
							className="qp-top-settings"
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
							aria-label={visible ? "Hide overview" : undefined}
							onClick={() => {
								if (visible) hideOverview();
								else {
									overviewOrigin.current = overviewButton.current;
									if (window.innerWidth <= 900) display("Threads");
									else toggle(true);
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
							<span className="qp-mobile-name">Threads</span>
							{alerts > 0 && <small aria-hidden="true">{alerts}</small>}
						</Button>
						<Button
							type="button"
							hierarchy="tertiary"
							density="compact"
							className="qp-mobile-context"
							onClick={(event) => {
								overviewOrigin.current = event.currentTarget;
								display("Context");
								requestAnimationFrame(() =>
									overview.current
										?.querySelector<HTMLButtonElement>("[aria-selected=true]")
										?.focus(),
								);
							}}
						>
							Context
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
							visit={(id, button) => {
								if (!threadIds.has(id)) return;
								reportOrigin.current = { button, overview: visible };
								display("Threads");
								pick(id);
							}}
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
				{current && visible && (tab === "Threads" || tab === "Context") && (
					<aside
						inert={settingsOpen}
						onKeyDown={(e) => {
							if (e.key === "Escape" && detailsVisible && !popup)
								showOptions(false);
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
						data-options={detailsVisible}
						data-folded={folded && options}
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
										if (reportOrigin.current)
											toggle(
												reportOrigin.current.overview &&
													window.innerWidth > 900,
											);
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
															foldDetails(false);
															showOptions(!detailsVisible);
															workerPane.current?.scrollTo(0, 0);
														}}
													>
														{detailsVisible
															? "Hide thread details"
															: "Thread details"}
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
										key={`assignment-${worker}-${latest.get(selected)?.request}`}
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
											if (name === overviewTab && tab !== name) display(name);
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
							{memoryOpened && (
								<Memory
									key={scope}
									draftKey={draftKey("memory")}
									held={held}
									hidden={tab !== "Memory"}
								/>
							)}
							{scheduleOpen && (
								<div
									className="qp-schedule-pane"
									hidden={tab !== "Scheduled tasks"}
								>
									<Schedules
										key={scope}
										draftKey={draftKey("schedule")}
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
							) : tab === "Memory" || tab === "Scheduled tasks" ? null : tab ===
								"Context" ? (
								<div className="qp-context">
									<Materials
										instructions={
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
										}
										workspace={workspace}
										held={held}
										repositories={
											<div className="qp-repositories">
												<h3>Repositories</h3>
												<Repository workspace={workspace} held={held} />
												<details>
													<summary>Working folder settings</summary>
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
												</details>
											</div>
										}
									/>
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
									{!sequence.length && (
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
									{visibleGroups.map((status) => {
										const group = buckets.get(status) ?? [];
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
																<ThreadCount count={counts.get(t.id)} />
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
					onOpenChange={(next, details) => {
						if (!next) {
							details.cancel();
							requestClose();
						}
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
										{discard.prompt}
										<strong>
											Project settings
											{settingsDirty() && (
												<small className="qp-unsaved">Unsaved</small>
											)}
										</strong>
										<ToolButton
											hierarchy="tertiary"
											density="compact"
											type="button"
											aria-label="Close settings"
											onClick={requestClose}
											disabled={action.pending}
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
														aria-describedby={
															name === "General" && invalidLimit
																? "qp-limit-error"
																: undefined
														}
														onFocus={(e) =>
															e.currentTarget.scrollIntoView({
																block: "nearest",
																inline: "nearest",
															})
														}
														onClick={() => {
															sectionTo(name);
															settings.current
																?.querySelector("form")
																?.scrollTo(0, 0);
														}}
													>
														<Icon />
														{name}
														{name === "General" && invalidLimit && (
															<span
																aria-hidden="true"
																className="qp-error-mark"
															>
																!
															</span>
														)}
													</Button>
												);
											})}
										</nav>
										<form
											className="qp-prefs"
											onInvalid={(event) => {
												if (event.target !== limitInput.current) return;
												event.preventDefault();
												setInvalidLimit(true);
												sectionTo("General");
												requestAnimationFrame(() => {
													const field = limitInput.current;
													field?.focus({ preventScroll: true });
													field?.scrollIntoView({
														block: "center",
														inline: "nearest",
													});
												});
											}}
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
														disabled={action.pending}
														title={projectName || "Manage name"}
														onClick={manageName}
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
														ref={limitInput}
														onBlur={(e) =>
															setInvalidLimit(!e.currentTarget.validity.valid)
														}
														aria-invalid={invalidLimit}
														aria-describedby={
															invalidLimit ? "qp-limit-error" : undefined
														}
														onInput={(e) => {
															if (e.currentTarget.validity.valid)
																setInvalidLimit(false);
														}}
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
													{invalidLimit && (
														<small
															className="qp-field-error"
															role="alert"
															id="qp-limit-error"
														>
															Enter a whole number from 1 to 6.
														</small>
													)}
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
											<ProjectPreferences
												section={section}
												prefs={prefs}
												update={update}
												ruleDraft={ruleDraft}
												changeRules={changeRules}
												dirty={settingsDirty()}
												savedNotes={config.notes}
												open={(tab) => {
													closeSettings();
													display(tab);
													if (tab === "Context")
														requestAnimationFrame(() =>
															overview.current
																?.querySelector(".qp-repository")
																?.scrollIntoView({ block: "center" }),
														);
												}}
											/>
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
											<section
												className="qp-advanced"
												hidden={section !== "Advanced"}
											>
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

												{active && write && section === "Advanced" && (
													<BackgroundSettings held={held} />
												)}
												<Button
													hierarchy="secondary"
													density="compact"
													type="button"
													disabled={action.pending}
													onClick={manageName}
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
