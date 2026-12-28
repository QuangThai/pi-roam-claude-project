import {
	Button,
	IconButton,
	Input,
	Search,
	TextArea,
} from "@earendil-works/elanor-react";
import {
	AddIcon,
	ArchiveIcon,
	CheckIcon,
	CloudIcon,
	ErrorLine,
	FolderIcon,
	Menu,
	MenuBookIcon,
	SearchIcon,
	useAction,
	usePopup,
	useLinks,
	useThings,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useRef, useState } from "react";
import { Choice } from "../choice.tsx";
import { useDraft } from "../use-draft.ts";
import { Files } from "../files.tsx";
import { DocumentKind } from "@earendil-works/pi-roam/v1/markdown-documents";
import { type Props, none } from "../board-types.ts";

const noDocument = { name: "", content: "" };

export function ResourceLinks({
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
export function Materials({
	instructions,
	workspace,
	held,
	repositories,
	draftKey,
}: Pick<Props, "workspace" | "held"> & {
	draftKey: string;
	instructions: React.ReactNode;
	repositories: React.ReactNode;
}) {
	const all = useThings(workspace);
	const parent = useWorkspace(workspace, none);
	const make = parent.kind === "ready" ? parent.held.can.make : undefined;
	const action = useAction(held);
	const links = useLinks();
	const [query, search] = useState("");
	const [document, draft] = useDraft(draftKey, noDocument);
	const { name, content } = document;
	const write = held.can.write;
	const docs =
		all.kind === "ready"
			? all.rows.filter((row) => row.kind === DocumentKind.name)
			: [];
	const referenceStates = new Map(
		held.data.references.map((r) => [r.thing, r.state]),
	);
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
	const [adding, add] = useState(document !== noDocument);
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
	const [dragging, drag] = useState(false);
	const documents = type === "All types" || type === "Documents";
	const groupView = (group: string) => {
		const files = filtered.filter(
			(d) =>
				(referenceStates.get(d.thing) ?? "Available in workspace") === group,
		);
		if (group === "Pinned" && !files.length && !extra && !dragging) return null;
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
										write.reference({ thing: d.thing, state: "Removed" }, ctx),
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
	};
	return (
		<section
			className="qp-docs"
			ref={root}
			onDragStartCapture={() => drag(true)}
			onDragEndCapture={() => drag(false)}
		>
			<div className="qp-context-heading">
				<h3>Project context</h3>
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
			</div>
			{instructions}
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
								draft(noDocument);
								add(false);
							});
						}}
					>
						<Input
							aria-label="Document name"
							required
							placeholder="Name"
							value={name}
							onChange={(e) => draft({ ...document, name: e.target.value })}
						/>
						<TextArea
							aria-label="Document content"
							placeholder="Markdown"
							value={content}
							onChange={(e) => draft({ ...document, content: e.target.value })}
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
			{documents && ["Pinned", "Linked"].map(groupView)}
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
				repositories={type === "All types" && !query && repositories}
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
			{documents && groupView("Available in workspace")}
			<ErrorLine text={action.error} />
		</section>
	);
}
