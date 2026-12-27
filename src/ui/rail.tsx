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
	AppsIcon,
	ArchiveIcon,
	ArrowBackIcon,
	ArrowDownwardIcon,
	ArrowUpwardIcon,
	AutoAwesomeIcon,
	BoltIcon,
	BuildIcon,
	CalendarMonthIcon,
	CallSplitIcon,
	ChatBubbleIcon,
	CheckIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	CloseIcon,
	CloseSmallIcon,
	CloudIcon,
	CloudOffIcon,
	CloudSyncIcon,
	CodeIcon,
	CompressIcon,
	ComputerIcon,
	DataObjectIcon,
	DeleteIcon,
	DescriptionIcon,
	DockToRightIcon,
	DownloadIcon,
	DraftIcon,
	DrawIcon,
	EditIcon,
	EditSquareIcon,
	ErrorIcon,
	ErrorLine,
	ExpandLessIcon,
	ExpandMoreIcon,
	FolderIcon,
	FolderOpenIcon,
	ForumIcon,
	GroupIcon,
	HistoryIcon,
	HomeIcon,
	HowToVoteIcon,
	homePath,
	ImageIcon,
	InboxIcon,
	InfoIcon,
	InkEraserIcon,
	KeepIcon,
	KeepOffIcon,
	KeyboardArrowDownIcon,
	KeyboardCommandKeyIcon,
	KeyboardIcon,
	KeyIcon,
	LanIcon,
	LayersIcon,
	LinkIcon,
	LockIcon,
	LogoutIcon,
	MemoryIcon,
	Menu,
	MenuBookIcon,
	MenuIcon,
	MonitoringIcon,
	MoreHorizIcon,
	MoveUpIcon,
	NeurologyIcon,
	navigate,
	OpenInFullIcon,
	OpenInNewIcon,
	PersonAddIcon,
	PersonIcon,
	PersonRemoveIcon,
	PlugConnectIcon,
	PolicyIcon,
	PublicIcon,
	PublishedWithChangesIcon,
	RedoIcon,
	RefreshIcon,
	ReplyIcon,
	RestartAltIcon,
	SearchIcon,
	SettingsEthernetIcon,
	SettingsIcon,
	ShapesIcon,
	SmartToyIcon,
	StepsIcon,
	StopCircleIcon,
	SubdirectoryArrowRightIcon,
	TaskAltIcon,
	TerminalIcon,
	TitleIcon,
	UnarchiveIcon,
	UndoIcon,
	UploadFileIcon,
	useAction,
	useLinks,
	useMe,
	usePopup,
	useThing,
	useThings,
	useWorkspace,
	ViewAgendaIcon,
	ViewColumn2Icon,
	VisibilityIcon,
	VisibilityOffIcon,
	WarningIcon,
} from "@earendil-works/pi-roam/v1/web";
import type {
	CodingRailRow,
	RailRow,
} from "@earendil-works/pi-roam/v1/web/coding";
import { LocationPicker } from "@earendil-works/pi-roam/v1/web/sessions";
import type { ReactNode } from "react";
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { resourceUrl } from "../core/library.ts";
import { messages, projectPlugin } from "../../plugin.ts";
export const ProjectsApp = projectPlugin.app("projects");

import { type Asset, Board } from "../../contract.ts";
import { projectFile } from "./modules.tsx";

