import { Button, Search } from "@earendil-works/elanor-react";
import { CodingApp, Project } from "@earendil-works/pi-roam/v1/coding";
import {
	ChatBubbleIcon,
	ErrorLine,
	FolderIcon,
	useAction,
	useLinks,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import {
	LocationPicker,
	useNearestDefaults,
} from "@earendil-works/pi-roam/v1/web/sessions";
import { useState } from "react";
import { messages } from "../../../plugin.ts";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import type { Props } from "../board-types.ts";

export function withoutFolder(config: Props["held"]["data"]["config"]) {
	const { repository: _repository, ...rest } = config;
	return rest;
}
export function Repository({
	workspace,
	held,
}: Pick<Props, "workspace" | "held">) {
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
export function ChatReferences({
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
export function FolderLinks({
	workspace,
	held,
}: Pick<Props, "workspace" | "held">) {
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
		<section className="qp-folder-links">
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
