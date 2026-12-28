import { Button, Search } from "@earendil-works/elanor-react";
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
	ExpandLessIcon,
	ExpandMoreIcon,
	FolderIcon,
	FolderOpenIcon,
	ForumIcon,
	GroupIcon,
	HistoryIcon,
	HomeIcon,
	HowToVoteIcon,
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
	MenuBookIcon,
	MenuIcon,
	MonitoringIcon,
	MoreHorizIcon,
	MoveUpIcon,
	NeurologyIcon,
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
	ViewAgendaIcon,
	ViewColumn2Icon,
	VisibilityIcon,
	VisibilityOffIcon,
	WarningIcon,
} from "@earendil-works/pi-roam/v1/web";
import { useRef, useState, useLayoutEffect } from "react";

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
	useLayoutEffect(() => {
		if (!visible) return;
		const anchor = trigger.current;
		const popup = anchor?.parentElement?.querySelector("section");
		const dialog = anchor?.closest('[role="dialog"],dialog');
		if (!popup || !dialog || !anchor) return;
		function place() {
			if (!popup || !dialog || !anchor) return;
			const box = dialog.getBoundingClientRect();
			const top = Math.max(0, box.top) + 10,
				bottom = Math.min(innerHeight, box.bottom) - 10;
			popup.style.maxHeight = `${Math.max(100, bottom - top)}px`;
			popup.style.translate = "none";
			const rect = popup.getBoundingClientRect();
			const y = Math.max(top, Math.min(rect.top, bottom - rect.height));
			const x = Math.max(
				box.left + 6,
				Math.min(rect.left, box.right - 6 - rect.width),
			);
			popup.style.translate = `${x - rect.left}px ${y - rect.top}px`;
		}
		place();
		const observer = new ResizeObserver(place);
		observer.observe(dialog);
		observer.observe(popup);
		return () => observer.disconnect();
	}, [visible]);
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