const read = ["info", "children"] as const;
// Append only. Stored project icons refer to positions in this list.
const paths = {
	Star: "M12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9Z",
	Heart: "M12 21 3.8 13C-2 6 6 0 12 7 18 0 26 6 20.2 13Z",
	Diamond: "M2 9 7 3H17L22 9 12 21ZM2 9H22M7 3 12 21 17 3",
	Flag: "M5 22V3C11 0 13 7 20 3V14C13 18 11 11 5 14",
	Camera: "M3 7H7L9 4H15L17 7H21V20H3ZM16 13A4 4 0 1 1 8 13 4 4 0 1 1 16 13",
	Mountain: "M2 20 10 4 14 12 17 7 22 20ZM7 10 10 12 13 10",
	Sun: "M17 12A5 5 0 1 1 7 12 5 5 0 1 1 17 12M12 1V4M12 20V23M1 12H4M20 12H23M4 4 6 6M18 18 20 20M4 20 6 18M18 6 20 4",
	Moon: "M21 14A9.5 9.5 0 0 1 10 3 9.5 9.5 0 1 0 21 14Z",
	Coffee: "M3 6H17V13Q17 19 10 19T3 13ZM17 7H19A3 3 0 0 1 19 13H17M5 22H17",
	Music:
		"M9 17V5L20 3V15M9 17A3 3 0 1 1 3 17 3 3 0 1 1 9 17M20 15A3 3 0 1 1 14 15 3 3 0 1 1 20 15",
	Compass: "M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12M16 8 14 14 8 16 10 10Z",
	Briefcase: "M2 7H22V21H2ZM8 7V3H16V7M2 12Q12 16 22 12M12 13V16",
	Gift: "M3 9H21V13H3ZM5 13V21H19V13M12 9V21M12 9C1 9 7-3 12 9 17-3 23 9 12 9",
	Cube: "M12 2 21 7V17L12 22 3 17V7ZM3 7 12 12 21 7M12 12V22",
	Leaf: "M4 19Q0 6 21 3 21 23 4 19ZM2 22 15 10",
	Clock: "M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12M12 6V12L16 15",
	Globe:
		"M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12M2 12H22M12 2Q4 12 12 22 20 12 12 2",
};
const symbols = [
	FolderIcon,
	CodeIcon,
	MenuBookIcon,
	CloudIcon,
	ChatBubbleIcon,
	MemoryIcon,
	InboxIcon,
	SettingsIcon,
	ArchiveIcon,
	AddIcon,
	AppsIcon,
	ArrowBackIcon,
	ArrowDownwardIcon,
	ArrowUpwardIcon,
	AutoAwesomeIcon,
	BoltIcon,
	BuildIcon,
	CalendarMonthIcon,
	CallSplitIcon,
	CheckIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	CloseIcon,
	CloseSmallIcon,
	CloudOffIcon,
	CloudSyncIcon,
	CompressIcon,
	ComputerIcon,
	DataObjectIcon,
	DeleteIcon,
	DescriptionIcon,
	DockToRightIcon,
	DownloadIcon,
	DraftIcon,
	DrawIcon,
	EditIcon,
	EditSquareIcon,
	ErrorIcon,
	ExpandLessIcon,
	ExpandMoreIcon,
	FolderOpenIcon,
	ForumIcon,
	GroupIcon,
	HistoryIcon,
	HomeIcon,
	HowToVoteIcon,
	ImageIcon,
	InfoIcon,
	InkEraserIcon,
	KeepIcon,
	KeepOffIcon,
	KeyIcon,
	KeyboardIcon,
	KeyboardArrowDownIcon,
	KeyboardCommandKeyIcon,
	LanIcon,
	LayersIcon,
	LinkIcon,
	LockIcon,
	LogoutIcon,
	MenuIcon,
	MonitoringIcon,
	MoreHorizIcon,
	MoveUpIcon,
	NeurologyIcon,
	OpenInFullIcon,
	OpenInNewIcon,
	PersonIcon,
	PersonAddIcon,
	PersonRemoveIcon,
	PlugConnectIcon,
	PolicyIcon,
	PublicIcon,
	PublishedWithChangesIcon,
	RedoIcon,
	RefreshIcon,
	ReplyIcon,
	RestartAltIcon,
	SearchIcon,
	SettingsEthernetIcon,
	ShapesIcon,
	SmartToyIcon,
	StepsIcon,
	StopCircleIcon,
	SubdirectoryArrowRightIcon,
	TaskAltIcon,
	TerminalIcon,
	TitleIcon,
	UnarchiveIcon,
	UndoIcon,
	UploadFileIcon,
	ViewAgendaIcon,
	ViewColumn2Icon,
	VisibilityIcon,
	VisibilityOffIcon,
	WarningIcon,
	...Object.values(paths).map(
		(path) =>
			function Outline() {
				return (
					<svg
						width="18"
						height="18"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.7"
						strokeLinejoin="round"
						strokeLinecap="round"
						aria-hidden="true"
					>
						<path d={path} />
					</svg>
				);
			},
	),
];
const names = [
	"Folder",
	"Code",
	"Book",
	"Cloud",
	"Chat",
	"Memory",
	"Inbox",
	"Settings",
	"Archive",
	"Add",
	"Apps",
	"Arrow Back",
	"Arrow Downward",
	"Arrow Upward",
	"Auto Awesome",
	"Bolt",
	"Build",
	"Calendar Month",
	"Call Split",
	"Check",
	"Chevron Left",
	"Chevron Right",
	"Close",
	"Close Small",
	"Cloud Off",
	"Cloud Sync",
	"Compress",
	"Computer",
	"Data Object",
	"Delete",
	"Description",
	"Dock To Right",
	"Download",
	"Draft",
	"Draw",
	"Edit",
	"Edit Square",
	"Error",
	"Expand Less",
	"Expand More",
	"Folder Open",
	"Forum",
	"Group",
	"History",
	"Home",
	"How To Vote",
	"Image",
	"Info",
	"Ink Eraser",
	"Keep",
	"Keep Off",
	"Key",
	"Keyboard",
	"Keyboard Arrow Down",
	"Keyboard Command Key",
	"Lan",
	"Layers",
	"Link",
	"Lock",
	"Logout",
	"Menu",
	"Monitoring",
	"More Horiz",
	"Move Up",
	"Neurology",
	"Open In Full",
	"Open In New",
	"Person",
	"Person Add",
	"Person Remove",
	"Plug Connect",
	"Policy",
	"Public",
	"Published With Changes",
	"Redo",
	"Refresh",
	"Reply",
	"Restart Alt",
	"Search",
	"Settings Ethernet",
	"Shapes",
	"Smart Toy",
	"Steps",
	"Stop Circle",
	"Subdirectory Arrow Right",
	"Task Alt",
	"Terminal",
	"Title",
	"Unarchive",
	"Undo",
	"Upload File",
	"View Agenda",
	"View Column2",
	"Visibility",
	"Visibility Off",
	"Warning",
	...Object.keys(paths),
];
const colors = [
	"Green",
	"Blue",
	"Orange",
	"Purple",
	"Gray",
	"Red",
	"Yellow",
	"Teal",
	"Pink",
	"No color",
];
const palette = [
	"#4ba771",
	"#6596ec",
	"#d99850",
	"#ad89ec",
	"#999999",
	"#de6666",
	"#cab039",
	"#38ada8",
	"#df7fb2",
	"inherit",
];
function decode(index: number) {
	if (index >= 85) return [(index - 85) % 113, Math.floor((index - 85) / 113)];
	return index < 4
		? [index, index]
		: [(index - 4) % 9, Math.floor((index - 4) / 9)];
}
export function ProjectIcon({ index = 0 }: { index?: number }) {
	const [shape, tint] = decode(index);
	const Icon = symbols[shape] ?? FolderIcon;
	return (
		<span
			aria-hidden="true"
			className="qp-symbol"
			style={{ color: palette[tint] }}
		>
			<Icon />
		</span>
	);
}
export function IconPicker({
	value = 0,
	change,
	label,
}: {
	value?: number;
	change: (index: number) => void;
	label: string;
}) {
	const [visible, show] = useState(false),
		[query, search] = useState("");
	const [shape, tint] = decode(value);
	const trigger = useRef<HTMLButtonElement>(null);
	function close() {
		show(false);
		search("");
		trigger.current?.focus();
	}
	return (
		<fieldset
			className="qp-icons"
			onBlur={(e) => {
				if (!e.currentTarget.contains(e.relatedTarget as Node)) {
					show(false);
					search("");
				}
			}}
			onKeyDown={(e) => {
				if (e.key === "Escape" && visible) {
					e.preventDefault();
					e.stopPropagation();
					close();
				}
				if (e.key === "Enter" && e.target instanceof HTMLInputElement)
					e.preventDefault();
			}}
		>
			<Button
				hierarchy="secondary"
				density="compact"
				ref={trigger}
				type="button"
				aria-label={label}
				title={label}
				aria-expanded={visible}
				onClick={() => {
					show(!visible);
					if (!visible)
						requestAnimationFrame(() =>
							trigger.current?.parentElement?.querySelector("input")?.focus(),
						);
				}}
			>
				<ProjectIcon index={value} />
			</Button>
			{visible && (
				<section>
					<Search
						rootClassName="qp-search-field"
						type="search"
						placeholder="Search icons"
						aria-label="Search icons"
						value={query}
						onChange={(e) => search(e.target.value)}
					/>
					<div>
						{!names.some((name) =>
							name.toLowerCase().includes(query.trim().toLowerCase()),
						) && <small>No icons match</small>}
						{symbols.map(
							(Icon, i) =>
								names[i].toLowerCase().includes(query.trim().toLowerCase()) && (
									<Button
										hierarchy="tertiary"
										density="compact"
										type="button"
										key={names[i]}
										title={names[i]}
										aria-label={names[i]}
										aria-pressed={shape === i}
										onClick={() => change(85 + i + 113 * tint)}
									>
										<Icon />
									</Button>
								),
						)}
					</div>
					<div>
						{colors.map((color, i) => (
							<Button
								hierarchy="tertiary"
								density="compact"
								type="button"
								key={color}
								aria-label={color}
								title={color}
								aria-pressed={tint === i}
								onClick={() => change(85 + shape + 113 * i)}
							>
								<span data-clear={i === 9} style={{ background: palette[i] }} />
							</Button>
						))}
					</div>
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						onClick={() => {
							change(0);
							close();
						}}
					>
						Reset icon and color
					</Button>
				</section>
			)}
		</fieldset>
	);
}
const railChanged = "quangthai.project.preferences";
export const projectRequested = "quangthai.project.open";
export function projectScope(workspace: string, person: string) {
	return `quangthai.project.last.${workspace}.${person}`;
}
function readFlag(key: string) {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}
export function storeProject(key: string, value: string) {
	localStorage.setItem(key, value);
	window.dispatchEvent(new CustomEvent(railChanged, { detail: key }));
}
function useRailRefresh(scope: string) {
	const [, update] = useState(0);
	useEffect(() => {
		function sync(event: Event) {
			const key =
				event instanceof StorageEvent
					? event.key
					: (event as CustomEvent<string>).detail;
			if (!key || key.startsWith(scope)) update((n) => n + 1);
		}
		window.addEventListener(railChanged, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(railChanged, sync);
			window.removeEventListener("storage", sync);
		};
	}, [scope]);
}
type BoardRow = Extract<RailRow, { kind: "thing" }>;
const scopes = new WeakMap<RailRow, string>();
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
type Summary = { updated: number; archived: boolean; editable: boolean };
function CardInfo({
	thing,
	times,
	report,
}: {
	thing: ThingId;
	times: Map<string, number>;
	report: (id: string, summary: Summary) => void;
}) {
	const board = useThing(
		Board,
		PI_WORKSPACE,
		idOf(Board, { thing, kind: Board.name }),
		["config", "archived", "links", "threads"] as const,
	);
	const data = board.kind === "ready" ? board.held.data : undefined;
	const updated = data
		? Math.max(
				data.links.reduce(
					(time, l) => Math.max(time, times.get(l.session) ?? 0),
					0,
				),
				data.threads.reduce((time, t) => Math.max(time, t.created ?? 0), 0),
			)
		: 0;
	const archived = data?.archived ?? false;
	useEffect(() => {
		if (board.kind === "ready")
			report(thing, { updated, archived, editable: !!board.held.can.write });
	}, [report, thing, updated, archived, board]);
	return archived ? (
		<span className="qp-symbol">
			<ArchiveIcon />
		</span>
	) : (
		<ProjectIcon index={data?.config.icon} />
	);
}
const permissions = new WeakMap<
	RailRow,
	{ editable: boolean; archived: boolean; url: string }
