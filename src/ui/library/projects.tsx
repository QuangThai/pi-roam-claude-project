import { readDraft, writeDraft } from "../drafts.ts";
import { useDiscard } from "../components/discard.tsx";
import {
	Button,
	IconButton,
	Input,
	Modal,
	Search,
	TextArea,
} from "@earendil-works/elanor-react";
import {
	idOf,
	PI_WORKSPACE,
	type ThingId,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { CodingApp, Project } from "@earendil-works/pi-roam/v1/coding";
import type { Location } from "@earendil-works/pi-roam/v1/harness";
import { DocumentKind } from "@earendil-works/pi-roam/v1/markdown-documents";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	AddIcon,
	ArchiveIcon,
	CallSplitIcon,
	ChatBubbleIcon,
	CheckIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	CloseIcon,
	CloudIcon,
	ErrorLine,
	FolderIcon,
	Menu,
	MenuBookIcon,
	MoreHorizIcon,
	SearchIcon,
	UploadFileIcon,
	useAction,
	useLinks,
	useMe,
	usePopup,
	useThing,
	useThings,
	useHost,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { LocationPicker } from "@earendil-works/pi-roam/v1/web/sessions";
import {
	type ReactNode,
	useMemo,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { useProjectBoards } from "./boards.tsx";
import { resourceUrl, uploadIssue } from "../../core/library.ts";
import { messages } from "../../../plugin.ts";
import { activityDate, projectActivity } from "../../core/project-cards.ts";
import { ProjectGrid } from "./project-grid.tsx";
import { type Asset, Board } from "../../../contract.ts";
import { projectFile } from "../files.tsx";
import { ProjectIcon, IconPicker } from "../components/project-icon.tsx";
import {
	read,
	projectScope,
	readFlag,
	storeProject,
	useRailRefresh,
	useProjectFolds,
	requestProject,
	openLibrary,
} from "./navigation.ts";

const monthDay = new Intl.DateTimeFormat("en", {
	month: "short",
	day: "numeric",
});
const fullDate = new Intl.DateTimeFormat("en", {
	month: "short",
	day: "numeric",
	year: "numeric",
});
// Older projects only have a local creation record on the device that made them.
// The host uses UUIDv7 for new thing IDs. Other ID formats carry no date.
function createdTime(thing: string, recorded: string | null) {
	if (recorded && Number.isFinite(Number(recorded))) return Number(recorded);
	if (
		!/^[a-f0-9]{8}-[a-f0-9]{4}-7[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
			thing,
		)
	)
		return 0;
	return Number.parseInt(thing.slice(0, 13).replace("-", ""), 16);
}
// The responsive shell unmounts the rail. Keep its modal in the page lifecycle.
export function LibraryHost() {
	const me = useMe();
	const [pins, show] = useState<boolean | null>(null);
	useEffect(() => {
		function open(e: Event) {
			show((e as CustomEvent).detail === true);
		}
		window.addEventListener(openLibrary, open);
		return () => window.removeEventListener(openLibrary, open);
	}, []);
	return pins === null ? null : (
		<LibraryPage
			key={me?.kind === "person" ? me.person : ""}
			page={false}
			initialPins={pins}
			onDismiss={() => show(null)}
		/>
	);
}
export function ProjectsPage() {
	return <LibraryPage page />;
}
type SourceName =
	| "menu"
	| "projects"
	| "chats"
	| "docs"
	| "drive"
	| "reports"
	| "";
type Selection = { id: WorkspaceId; name: string; chat: boolean };
type Attachment = { id: ThingId; name: string };
type DriveRef = { title: string; url: string };
type ReportCopy = { title: string; file: Asset };
function ChooseReport({
	thing,
	selected,
	choose,
}: {
	thing: ThingId;
	selected: ReportCopy[];
	choose: (value: ReportCopy) => void;
}) {
	const board = useThing(
		Board,
		PI_WORKSPACE,
		idOf(Board, { thing, kind: Board.name }),
		["runs", "threads"] as const,
	);
	if (board.kind !== "ready")
		return (
			<small>
				{board.kind === "loading"
					? "Loading reports..."
					: "Reports unavailable."}
			</small>
		);
	const { runs, threads } = board.held.data;
	const titles = new Map(threads.map((t) => [t.id, t.title]));
	const selectedIds = new Set(selected.map((item) => item.file.id));
	const available = runs.filter((r) => r.report.trim()).reverse();
	return (
		<>
			{!available.length && <small>No saved reports in this project.</small>}
			{available.map((r) => {
				const title = titles.get(r.id) ?? "Worker report";
				const file: Asset = {
					id: r.request,
					path: `Artifacts/${r.request}.md`,
					kind: "Artifact",
					content: r.report,
					mime: "text/markdown",
					at: Date.now(),
					pinned: false,
				};
				return (
					<Button
						hierarchy="tertiary"
						density="compact"
						type="button"
						className="qp-source-row"
						key={r.request}
						aria-pressed={selectedIds.has(r.request)}
						onClick={() => choose({ title, file })}
					>
						<MenuBookIcon />
						<span>
							{title}
							<small>{r.report.slice(0, 90)}</small>
						</span>
						{selectedIds.has(r.request) && <CheckIcon />}
					</Button>
				);
			})}
		</>
	);
}
function LibraryPage({
	page,
	initialPins = false,
	onDismiss,
}: {
	page: boolean;
	initialPins?: boolean;
	onDismiss?: () => void;
}) {
	const host = useHost();
	const root = useWorkspace(PI_WORKSPACE, read);
	const listed = useThings(PI_WORKSPACE);
	const held = root.kind === "ready" ? root.held : undefined;
	const make = held?.can.make,
		action = useAction(held),
		links = useLinks(),
		me = useMe();
	const dialog = useRef<HTMLDivElement>(null);
	const [repository, linkFolder] = useState<Location>();
	const [files, selectFiles] = useState<File[]>([]);
	const [source, pick] = useState<SourceName>("");
	const [find, match] = useState("");
	const [places, selectPlaces] = useState<Selection[]>([]);
	const [documents, selectDocs] = useState<Attachment[]>([]);
	const [drive, selectDrive] = useState<DriveRef[]>([]);
	const [driveName, setDriveName] = useState(""),
		[driveUrl, setDriveUrl] = useState("");
	const [reports, selectReports] = useState<ReportCopy[]>([]);
	const [origin, from] = useState<Attachment>();
	const plus = useRef<HTMLButtonElement>(null);
	const sourceBox = useRef<HTMLFieldSetElement>(null);
	const filesInput = useRef<HTMLInputElement>(null),
		folderInput = useRef<HTMLInputElement>(null);
	const nameInput = useRef<HTMLInputElement>(null);
	function selectSource(next: SourceName) {
		pick(next);
		match("");
		warn("");
		if (next !== "reports") from(undefined);
		requestAnimationFrame(() => {
			if (next === "") plus.current?.focus();
			else if (next !== "menu")
				sourceBox.current
					?.querySelector<HTMLInputElement>(".qp-source-picker input")
					?.focus();
		});
	}
	function addDrive() {
		try {
			const url = resourceUrl(driveUrl.trim(), "Drive folder");
			if (!driveName.trim()) throw Error("Enter a folder name.");
			if (drive.some((item) => item.url === url))
				throw Error("This folder is already linked.");
			selectDrive([...drive, { url, title: driveName.trim() }]);
			setDriveName("");
			setDriveUrl("");
			selectSource("");
		} catch (error) {
			warn(error instanceof Error ? error.message : "Check the folder URL.");
		}
	}
	function addPlace(item: Selection) {
		selectPlaces(
			places.some((p) => p.id === item.id)
				? places.filter((p) => p.id !== item.id)
				: [...places, item],
		);
	}

	const [message, warn] = useState("");
	function stage(input: HTMLInputElement) {
		const incoming = Array.from(input.files ?? []);
		input.value = "";
		const batch = [...files, ...incoming];
		selectSource("");
		if (
			new Set(batch.map((f) => f.webkitRelativePath || f.name)).size !==
			batch.length
		) {
			warn("File names must be unique within each folder.");
			return;
		}

		if (
			batch.length > 100 ||
			batch.some((f) => f.size > 1048576) ||
			batch.reduce((n, f) => n + f.size, 0) > 4000000
		) {
			warn("Choose up to 100 files, 1 MiB each and 4 MB total.");
			return;
		}
		warn("");
		selectFiles(batch);
	}
	const searchRef = useRef<HTMLInputElement>(null);
	const searchButton = useRef<HTMLButtonElement>(null);
	const [name, set] = useState(""),
		[goal, describe] = useState(""),
		[icon, choose] = useState(0);
	const onlyPinned = initialPins;
	const [browsing, setBrowsing] = useState(!page);
	function browseState(value: boolean) {
		setBrowsing(value);
		if (!value) onDismiss?.();
	}
	const [creating, create] = useState(false),
		[searching, showSearch] = useState(false),
		[query, search] = useState("");
	const [feedback, notify] = useState("");
	const listRoot = useRef<HTMLDivElement>(null);
	const [now, setNow] = useState(Date.now);
	const saved = projectScope(
		held?.data.info.workspace ?? PI_WORKSPACE,
		me?.kind === "person" ? me.person : "",
	);
	const creationKey = me?.kind === "person" ? `${saved}.newProject` : "";
	const [nameError, invalidName] = useState(false);
	useEffect(() => {
		if (creating)
			writeDraft(
				creationKey,
				name || goal || icon ? { name, goal, icon } : undefined,
			);
	}, [creating, creationKey, name, goal, icon]);
	const version = useRailRefresh(saved);
	const fold = useProjectFolds(saved);

	function remember(key: string, value: string) {
		try {
			storeProject(saved + key, value);
			return true;
		} catch {
			notify("Could not save the project preference.");
			return false;
		}
	}
	const all = listed.kind === "ready" ? listed.rows : [];
	const children = held?.data.children.rows;
	const sources = useMemo(
		() =>
			!creating
				? []
				: (children ?? [])
						.filter(
							(r) =>
								r.presence.kind === "present" &&
								(r.kind === SessionWorkspace.name || r.kind === Project.name),
						)
						.map((r) => ({
							id: r.workspace,
							name: r.name,
							chat: r.kind === SessionWorkspace.name,
							at:
								r.presence.kind === "present" ? (r.presence.touchedAt ?? 0) : 0,
						}))
						.sort((a, b) => b.at - a.at || a.name.localeCompare(b.name)),
		[children, creating],
	);
	const suggestions = !creating
		? []
		: sources
				.filter(
					(row) => !row.chat && !places.some((item) => item.id === row.id),
				)
				.slice(0, 3);
	const matches = (name: string) =>
		name.toLowerCase().includes(find.trim().toLowerCase());
	const candidates = !source
		? []
		: sources.filter(
				(row) => row.chat === (source === "chats") && matches(row.name),
			);
	const things = !source
		? []
		: all.filter(
				(r) =>
					r.kind === (source === "docs" ? DocumentKind.name : Board.name) &&
					r.letIn &&
					matches(r.name),
			);
	const attached =
		places.length +
		documents.length +
		drive.length +
		reports.length +
		files.length +
		Number(!!repository);
	useLayoutEffect(() => {
		if (!attached || source) return;
		const list = dialog.current?.querySelector(".qp-seed-list");
		if (list) list.scrollTop = list.scrollHeight;
	}, [attached, source]);
	const unfinished = !!(driveUrl.trim() || driveName.trim());
	useEffect(() => {
		if (creating) nameInput.current?.focus();
	}, [creating]);
	const discard = useDiscard();
	function cancelCreation(close = false) {
		discard.dismiss(
			creating &&
				!!(name.trim() || goal.trim() || icon || attached || unfinished),
			() => {
				resetCreation();
				if (page || close) browseState(false);
			},
		);
	}
	function resetCreation() {
		writeDraft(creationKey);
		invalidName(false);
		set("");
		describe("");
		choose(0);
		linkFolder(undefined);
		selectFiles([]);
		selectPlaces([]);
		selectDocs([]);
		selectDrive([]);
		setDriveName("");
		setDriveUrl("");
		selectReports([]);
		from(undefined);
		pick("");
		match("");
		warn("");
		create(false);
	}
	const visible = page || (!creating && browsing);
	const needle = query.trim().toLowerCase();
	useEffect(() => {
		if (!visible) return;
		setNow(Date.now());
		const timer = window.setInterval(() => setNow(Date.now()), 60000);
		return () => window.clearInterval(timer);
	}, [visible]);
	const year = new Date(now).getFullYear();
	const preferences = useMemo(() => {
		const read = (suffix: string) => readFlag(saved + suffix);
		const mode = read(".sort");
		const projects = visible
			? all.flatMap((r) => {
					if (r.kind !== Board.name) return [];
					const id = r.thing,
						pinned = read(`.pin.${id}`) === "1";
					if (onlyPinned && !pinned) return [];
					return [
						{
							...r,
							pref: {
								created: createdTime(id, read(`.created.${id}`)),
								pinned,
								unread: read(`.unread.${id}`) === "1",
								position: pinned ? Number(read(`.position.${id}`) ?? 1e6) : 1e6,
								opened:
									mode === "Opened" ? Number(read(`.seen.${id}`) ?? 0) : 0,
							},
						},
					];
				})
			: [];
		return {
			projects,
			mode:
				mode === "Created" || mode === "A to Z" || mode === "Opened"
					? mode
					: "Recent",
			compact: read(".compact") === "1",
			version,
		};
	}, [saved, all, visible, onlyPinned, version]);
	const { mode: sort, projects: projectRows } = preferences;
	const workspace = held?.data.info.workspace;
	// Wait for the workspace id. A provisional one would open every board twice.
	const params = useMemo(
		() =>
			workspace === undefined
				? []
				: projectRows.map((r) => ({ workspace, thing: r.thing })),
		[projectRows, workspace],
	);
	const { boards, followers } = useProjectBoards(params);
	const presence = useMemo(() => {
		const result = new Map<string, { time: number; attention: string }>();
		for (const child of children ?? [])
			if (child.presence.kind === "present")
				result.set(child.workspace, {
					time: child.presence.touchedAt ?? 0,
					attention: child.presence.attention ?? "",
				});
		return result;
	}, [children]);
	const ordered = useMemo(() => {
		const dates = new Map<number, string>();
		return projectRows
			.map((r, index) => {
				const board = boards[index];
				const current = board?.kind === "ready" ? board.held : undefined;
				const data = current?.data;
				const activity = new Map<string, string>();
				let updated = 0;
				for (const link of data?.links ?? []) {
					const session = presence.get(link.session);
					if (!session) continue;
					updated = Math.max(updated, session.time);
					if (session.attention) activity.set(link.id, session.attention);
				}
				for (const thread of data?.threads ?? [])
					updated = Math.max(updated, thread.created ?? 0);
				const pref = r.pref;
				const created = pref.created;
				const timestamp =
					sort === "Created"
						? created
						: sort === "Opened"
							? pref.opened
							: Math.max(created, updated);
				const isPinned = pref.pinned;
				const state = data?.archived
					? ""
					: projectActivity(data?.threads ?? [], activity);
				let dateText = dates.get(timestamp);
				if (dateText === undefined) {
					const date = new Date(timestamp);
					dateText =
						sort === "Opened" && !timestamp
							? "Not opened here"
							: !timestamp || !Number.isFinite(date.getTime())
								? "Date unavailable"
								: (date.getFullYear() === year ? monthDay : fullDate).format(
										date,
									);
					dates.set(timestamp, dateText);
				}
				return {
					...r,
					archived: data?.archived ?? false,
					editable: !!current?.can.write,
					icon: data?.config.icon,
					timestamp,
					isPinned,
					unread: pref.unread,
					position: pref.position,

					state,
					dateText,
				};
			})
			.sort((a, b) =>
				sort === "A to Z"
					? a.name.localeCompare(b.name)
					: b.timestamp - a.timestamp || a.name.localeCompare(b.name),
			);
	}, [projectRows, boards, presence, sort, year]);
	const rows = needle
		? ordered.filter((r) => r.name.toLowerCase().includes(needle))
		: ordered;
	const loading =
		boards.length < projectRows.length ||
		boards.some((b) => b.kind === "loading");
	const [slow, setSlow] = useState(false);
	useEffect(() => {
		setSlow(false);
		if (!loading) return;
		const timer = window.setTimeout(() => setSlow(true), 10000);
		return () => window.clearTimeout(timer);
	}, [loading]);
	const unavailable = boards.some(
		(b) => b.kind !== "loading" && b.kind !== "ready",
	);
	const restoreSearch = useRef(false);
	function closeSearch() {
		if (query) {
			search("");
			searchRef.current?.focus();
			return;
		}
		dialog.current?.focus({ preventScroll: true });
		restoreSearch.current = true;
		showSearch(false);
	}
	useLayoutEffect(() => {
		if (!searching && restoreSearch.current) {
			restoreSearch.current = false;
			const node = searchButton.current;
			const frame = requestAnimationFrame(() => {
				if (node?.isConnected) node.focus();
			});
			return () => cancelAnimationFrame(frame);
		}
	}, [searching]);
	useEffect(() => {
		if (!visible || creating) return;
		const shortcut = (e: KeyboardEvent) => {
			if (
				e.defaultPrevented ||
				e.key !== "/" ||
				e.altKey ||
				e.ctrlKey ||
				e.metaKey ||
				e.isComposing ||
				!(e.target instanceof Element) ||
				e.target.closest(
					"input,textarea,select,[contenteditable=true],[role=menu],[role=combobox]",
				)
			)
				return;
			if (
				document.querySelector("[role=dialog]") &&
				!dialog.current?.contains(e.target)
			)
				return;
			e.preventDefault();
			dialog.current?.focus({ preventScroll: true });
			showSearch(true);
			requestAnimationFrame(() => searchRef.current?.focus());
		};
		document.addEventListener("keydown", shortcut);
		return () => document.removeEventListener("keydown", shortcut);
	}, [visible, creating]);
	function focusProject(id: string, section: string) {
		const root = listRoot.current;
		requestAnimationFrame(() => {
			if (!root?.isConnected) return;
			const card = Array.from(
				root.querySelectorAll<HTMLElement>("[data-project-id]"),
			).find((n) => n.dataset.projectId === id);
			const button =
				card?.querySelector<HTMLButtonElement>(".qp-card-menu button") ??
				root.querySelector<HTMLButtonElement>(
					`[data-group="${section}"] h3 button`,
				) ??
				root.querySelector<HTMLButtonElement>("h3 button") ??
				searchRef.current ??
				searchButton.current;
			button?.focus();
		});
	}

	function open(thing: (typeof rows)[number]["thing"]) {
		if (!held) return;
		browseState(false);
		remember("", thing);
		remember(`.unread.${thing}`, "0");
		remember(`.seen.${thing}`, String(Date.now()));
		links.open(
			{ kind: "thing", workspace: held.data.info.workspace, thing },
			{ kind: "app", app: CodingApp },
		);
	}

	const dismiss = (
		<IconButton
			hierarchy="tertiary"
			density="compact"
			type="button"
			className="qp-dismiss"
			aria-label="Close"
			disabled={action.pending}
			onClick={() => cancelCreation(true)}
		>
			<CloseIcon />
		</IconButton>
	);
	const list = visible ? (
		<div
			ref={listRoot}
			className="qp-project-list"
			data-compact={preferences.compact}
		>
			<div className="qp-library-heading">
				<div className="qp-library-top">
					<h2>{onlyPinned ? "Pinned projects" : "Projects"}</h2>
					{searching ? (
						<div className="qp-project-search">
							<Search
								rootClassName="qp-search-field"
								type="search"
								ref={searchRef}
								aria-label="Search projects"
								placeholder="Search projects"
								value={query}
								onChange={(e) => search(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === "Escape") {
										e.preventDefault();
										e.stopPropagation();
										closeSearch();
									} else if (e.key === "ArrowDown" || e.key === "Enter") {
										if (e.nativeEvent.isComposing) return;
										const first =
											listRoot.current?.querySelector<HTMLButtonElement>(
												".qp-grid > div > button",
											);
										if (first && (e.key === "ArrowDown" || needle)) {
											e.preventDefault();
											if (e.key === "ArrowDown") first.focus();
											else first.click();
										}
									}
								}}
							/>
							{query && (
								<IconButton
									hierarchy="tertiary"
									density="compact"
									type="button"
									aria-label="Clear search"
									onClick={() => {
										search("");
										searchRef.current?.focus();
									}}
								>
									<CloseIcon />
								</IconButton>
							)}
						</div>
					) : (
						<IconButton
							hierarchy="tertiary"
							density="compact"
							type="button"
							aria-label="Search projects"
							title="Search projects (/)"
							aria-keyshortcuts="/"
							ref={searchButton}
							onClick={() => {
								dialog.current?.focus({ preventScroll: true });
								showSearch(true);
								requestAnimationFrame(() => searchRef.current?.focus());
							}}
						>
							<SearchIcon />
						</IconButton>
					)}
					<LibraryMenu
						label="Sort projects"
						icon={
							<svg
								aria-hidden="true"
								width="18"
								height="18"
								viewBox="0 0 20 20"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.4"
								strokeLinecap="round"
								strokeLinejoin="round"
							>
								<path d="M6 16V3L3 6M6 3l3 3M14 4v13l3-3m-3 3-3-3" />
							</svg>
						}
					>
						<Menu.Group>
							<Menu.GroupLabel>Sort by</Menu.GroupLabel>
							{["Recent", "Opened", "Created", "A to Z"].map((item) => (
								<Menu.Item
									key={item}
									onClick={() => {
										remember(".sort", item);
									}}
									endAdornment={sort === item ? <CheckIcon /> : undefined}
								>
									{item === "Recent"
										? "Last updated"
										: item === "Opened"
											? "Recently opened"
											: item}
								</Menu.Item>
							))}
						</Menu.Group>
						<Menu.Group>
							<Menu.GroupLabel>View</Menu.GroupLabel>
							<Menu.Item
								endAdornment={preferences.compact ? <CheckIcon /> : undefined}
								onClick={() =>
									remember(".compact", preferences.compact ? "0" : "1")
								}
							>
								Compact list
							</Menu.Item>
						</Menu.Group>
					</LibraryMenu>
					{make && (
						<Button
							hierarchy="primary"
							density="compact"
							className="qp-primary"
							type="button"
							onClick={() => {
								const recovered = readDraft(creationKey, {
									name: "",
									goal: "",
									icon: 0,
								});
								set(recovered.name);
								describe(recovered.goal);
								choose(recovered.icon);
								create(true);
								if (page) browseState(true);
							}}
						>
							New project
						</Button>
					)}
					{!page && dismiss}
				</div>
			</div>
			{feedback && <output>{feedback}</output>}
			<div className="qp-project-scroll" key={needle ? "filtered" : "all"}>
				{loading && !slow ? (
					<output className="qp-loading">Loading project details…</output>
				) : loading || unavailable ? (
					<div className="qp-list-status" role="alert">
						<small>
							{loading
								? "Project details are taking longer than usual. You can still open a project."
								: "Some project details are unavailable."}
						</small>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() => location.reload()}
						>
							Reload page
						</Button>
					</div>
				) : null}
				{listed.kind !== "ready" ? (
					<p>
						{listed.kind === "loading"
							? "Loading projects…"
							: "Projects unavailable."}
					</p>
				) : (
					!rows.length && (
						<p>
							{query
								? "No projects match"
								: onlyPinned
									? "No pinned projects."
									: "No projects yet."}
						</p>
					)
				)}
				{["Pinned", "Projects", "Archived"].map((label) => {
					const pin = label === "Pinned";
					const heading =
						label === "Projects"
							? sort === "Recent"
								? "Recent"
								: sort === "Opened"
									? "Recently opened"
									: "All projects"
							: label;
					const groupFold = fold(label);
					const collapsible = !needle && !(onlyPinned && pin);
					const collapsed = collapsible && groupFold.collapsed;
					const group = rows.filter((r) =>
						r.archived
							? label === "Archived"
							: label !== "Archived" && r.isPinned === pin,
					);
					if (pin && sort === "Recent")
						group.sort((a, b) => a.position - b.position);
					function move(id: string, step: number) {
						const at = group.findIndex((row) => row.thing === id);
						if (at < 0 || !group[at + step]) return;
						const next = group.slice();
						next.splice(at + step, 0, ...next.splice(at, 1));
						next.forEach((r, i) => {
							remember(`.position.${r.thing}`, String(i));
						});

						focusProject(id, label);
					}

					return (
						group.length > 0 && (
							<section
								key={label}
								data-group={label}
								className="qp-project-group"
							>
								{collapsible ? (
									<h3>
										<button
											type="button"
											aria-expanded={!collapsed}
											onClick={groupFold.toggle}
										>
											<ChevronRightIcon />
											{heading} <span>{group.length}</span>
										</button>
									</h3>
								) : label !== "Projects" && (!onlyPinned || !pin) ? (
									<h3>{label}</h3>
								) : null}
								{!collapsed && (
									<ProjectGrid key={`${needle}:${sort}`} items={group}>
										{(r) => (
											<div
												key={r.thing}
												data-project-id={r.thing}
												data-unread={r.unread}
											>
												<Button
													hierarchy="tertiary"
													density="compact"
													type="button"
													onClick={() => open(r.thing)}
													aria-description={[
														r.isPinned ? "Pinned" : "",
														r.unread ? "Unread" : "",
													]
														.filter(Boolean)
														.join(", ")}
												>
													{r.archived ? (
														<span className="qp-symbol">
															<ArchiveIcon />
														</span>
													) : (
														<ProjectIcon index={r.icon} />
													)}
													<span className="qp-card-title" title={r.name}>
														<span>{r.name}</span>
														<small
															title={
																r.timestamp
																	? new Date(r.timestamp).toLocaleString("en")
																	: undefined
															}
														>
															{r.archived ? (
																"Archived · "
															) : r.state ? (
																<span className="qp-card-state">
																	{r.state} ·{" "}
																</span>
															) : null}
															{activityDate(r.timestamp, now, r.dateText)}
														</small>
													</span>
												</Button>
												<LibraryMenu
													card
													label={`Project options for ${r.name}`}
													icon={<MoreHorizIcon />}
												>
													<Menu.Item
														onClick={() => {
															const next = r.isPinned ? "Projects" : "Pinned";
															if (
																!remember(
																	`.pin.${r.thing}`,
																	r.isPinned ? "0" : "1",
																)
															)
																return;
															const target = fold(next);
															if (target.collapsed && !needle) target.toggle();
															focusProject(r.thing, next);
														}}
													>
														{r.isPinned ? "Unpin" : "Pin"}
													</Menu.Item>
													{pin &&
														!query.trim() &&
														group.length > 1 &&
														sort === "Recent" && (
															<>
																<Menu.Item
																	disabled={group[0] === r}
																	onClick={() => move(r.thing, -1)}
																>
																	Move earlier
																</Menu.Item>
																<Menu.Item
																	disabled={group.at(-1) === r}
																	onClick={() => move(r.thing, 1)}
																>
																	Move later
																</Menu.Item>
															</>
														)}
													<Menu.Item
														onClick={() => {
															remember(
																`.unread.${r.thing}`,
																r.unread ? "0" : "1",
															);
														}}
													>
														{r.unread ? "Mark as read" : "Mark as unread"}
													</Menu.Item>
													<Menu.Item
														onClick={() => {
															const url = links.href(
																{
																	kind: "thing",
																	workspace: PI_WORKSPACE,
																	thing: r.thing,
																},
																{ kind: "app", app: CodingApp },
															);
															window.open(url, "_blank", "noopener,noreferrer");
														}}
													>
														Open in new window
													</Menu.Item>
													<Menu.Item
														onClick={async () => {
															try {
																await navigator.clipboard.writeText(
																	new URL(
																		links.href(
																			{
																				kind: "thing",
																				workspace: PI_WORKSPACE,
																				thing: r.thing,
																			},
																			{ kind: "app", app: CodingApp },
																		),
																		location.href,
																	).href,
																);
																notify("Link copied");
															} catch {
																notify("Copy unavailable");
															}
														}}
													>
														Copy link
													</Menu.Item>
													{r.archived ? (
														<Menu.Item onClick={() => open(r.thing)}>
															View archived project
														</Menu.Item>
													) : (
														["Settings", "Notifications", "Archive"]
															.filter(
																(item) => item !== "Archive" || r.editable,
															)
															.map((item) => (
																<Menu.Item
																	key={item}
																	onClick={() => {
																		browseState(false);
																		if (!requestProject(r.thing, item))
																			open(r.thing);
																	}}
																>
																	{item}
																</Menu.Item>
															))
													)}
												</LibraryMenu>
											</div>
										)}
									</ProjectGrid>
								)}
							</section>
						)
					);
				})}
			</div>
		</div>
	) : null;
	return (
		<>
			{followers}
			{page && (
				<div className="qp-page">
					<section className="qt-project qp-library" aria-label="Projects">
						{list}
						<ErrorLine text={action.error} />
					</section>
				</div>
			)}
			<Modal.Root
				open={browsing}
				onOpenChange={(open, details) => {
					if (open) return;
					if (details.reason === "outside-press") {
						details.cancel();
						return;
					}

					if (creating && source) {
						details.cancel();
						if (source === "reports" && origin) from(undefined);
						else selectSource(source === "menu" ? "" : "menu");
						return;
					}
					if (creating && action.pending) {
						details.cancel();
						return;
					}
					if (creating) {
						details.cancel();
						cancelCreation();
					} else if (searching) {
						details.cancel();
						closeSearch();
					} else browseState(false);
				}}
			>
				<Modal.Portal>
					<Modal.Backdrop />
					<Modal.Viewport>
						<Modal.Popup
							ref={dialog}
							className="qt-project qp-library qp-sheet"
							data-new={creating}
							aria-label={creating ? "New project" : "Projects"}
						>
							{discard.prompt}
							{creating && dismiss}
							{!creating ? (
								page ? null : (
									list
								)
							) : (
								<>
									<h2>New project</h2>
									<form
										onSubmit={(e) => {
											e.preventDefault();
											if (!name.trim()) {
												invalidName(true);
												nameInput.current?.focus();
												return;
											}
											if (!make || action.pending) return;
											if (unfinished) {
												pick("drive");
												warn("Add or clear the unfinished folder link first.");
												return;
											}
											if (
												documents.length + places.length + drive.length > 100 ||
												files.length + reports.length > 100
											) {
												warn("Choose up to 100 references and 100 files.");
												return;
											}
											action.run(async (ctx) => {
												const assets: Asset[] = reports.map(
													(item) => item.file,
												);
												for (const f of files)
													assets.push(await projectFile(f));
												const issue = uploadIssue([], assets);
												if (issue) throw Error(issue);
												// Keep ordinary creations atomic. Large creation messages can close the host link.
												const separate =
													assets.length > 1 &&
													new Blob([JSON.stringify(assets)]).size > 900000;
												const { thing } = await make.makeThing(
													{
														kind: Board.name,
														name: name.trim(),
														input: {
															icon,
															goal: goal.trim(),
															...(repository ? { repository } : {}),
															...(assets.length && !separate
																? { files: assets }
																: {}),
															...(documents.length
																? { documents: documents.map((d) => d.id) }
																: {}),
															...(places.length
																? { places: places.map((p) => p.id) }
																: {}),
															...(drive.length ? { driveFolders: drive } : {}),
														},
													},
													ctx,
												);
												remember(`.created.${thing}`, String(Date.now()));
												if (separate) {
													let sent = 0;
													try {
														const project = await host.get(
															Board.contract,
															{
																workspace:
																	held?.data.info.workspace ?? PI_WORKSPACE,
																thing,
															},
															ctx,
														);
														try {
															if (!project.editLibrary)
																throw Error("Project is read-only.");
															for (const file of assets) {
																await project.editLibrary(
																	{ op: "Upload", id: file.id, file },
																	ctx,
																);
																sent++;
															}
														} finally {
															project.release();
														}
													} catch {
														resetCreation();
														notify(
															`${name.trim()} was created. ${sent} of ${assets.length} uploads confirmed. Check Context before adding missing files.`,
														);
														return;
													}
												}

												remember(`.icon.${thing}`, String(icon));
												resetCreation();
												open(thing);
											});
										}}
									>
										<label htmlFor="qp-name">Name</label>
										<div className="qp-name">
											<IconPicker
												label="Change project icon"
												value={icon}
												change={choose}
											/>
											<Input
												ref={nameInput}
												id="qp-name"
												aria-label="Project name"
												placeholder="Project name"
												maxLength={100}
												value={name}
												aria-invalid={nameError}
												aria-describedby={
													nameError ? "qp-name-error" : undefined
												}
												onChange={(e) => {
													set(e.target.value);
													invalidName(false);
												}}
											/>
										</div>
										{nameError && (
											<small
												role="alert"
												id="qp-name-error"
												className="qp-field-error"
											>
												Enter a project name.
											</small>
										)}
										<label>
											What do you want to work on? <small>(optional)</small>
											<TextArea
												rows={4}
												maxLength={8000}
												value={goal}
												onChange={(e) => describe(e.target.value)}
												placeholder="Describe the project goal"
											/>
										</label>
										<fieldset
											className="qp-sources"
											ref={sourceBox}
											disabled={action.pending}
											onKeyDown={(e) => {
												if (
													e.key === "Enter" &&
													e.target instanceof HTMLInputElement
												) {
													e.preventDefault();
													if (source === "drive") addDrive();
												}
												if (
													source === "menu" &&
													(e.key === "ArrowDown" || e.key === "ArrowUp")
												) {
													e.preventDefault();
													const controls = Array.from(
														e.currentTarget.querySelectorAll<HTMLButtonElement>(
															".qp-source-menu button",
														),
													);
													const i = controls.indexOf(
														document.activeElement as HTMLButtonElement,
													);
													controls[
														(i +
															(e.key === "ArrowDown"
																? 1
																: controls.length - 1) +
															controls.length) %
															controls.length
													]?.focus();
												}
											}}
											onBlur={(e) => {
												if (
													source === "menu" &&
													e.relatedTarget &&
													!(
														(e.relatedTarget as Element).closest(
															'[role="dialog"]',
														) &&
														(e.relatedTarget as Element).closest(
															'[role="dialog"]',
														) !== dialog.current
													) &&
													!e.currentTarget.contains(e.relatedTarget as Node)
												)
													pick("");
											}}
										>
											<div className="qp-seed">
												<span>
													Context{" "}
													<small>
														{attached ? `(${attached})` : "(optional)"}
													</small>
												</span>
												<IconButton
													hierarchy="tertiary"
													density="compact"
													type="button"
													ref={plus}
													aria-expanded={!!source}
													aria-label="Add project context"
													onClick={() => selectSource(source ? "" : "menu")}
												>
													<AddIcon />
												</IconButton>
											</div>
											<input
												hidden
												type="file"
												multiple
												ref={filesInput}
												aria-label="Upload files"
												onChange={(e) => stage(e.target)}
											/>
											<input
												hidden
												type="file"
												multiple
												aria-label="Upload folder"
												ref={(el) => {
													folderInput.current = el;
													el?.setAttribute("webkitdirectory", "");
												}}
												onChange={(e) => stage(e.target)}
											/>
											{source === "menu" && (
												<div className="qp-source-menu">
													<Button
														hierarchy="secondary"
														density="compact"
														type="button"
														onClick={() => selectSource("projects")}
													>
														<CallSplitIcon />
														Add repository
													</Button>
													<Button
														hierarchy="secondary"
														density="compact"
														type="button"
														onClick={() => selectSource("chats")}
													>
														<ChatBubbleIcon />
														Add chats
													</Button>
													<Button
														hierarchy="secondary"
														density="compact"
														type="button"
														onClick={() => filesInput.current?.click()}
													>
														<UploadFileIcon />
														Upload files
													</Button>
													<Button
														hierarchy="secondary"
														density="compact"
														type="button"
														onClick={() => folderInput.current?.click()}
													>
														<FolderIcon />
														Upload folder
													</Button>
													<fieldset className="qp-local-choice">
														<LocationPicker
															workspace={
																held?.data.info.workspace ?? PI_WORKSPACE
															}
															look="pill"
															empty={messages.message("localFolder")}
															value={null}
															onChange={(item) => {
																linkFolder(item);
																selectSource("");
															}}
														/>
													</fieldset>
													<Button
														hierarchy="secondary"
														density="compact"
														type="button"
														onClick={() => selectSource("drive")}
													>
														<CloudIcon />
														Add a Google Drive folder
													</Button>
													<Button
														hierarchy="secondary"
														density="compact"
														type="button"
														onClick={() => selectSource("reports")}
													>
														<ArchiveIcon />
														Add artifact
													</Button>
													<Button
														hierarchy="secondary"
														density="compact"
														type="button"
														onClick={() => selectSource("docs")}
													>
														<MenuBookIcon />
														Add document
													</Button>
												</div>
											)}
											{source && source !== "menu" && (
												<div className="qp-source-picker">
													<div className="qp-seed">
														<IconButton
															hierarchy="tertiary"
															density="compact"
															type="button"
															aria-label="Back to sources"
															onClick={() => selectSource("menu")}
														>
															<ChevronLeftIcon />
														</IconButton>
														<strong>
															{source === "projects"
																? "Coding projects"
																: source === "chats"
																	? "Chats"
																	: source === "drive"
																		? "Google Drive folder"
																		: source === "docs"
																			? "Workspace documents"
																			: "Saved reports"}
														</strong>
														<Button
															hierarchy="secondary"
															density="compact"
															type="button"
															onClick={() => selectSource("")}
														>
															Done
														</Button>
													</div>
													{source === "drive" ? (
														<>
															<Input
																aria-label="Drive folder name"
																placeholder="Folder name"
																value={driveName}
																maxLength={240}
																onChange={(e) => setDriveName(e.target.value)}
															/>
															<Input
																aria-label="Drive folder URL"
																placeholder="https://drive.google.com/drive/folders/..."
																maxLength={2048}
																value={driveUrl}
																onChange={(e) => setDriveUrl(e.target.value)}
															/>
															<small>
																Stores a link only. Drive permissions stay
																unchanged.
															</small>
															<div className="qp-drive-actions">
																<Button
																	hierarchy="secondary"
																	density="compact"
																	type="button"
																	onClick={() => {
																		setDriveName("");
																		setDriveUrl("");
																		selectSource("");
																	}}
																>
																	Discard link
																</Button>
																<Button
																	hierarchy="secondary"
																	density="compact"
																	type="button"
																	onClick={addDrive}
																>
																	Add link
																</Button>
															</div>
														</>
													) : source === "reports" && origin ? (
														<>
															<Button
																hierarchy="tertiary"
																density="compact"
																className="qp-source-row"
																type="button"
																onClick={() => from(undefined)}
															>
																<ChevronLeftIcon />
																{origin.name}
															</Button>
															<small>
																Selected reports are copied into this project
																for all viewers.
															</small>
															<div className="qp-source-results">
																<ChooseReport
																	thing={origin.id}
																	selected={reports}
																	choose={(item) =>
																		selectReports(
																			reports.some(
																				(r) => r.file.id === item.file.id,
																			)
																				? reports.filter(
																						(r) => r.file.id !== item.file.id,
																					)
																				: [...reports, item],
																		)
																	}
																/>
															</div>
														</>
													) : (
														<>
															<Search
																rootClassName="qp-search-field"
																type="search"
																aria-label="Search sources"
																placeholder={
																	source === "chats"
																		? "Search chats"
																		: source === "projects"
																			? "Search repositories"
																			: source === "docs"
																				? "Search documents"
																				: "Choose a source project"
																}
																value={find}
																onChange={(e) => match(e.target.value)}
															/>
															<small>
																{source === "chats"
																	? "Links only. Chat access and messages stay private."
																	: source === "projects"
																		? "Link a Coding project for reference. Use Link local folder to set a working directory."
																		: source === "reports"
																			? "Select a project to browse its reports."
																			: "Select one or more documents."}
															</small>
															<div className="qp-source-results">
																{source === "projects" || source === "chats"
																	? candidates.map((r) => (
																			<Button
																				hierarchy="tertiary"
																				density="compact"
																				key={r.id}
																				className="qp-source-row"
																				type="button"
																				aria-pressed={places.some(
																					(p) => p.id === r.id,
																				)}
																				onClick={() =>
																					addPlace({
																						id: r.id,
																						name: r.name,
																						chat: r.chat,
																					})
																				}
																			>
																				{r.chat ? (
																					<ChatBubbleIcon />
																				) : (
																					<FolderIcon />
																				)}
																				<span>{r.name}</span>
																				{!!r.at && (
																					<small>
																						{new Date(
																							r.at,
																						).toLocaleDateString()}
																					</small>
																				)}
																				{places.some((p) => p.id === r.id) && (
																					<CheckIcon />
																				)}
																			</Button>
																		))
																	: things.map((r) => (
																			<Button
																				hierarchy="tertiary"
																				density="compact"
																				key={r.thing}
																				className="qp-source-row"
																				type="button"
																				aria-pressed={
																					source === "docs"
																						? documents.some(
																								(d) => d.id === r.thing,
																							)
																						: undefined
																				}
																				onClick={() => {
																					const item = {
																						id: r.thing,
																						name: r.name,
																					};
																					if (source === "reports") from(item);
																					else
																						selectDocs(
																							documents.some(
																								(d) => d.id === item.id,
																							)
																								? documents.filter(
																										(d) => d.id !== item.id,
																									)
																								: [...documents, item],
																						);
																				}}
																			>
																				<MenuBookIcon />
																				<span>{r.name}</span>
																				{source === "reports" ? (
																					<ChevronRightIcon />
																				) : (
																					documents.some(
																						(d) => d.id === r.thing,
																					) && <CheckIcon />
																				)}
																			</Button>
																		))}
																{!(
																	source === "projects" || source === "chats"
																		? candidates
																		: things
																).length && <small>No matching sources</small>}
															</div>
														</>
													)}
												</div>
											)}
											{(!source || source === "menu") && (
												<>
													{attached > 0 && (
														<div className="qp-seed-list">
															{[
																...(repository
																	? [
																			{
																				key: "working",
																				name: repository.folder,
																				kind: "Working folder",
																				remove: () => linkFolder(undefined),
																			},
																		]
																	: []),
																...places.map((row) => ({
																	key: row.id,
																	name: row.name,
																	kind: row.chat ? "Chat" : "Coding project",
																	remove: () => addPlace(row),
																})),
																...documents.map((d) => ({
																	key: d.id,
																	name: d.name,
																	kind: "Document",
																	remove: () =>
																		selectDocs(
																			documents.filter((x) => x.id !== d.id),
																		),
																})),
																...drive.map((d) => ({
																	key: d.url,
																	name: d.title,
																	kind: "Drive link",
																	remove: () =>
																		selectDrive(drive.filter((x) => x !== d)),
																})),
																...reports.map((r) => ({
																	key: r.file.id,
																	name: r.title,
																	kind: "Report copy",
																	remove: () =>
																		selectReports(
																			reports.filter((x) => x !== r),
																		),
																})),
																...files.map((f) => ({
																	key: f.webkitRelativePath || f.name,
																	name: f.webkitRelativePath || f.name,
																	kind: "Upload",
																	remove: () =>
																		selectFiles(files.filter((x) => x !== f)),
																})),
															].map((item) => (
																<div key={item.key}>
																	<span>{item.name}</span>
																	<small>{item.kind}</small>
																	<IconButton
																		hierarchy="tertiary"
																		density="compact"
																		type="button"
																		aria-label={
																			item.key === "working"
																				? "Unlink"
																				: `Remove ${item.name}`
																		}
																		onClick={item.remove}
																	>
																		<CloseIcon />
																	</IconButton>
																</div>
															))}
														</div>
													)}
													{suggestions.length > 0 && (
														<small>Suggested projects</small>
													)}
													{suggestions.map((item) => (
														<Button
															hierarchy="tertiary"
															density="compact"
															type="button"
															key={item.id}
															title={item.name}
															className="qp-source-row"
															onClick={() =>
																addPlace({
																	id: item.id,
																	name: item.name,
																	chat: false,
																})
															}
														>
															<FolderIcon />
															<span>{item.name}</span>
															<AddIcon />
														</Button>
													))}
													{!suggestions.length && !attached && (
														<small>
															Attach files or link a project, chat or document.
														</small>
													)}
												</>
											)}
											{(files.length > 0 || reports.length > 0) && (
												<small>
													All project viewers can read uploaded files and report
													copies.
												</small>
											)}
											{repository && (
												<small>
													New sessions will share the linked working folder.
												</small>
											)}
											{unfinished && source !== "drive" && (
												<Button
													hierarchy="secondary"
													density="compact"
													type="button"
													onClick={() => selectSource("drive")}
												>
													Finish folder link
												</Button>
											)}
											{message && <p role="alert">{message}</p>}
										</fieldset>
										<footer>
											<Button
												hierarchy="secondary"
												density="compact"
												type="button"
												onClick={() => cancelCreation()}
											>
												Cancel
											</Button>
											<Button
												hierarchy="primary"
												density="compact"
												type="submit"
												disabled={action.pending}
											>
												Create project
											</Button>
										</footer>
									</form>
								</>
							)}
							<ErrorLine text={action.error} />
						</Modal.Popup>
					</Modal.Viewport>
				</Modal.Portal>
			</Modal.Root>
		</>
	);
}

