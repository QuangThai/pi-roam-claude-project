import { Button, IconButton } from "@earendil-works/elanor-react";
import { idOf, PI_WORKSPACE } from "@earendil-works/pi-roam/v1";
import { CodingApp } from "@earendil-works/pi-roam/v1/coding";
import {
	AddIcon,
	ArchiveIcon,
	CheckIcon,
	ChevronRightIcon,
	FolderIcon,
	homePath,
	InboxIcon,
	KeepIcon,
	KeepOffIcon,
	navigate,
	OpenInNewIcon,
	SettingsIcon,
	useLinks,
	useMe,
	useThing,
	useThings,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import type {
	CodingRailRow,
	RailRow,
} from "@earendil-works/pi-roam/v1/web/coding";
import { useLayoutEffect } from "react";
import { messages, projectPlugin } from "../../plugin.ts";
import { Board } from "../../contract.ts";
import { ProjectIcon } from "./components/project-icon.tsx";
import {
	ProjectsApp,
	read,
	projectScope,
	readFlag,
	storeProject,
	useRailRefresh,
	useProjectFolds,
	requestProject,
	browse,
} from "./library/navigation.ts";

type BoardRow = Extract<RailRow, { kind: "thing" }>;
const scopes = new WeakMap<RailRow, string>();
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
	return (
		<span className="qp-rail-icon">
			{board.kind !== "ready" ? (
				<FolderIcon />
			) : board.held.data.archived ? (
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
	useRailRefresh(
		scope,
		row.kind === "thing" ? { thing: row.thing } : undefined,
	);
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
export function CoordinatorRail() {
	const root = useWorkspace(PI_WORKSPACE, read),
		listed = useThings(PI_WORKSPACE),
		me = useMe();
	const scope = projectScope(
		root.kind === "ready" ? root.held.data.info.workspace : PI_WORKSPACE,
		me?.kind === "person" ? me.person : "",
	);
	useRailRefresh(scope, "header");
	const fold = useProjectFolds(scope, true);
	const { collapsed, toggle } = fold("sidebar");
	const pinCount =
		listed.kind === "ready"
			? listed.rows.filter(
					(r) =>
						r.kind === Board.name &&
						readFlag(`${scope}.pin.${r.thing}`) === "1",
				).length
			: 0;

	return (
		<div className="qt-rail" data-collapsed={collapsed}>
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
				className="qp-rail-toggle"
				aria-label={collapsed ? "Expand projects" : "Collapse projects"}
				title={collapsed ? "Expand projects" : "Collapse projects"}
				aria-expanded={!collapsed}
				onClick={toggle}
			>
				<ChevronRightIcon />
			</IconButton>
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