>();
function RailProject({ row }: { row: RailRow }) {
	const me = useMe(),
		links = useLinks();
	const scope = projectScope(
		row.workspace,
		me?.kind === "person" ? me.person : "",
	);
	const id =
		row.kind === "thing" && row.letIn
			? idOf(Board, { thing: row.thing, kind: row.thingKind })
			: undefined;
	const board = useThing(Board, row.workspace, id, [
		"config",
		"archived",
	] as const);
	useLayoutEffect(() => {
		if (row.kind !== "thing") return;
		scopes.set(row, scope);
		if (board.kind === "ready")
			permissions.set(row, {
				editable: !!board.held.can.write,
				archived: board.held.data.archived,
				url: links.href(
					{ kind: "thing", workspace: row.workspace, thing: row.thing },
					{ kind: "app", app: CodingApp },
				),
			});
		else permissions.delete(row);
	}, [row, scope, board, links]);
	if (board.kind !== "ready") return <FolderIcon />;
	return (
		<span className="qp-rail-icon">
			{board.held.data.archived ? (
				<span className="qp-symbol" title="Archived project">
					<ArchiveIcon />
				</span>
			) : (
				<ProjectIcon index={board.held.data.config.icon} />
			)}
		</span>
	);
}
function RailStatus({ row }: { row: RailRow }) {
	const me = useMe();
	const scope = projectScope(
		row.workspace,
		me?.kind === "person" ? me.person : "",
	);
	useRailRefresh(scope);
	if (row.kind !== "thing" || !row.letIn) return null;
	const pinned = readFlag(`${scope}.pin.${row.thing}`) === "1",
		unread = readFlag(`${scope}.unread.${row.thing}`) === "1";
	return pinned || unread ? (
		<span className="qp-rail-status">
			{unread && <i title="Unread" aria-label="Unread" role="img" />}
			{pinned && (
				<span title="Pinned" aria-label="Pinned" role="img">
					<KeepIcon />
				</span>
			)}
		</span>
	) : null;
}
function hasFlag(row: RailRow, field: string) {
	return (
		row.kind === "thing" &&
		readFlag(`${scopes.get(row)}.${field}.${row.thing}`) === "1"
	);
}
function saveFlag(row: BoardRow, field: string, on: boolean) {
	const scope = scopes.get(row);
	if (!scope) throw Error("Reopen the project menu to try again.");
	storeProject(`${scope}.${field}.${row.thing}`, on ? "1" : "0");
}
export function requestProject(thing: string, target: string) {
	const event = new CustomEvent(projectRequested, {
		detail: { thing, target },
		cancelable: true,
	});
	if (!window.dispatchEvent(event)) return true;
	sessionStorage.setItem(`qp.open.${thing}`, target);
	return false;
}
export const projectRow: CodingRailRow = {
	kind: Board.name,
	icon: RailProject,
	line: RailStatus,
	actions: [
		{
			id: projectPlugin.id("project-window"),
			title: messages.message("projectWindow"),
			icon: OpenInNewIcon,
			order: 11,
			appliesTo: (row) => permissions.has(row),
			run: async (row) => {
				const info = permissions.get(row);
				if (info) window.open(info.url, "_blank", "noopener,noreferrer");
			},
		},
		...(
			[
				["pin", "pinProject", "unpinProject", KeepIcon, KeepOffIcon],
				["unread", "unreadProject", "readProject", InboxIcon, CheckIcon],
			] as const
		).flatMap(([field, positive, negative, yes, no], index) =>
			[true, false].map((on) => ({
				id: projectPlugin.id((on ? positive : negative).toLowerCase()),
				title: messages.message(on ? positive : negative),
				order: 2 + index,
				icon: on ? yes : no,
				appliesTo: (row: RailRow) =>
					row.kind === "thing" && row.letIn && hasFlag(row, field) !== on,
				run: async (row: RailRow) => {
					if (row.kind === "thing") saveFlag(row, field, on);
				},
			})),
		),
		...(
			[
				["projectPreferences", "Settings", SettingsIcon],
				["projectAlerts", "Notifications", InboxIcon],
				["archiveProject", "Archive", ArchiveIcon],
			] as const
		).map(([key, target, icon], index) => ({
			id: projectPlugin.id(key.toLowerCase()),
			title: messages.message(key),
			order: 70 + index,
			icon,
			appliesTo: (row: RailRow) => {
				const info = permissions.get(row);
				return (
					!!info && !info.archived && (target !== "Archive" || info.editable)
				);
			},
			run: async (
				row: RailRow,
				_ctx: unknown,
				links: Pick<ReturnType<typeof useLinks>, "open">,
			) => {
				if (row.kind !== "thing" || requestProject(row.thing, target)) return;
				links.open(
					{ kind: "thing", workspace: row.workspace, thing: row.thing },
					{ kind: "app", app: CodingApp },
				);
			},
		})),
	],
};
const openLibrary = "quangthai.project.open-library";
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
export function browse(pins = false) {
	window.dispatchEvent(new CustomEvent(openLibrary, { detail: pins }));
}
export function CoordinatorRail() {
	const root = useWorkspace(PI_WORKSPACE, read),
		listed = useThings(PI_WORKSPACE),
		me = useMe();
	const scope = projectScope(
		root.kind === "ready" ? root.held.data.info.workspace : PI_WORKSPACE,
		me?.kind === "person" ? me.person : "",
	);
	useRailRefresh(scope);
	const pinCount =
		listed.kind === "ready"
			? listed.rows.filter(
					(r) =>
						r.kind === Board.name &&
						readFlag(`${scope}.pin.${r.thing}`) === "1",
				).length
			: 0;

	return (
		<div className="qt-rail">
			<Button
				hierarchy="tertiary"
				density="compact"
				type="button"
				onClick={() => navigate(homePath([], ProjectsApp))}
			>
				<ArchiveIcon /> Projects <small>Beta</small>
			</Button>
			{pinCount > 0 && (
				<Button
					hierarchy="tertiary"
					density="compact"
					className="qp-rail-pinned"
					aria-label="Pinned projects"
					title="Pinned projects"
					type="button"
					onClick={() => browse(true)}
				>
					<KeepIcon />
					<span>{pinCount}</span>
				</Button>
			)}
			<IconButton
				hierarchy="tertiary"
				density="compact"
				type="button"
				aria-label="New Coordinator project"
				title="Browse projects"
				onClick={() => browse()}
			>
				<AddIcon />
			</IconButton>
		</div>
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
	const available = runs.filter((r) => r.report.trim()).reverse();
	return (
		<>
			{!available.length && <small>No saved reports in this project.</small>}
			{available.map((r) => {
				const title =
					threads.find((t) => t.id === r.id)?.title ?? "Worker report";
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
						aria-pressed={selected.some((item) => item.file.id === r.request)}
						onClick={() => choose({ title, file })}
					>
						<MenuBookIcon />
						<span>
							{title}
							<small>{r.report.slice(0, 90)}</small>
						</span>
						{selected.some((item) => item.file.id === r.request) && (
							<CheckIcon />
						)}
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
		[query, search] = useState(""),
		[sort, order] = useState("Recent");
	const [feedback, notify] = useState("");
	const [, refresh] = useState(0);
	const saved = projectScope(
		held?.data.info.workspace ?? PI_WORKSPACE,
		me?.kind === "person" ? me.person : "",
	);
	useRailRefresh(saved);
	function stored(key: string) {
		try {
			return localStorage.getItem(saved + key);
		} catch {
			return null;
		}
	}
	function remember(key: string, value: string) {
		try {
			storeProject(saved + key, value);
		} catch {
			notify("Could not save the project preference.");
		}
	}
	useEffect(() => {
		const mode = readFlag(`${saved}.sort`);
		if (mode === "Recent" || mode === "Created" || mode === "A to Z")
			order(mode);
	}, [saved]);
	const pinned = (id: string) => stored(`.pin.${id}`) === "1";
	const all = listed.kind === "ready" ? listed.rows : [];
	const sources = (held?.data.children.rows ?? [])
		.filter(
			(r) =>
				r.presence.kind === "present" &&
				(r.kind === SessionWorkspace.name || r.kind === Project.name),
		)
		.map((r) => ({
			id: r.workspace,
			name: r.name,
			chat: r.kind === SessionWorkspace.name,
			at: r.presence.kind === "present" ? (r.presence.touchedAt ?? 0) : 0,
		}))
		.sort((a, b) => b.at - a.at || a.name.localeCompare(b.name));
	const suggestions = sources
		.filter((row) => !row.chat && !places.some((item) => item.id === row.id))
		.slice(0, 3);
	const matches = (name: string) =>
		name.toLowerCase().includes(find.trim().toLowerCase());
	const candidates = sources.filter(
		(row) => row.chat === (source === "chats") && matches(row.name),
	);
	const things = all.filter(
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
	function resetCreation() {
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
	const activity = root;
	const times = new Map<string, number>();
	if (activity.kind === "ready")
		for (const child of activity.held.data.children.rows) {
			if (child.presence.kind === "present")
				times.set(child.workspace, child.presence.touchedAt ?? 0);
		}
	const [summaries, setSummaries] = useState<Record<string, Summary>>({});
	const report = useCallback(
		(id: string, summary: Summary) =>
			setSummaries((old) =>
				old[id]?.updated === summary.updated &&
				old[id]?.archived === summary.archived &&
				old[id]?.editable === summary.editable
					? old
					: { ...old, [id]: summary },
			),
		[],
	);
	function created(id: string) {
		return createdTime(id, stored(`.created.${id}`));
	}
	function updated(id: string) {
		return Math.max(created(id), summaries[id]?.updated ?? 0);
	}
	function timestamp(id: string) {
		return sort === "Created" ? created(id) : updated(id);
	}
	function dateText(id: string) {
		const ms = timestamp(id);
		if (!ms) return "Date unavailable";
		return new Date(ms).toLocaleDateString("en", {
			month: "short",
			day: "numeric",
			...(new Date(ms).getFullYear() !== new Date().getFullYear()
				? { year: "numeric" }
				: {}),
		});
	}

	const rows = all
		.filter(
			(r) =>
				r.kind === Board.name &&
				(!onlyPinned || pinned(r.thing)) &&
				r.name.toLowerCase().includes(query.trim().toLowerCase()),
		)
		.sort((a, b) =>
			sort === "A to Z"
				? a.name.localeCompare(b.name)
				: timestamp(b.thing) - timestamp(a.thing) ||
					a.name.localeCompare(b.name),
		);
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

	const list =
		page || (!creating && browsing) ? (
			<>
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
										if (query) search("");
										else {
											showSearch(false);
											requestAnimationFrame(() =>
												searchButton.current?.focus(),
											);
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
							onKeyDown={(e) => {
								if (e.key === "Escape") {
									e.preventDefault();
									search("");
									showSearch(false);
								}
							}}
							ref={searchButton}
							onClick={() => {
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
							{["Recent", "Created", "A to Z"].map((item) => (
								<Menu.Item
									key={item}
									onClick={() => {
										order(item);
										remember(".sort", item);
									}}
									endAdornment={sort === item ? <CheckIcon /> : undefined}
								>
									{item === "Recent" ? "Last updated" : item}
								</Menu.Item>
							))}
						</Menu.Group>
					</LibraryMenu>
					{make && (
						<Button
							hierarchy="primary"
							density="compact"
							className="qp-primary"
							type="button"
							onClick={() => {
								create(true);
								if (page) browseState(true);
							}}
						>
							New project
						</Button>
					)}
				</div>
				{feedback && <output>{feedback}</output>}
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
					const group = rows.filter((r) =>
						summaries[r.thing]?.archived
							? label === "Archived"
							: label !== "Archived" && pinned(r.thing) === pin,
					);
					if (pin && sort === "Recent")
						group.sort(
							(a, b) =>
								Number(stored(`.position.${a.thing}`) ?? 1e6) -
								Number(stored(`.position.${b.thing}`) ?? 1e6),
						);
					function move(id: string, step: number) {
						const at = group.findIndex((row) => row.thing === id);
						if (at < 0 || !group[at + step]) return;
						const next = group.slice();
						next.splice(at + step, 0, ...next.splice(at, 1));
						next.forEach((r, i) => {
							remember(`.position.${r.thing}`, String(i));
						});

						refresh((v) => v + 1);
					}

					return (
						group.length > 0 && (
							<section key={label}>
								{label !== "Projects" &&
									(!onlyPinned || label === "Archived") && <h3>{label}</h3>}
								<div className="qp-grid">
									{group.map((r) => (
										<div
											key={r.thing}
											data-unread={stored(`.unread.${r.thing}`) === "1"}
										>
											<Button
												hierarchy="tertiary"
												density="compact"
												type="button"
												aria-label={r.name}
												onClick={() => open(r.thing)}
												aria-description={[
													summaries[r.thing]?.archived ? "Archived" : "",
													pinned(r.thing) ? "Pinned" : "",
													stored(`.unread.${r.thing}`) === "1" ? "Unread" : "",
													dateText(r.thing),
												]
													.filter(Boolean)
													.join(", ")}
											>
												<CardInfo
													thing={r.thing}
													times={times}
													report={report}
												/>
												<span className="qp-card-title">
													{r.name}
													<small
														title={
															sort === "Created"
																? "Project created"
																: "Latest visible session activity or thread creation"
														}
													>
														{summaries[r.thing]?.archived ? "Archived · " : ""}
														{dateText(r.thing)}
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
														remember(
															`.pin.${r.thing}`,
															pinned(r.thing) ? "0" : "1",
														);

														refresh((v) => v + 1);
													}}
												>
													{pinned(r.thing) ? "Unpin" : "Pin"}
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
															stored(`.unread.${r.thing}`) === "1" ? "0" : "1",
														);
													}}
												>
													{stored(`.unread.${r.thing}`) === "1"
														? "Mark as read"
														: "Mark as unread"}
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
												{summaries[r.thing]?.archived ? (
													<Menu.Item onClick={() => open(r.thing)}>
														View archived project
													</Menu.Item>
												) : (
													["Settings", "Notifications", "Archive"]
														.filter(
															(item) =>
																item !== "Archive" ||
																summaries[r.thing]?.editable,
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
									))}
								</div>
							</section>
						)
					);
				})}
			</>
		) : null;
	return (
		<>
			{page && (
				<div className="qp-page">
					<main className="qt-project qp-library">
						{list}
						<ErrorLine text={action.error} />
					</main>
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
					if (creating && page) {
						resetCreation();
						browseState(false);
						return;
					}
					if (creating) {
						details.cancel();
						resetCreation();
					} else if (searching) {
						details.cancel();
						search("");
						showSearch(false);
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
							<IconButton
								hierarchy="tertiary"
								density="compact"
								type="button"
								className="qp-dismiss"
								aria-label="Close"
								disabled={action.pending}
								onClick={() => {
									resetCreation();
									browseState(false);
								}}
							>
								<CloseIcon />
							</IconButton>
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
											if (!make || !name.trim() || action.pending) return;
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
												const { thing } = await make.makeThing(
													{
														kind: Board.name,
														name: name.trim(),
														input: {
															icon,
															goal: goal.trim(),
															...(repository ? { repository } : {}),
															...(assets.length ? { files: assets } : {}),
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
												onChange={(e) => set(e.target.value)}
											/>
										</div>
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
												onClick={() => {
													resetCreation();
													if (page) browseState(false);
												}}
											>
												Cancel
											</Button>
											<Button
												hierarchy="primary"
												density="compact"
												type="submit"
												disabled={!name.trim() || action.pending}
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