function LibraryMenu({
	card,
	label,
	icon,
	children,
}: {
	card?: boolean;
	label: string;
	icon: ReactNode;
	children: ReactNode;
}) {
	const popup = usePopup();
	return (
		<div className={card ? "qp-card-menu" : "qp-order"}>
			<Menu.Root popup={popup}>
				<Menu.Trigger
					render={
						<IconButton
							density="compact"
							hierarchy="tertiary"
							aria-label={label}
							title={label}
						/>
					}
				>
					{icon}
				</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner align="end">
						<Menu.Popup
							className="qp-menu"
							onKeyDown={(e) => {
								if (!card || e.altKey || e.metaKey || e.ctrlKey) return;
								const keys: Record<string, string[]> = {
									o: ["Open in new window"],
									p: ["Pin", "Unpin"],
									u: ["Mark as read", "Mark as unread"],
									s: ["Settings"],
									a: ["Archive"],
								};
								const labels = keys[e.key.toLowerCase()];
								if (!labels) return;
								const hit = Array.from(
									e.currentTarget.querySelectorAll<HTMLElement>(
										"[role=menuitem]",
									),
								).find((item) => labels.includes(item.innerText.trim()));
								if (hit) {
									e.preventDefault();
									hit.click();
								}
							}}
						>
							{children}
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		</div>
	);
}
