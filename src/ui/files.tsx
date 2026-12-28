import { Button, IconButton, Input, Meter } from "@earendil-works/elanor-react";
import {
	ErrorLine,
	FolderIcon,
	MoreHorizIcon,
	Popover,
	useAction,
} from "@earendil-works/pi-roam/v1/web";
import {
	type ComponentProps,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import type { Asset, AssetInfo } from "../../contract.ts";
import type { Props } from "./board-types.ts";

type Panel = Pick<Props, "held">;
async function encode(f: File): Promise<string> {
	const bytes = new Uint8Array(await f.arrayBuffer());
	let raw = "";
	for (let i = 0; i < bytes.length; i += 8192)
		raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
	return btoa(raw);
}
export async function projectFile(f: File, folder = ""): Promise<Asset> {
	if (f.size > 1048576) throw Error("Choose files up to 1 MiB each.");
	const kind = /^image\/(png|jpeg|gif|webp)$/.test(f.type)
		? "Image"
		: f.type.startsWith("text/") ||
				/\.(txt|md|ts|js|json|yaml|yml|py|csv)$/i.test(f.name)
			? "Text"
			: "Binary";
	const file: Asset = {
		id: crypto.randomUUID(),
		path:
			(folder.trim() ? `${folder.trim()}/` : "") +
			(f.webkitRelativePath || f.name),
		kind,
		content: kind === "Text" ? await f.text() : await encode(f),
		mime: f.type,
		pinned: false,
		at: Date.now(),
	};
	return file;
}
// The native disclosure can also be opened by a pinned item or the folder menu.
function FileDetails({
	summary,
	children,
	...props
}: Omit<ComponentProps<"details">, "children"> & {
	summary: ReactNode;
	children: () => ReactNode;
}) {
	const [expanded, setExpanded] = useState(false);
	return (
		<details
			{...props}
			onToggle={(event) => setExpanded(event.currentTarget.open)}
		>
			<summary>{summary}</summary>
			{expanded && children()}
		</details>
	);
}

/** Loads one file when its row is opened. A stored file never changes, so its id is enough. */
function FileContent({ held, file }: Panel & { file: AssetInfo }) {
	const load = useAction(held),
		read = held.can.read;
	const [content, set] = useState<string>(),
		[attempt, retry] = useState(0);
	useEffect(() => {
		if (!read) return;
		let live = true;
		void load.overlap(async (ctx) => {
			const next = await read.fileContent({ id: file.id }, ctx);
			if (live) set(next);
		});
		return () => {
			live = false;
		};
	}, [read, load.overlap, file.id, attempt]);
	if (content === undefined)
		return load.error ? (
			<div className="qp-actions">
				<ErrorLine text={load.error} />
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={() => retry((n) => n + 1)}
				>
					Try again
				</Button>
			</div>
		) : (
			<output className="qp-loading">Loading file…</output>
		);
	const text = file.kind === "Text" || file.kind === "Artifact";
	const url = text
		? `data:text/plain;charset=utf-8,${encodeURIComponent(content)}`
		: "data:" +
			(file.kind === "Image" ? file.mime : "application/octet-stream") +
			";base64," +
			content;
	return (
		<>
			{text ? (
				<pre>{content.slice(0, 12000)}</pre>
			) : file.kind === "Image" ? (
				<img alt={file.path} src={url} />
			) : (
				<small>Binary file</small>
			)}
			<div className="qp-actions">
				<a download={file.path.split("/").pop()} href={url}>
					Download
				</a>
			</div>
		</>
	);
}

const fileDate = new Intl.DateTimeFormat("en", {
	month: "short",
	day: "numeric",
});

export function Files({
	repositories,
	type,
	sort,
	creating,
	picking,
	held,
	query,
	uploading,
	close,
}: Panel & {
	repositories?: React.ReactNode;
	type: string;
	sort: string;
	creating: boolean;
	picking: boolean;
	query: string;
	uploading: boolean;
	close: () => void;
}) {
	const {
		library: { files },
		runs,
		threads,
	} = held.data;
	const write = held.can.write,
		act = useAction(held);
	const [folder, change] = useState(""),
		[questions, ask] = useState<Record<string, string>>({}),
		[remove, confirm] = useState(""),
		[sent, show] = useState("");
	const folderTrigger = useRef<HTMLButtonElement | null>(null);
	const [folderMenu, optionsFor] = useState("");
	function dismiss() {
		optionsFor("");
		confirm("");
		markCopied("");
	}
	const [info, inspect] = useState(""),
		[copied, markCopied] = useState("");
	const [batchState, progress] = useState({ done: 0, total: 0 });
	const [pendingFiles, retry] = useState<Asset[]>([]);
	const [failures, failed] = useState<string[]>([]);
	function sendFiles(batch: File[] | Asset[]) {
		if (!write || !batch.length || act.pending) return;
		progress({ done: 0, total: batch.length });
		failed([]);
		retry([]);
		act.run(async (ctx) => {
			const unsent: Asset[] = [];
			const errors: string[] = [];
			for (const [index, f] of batch.entries()) {
				let file: Asset | undefined;
				try {
					file = f instanceof File ? await projectFile(f, folder) : f;
					await write.editLibrary({ op: "Upload", id: file.id, file }, ctx);
				} catch (error) {
					if (file) unsent.push(file);
					const path = f instanceof File ? f.name : f.path;
					errors.push(
						[
							path,
							error instanceof Error ? error.message : "Upload failed",
						].join(": "),
					);
				}
				progress({ done: index + 1, total: batch.length });
			}
			retry(unsent);
			failed(errors);
		});
	}
	const [directory, enter] = useState(""),
		[newName, rename] = useState("");
	const picker = useRef<HTMLInputElement>(null);
	const needle = query.trim().toLowerCase();
	const matches = (s: string) => s.toLowerCase().includes(needle);
	const scoped = files.filter(
		(f) => !directory || f.path.startsWith(`${directory}/`),
	);
	const rows = scoped
		.filter(
			(f) =>
				matches(f.path) &&
				(type === "All types" ||
					(type === "Images" && f.kind === "Image") ||
					(type === "Artifacts" && f.kind === "Artifact") ||
					(type === "Documents" && ["Text", "Binary"].includes(f.kind))),
		)
		.filter(
			(f) =>
				query ||
				type !== "All types" ||
				!scoped.some(
					(parent) =>
						parent.kind === "Folder" && f.path.startsWith(`${parent.path}/`),
				),
		)
		.sort(
			(a, b) =>
				Number(b.pinned) - Number(a.pinned) ||
				(sort === "Name" ? a.path.localeCompare(b.path) : b.at - a.at),
		);
	const used = files.reduce((sum, f) => sum + f.size, 0);
	const titles = new Map(threads.map((t) => [t.id, t.title]));
	const savedFiles = new Set(files.map((f) => f.id));
	const reportTitle = (id: string) => titles.get(id) || "Worker report";
	const reports =
		(type === "All types" || type === "Artifacts") && !directory
			? runs
					.filter(
						(r) => r.report && matches([reportTitle(r.id), r.report].join(" ")),
					)
					.reverse()
					.sort((a, b) =>
						sort === "Name"
							? reportTitle(a.id).localeCompare(reportTitle(b.id))
							: b.proof.answerAt - a.proof.answerAt,
					)
			: [];
	return (
		<section className="qp-library qp-files">
			{directory && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={() => {
						enter(directory.split("/").slice(0, -1).join("/"));
						change(directory.split("/").slice(0, -1).join("/"));
					}}
				>
					All files / {directory}
				</Button>
			)}
			{picking && <p>Choose a worker report below and select Save to files.</p>}
			{write && creating && (
				<form
					onSubmit={(e) => {
						e.preventDefault();
						const id = crypto.randomUUID();
						act.run(async (ctx) => {
							await write.editLibrary(
								{
									op: "Upload",
									id,
									file: {
										id,
										kind: "Folder",
										path: (directory ? `${directory}/` : "") + newName.trim(),
										at: Date.now(),
										content: "",
										mime: "",
										pinned: false,
									},
								},
								ctx,
							);
							rename("");
							close();
						});
					}}
				>
					<Input
						aria-label="Folder name"
						required
						maxLength={200}
						value={newName}
						onChange={(e) => rename(e.target.value)}
						placeholder="Folder name"
					/>
					<div>
						<Button
							hierarchy="primary"
							density="compact"
							type="submit"
							disabled={!newName.trim() || act.pending}
						>
							Create folder
						</Button>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={close}
						>
							Cancel
						</Button>
					</div>
				</form>
			)}
			{write && uploading && (
				<>
					<div className="qp-line">
						<Input
							aria-label="Destination folder"
							placeholder="Folder (optional)"
							value={folder}
							onChange={(e) => change(e.target.value)}
						/>
						<input
							hidden
							style={{ display: "none" }}
							type="file"
							ref={picker}
							multiple
							aria-label="Upload files"
							onChange={(e) => {
								const batch = Array.from(e.target.files || []);
								e.target.value = "";
								sendFiles(batch);
							}}
						/>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={act.pending}
							onClick={() => picker.current?.click()}
						>
							Upload
						</Button>
					</div>
					<small>
						Up to 1 MiB per file. All project viewers can read uploads.
					</small>
					<div className="qp-actions">
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={close}
						>
							Done
						</Button>
					</div>
				</>
			)}
			{batchState.total > 0 && (
				<div className="qp-upload-state">
					<output>
						{batchState.done} / {batchState.total} processed
					</output>
					<progress
						value={batchState.done}
						max={batchState.total}
						aria-label="Upload progress"
					/>
					{failures.map((error, index) => (
						<small key={error + String(index)}>{error}</small>
					))}
					{pendingFiles.length > 0 && (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={act.pending}
							onClick={() => sendFiles(pendingFiles)}
						>
							Retry failed files
						</Button>
					)}
					{batchState.done === batchState.total && (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() => {
								progress({ done: 0, total: 0 });
								failed([]);
								retry([]);
							}}
						>
							Dismiss
						</Button>
					)}
				</div>
			)}
			<ErrorLine text={act.error} />
			{rows.length > 0 && (
				<div className="qp-file-total">
					<small>Files</small>
					<small>Edited</small>
				</div>
			)}
			{!rows.length &&
				!reports.length &&
				type !== "All types" &&
				type !== "Links" && <small>No matching files</small>}
			{rows.map((f) => {
				const text = f.kind === "Text" || f.kind === "Artifact";
				const question = questions[f.id] ?? "";
				const actions = (
					<div className="qp-file-actions">
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							aria-expanded={info === f.id}
							onClick={(e) => {
								const details =
									e.currentTarget
										.closest(".qp-file-row")
										?.querySelector("details") ??
									folderTrigger.current
										?.closest(".qp-file-row")
										?.querySelector("details");
								if (details) details.open = true;
								inspect(info === f.id ? "" : f.id);
								dismiss();
							}}
						>
							Get info
						</Button>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={async () => {
								try {
									await navigator.clipboard.writeText(f.path);
									markCopied(f.id);
								} catch {
									markCopied("error");
								}
							}}
						>
							{copied === f.id
								? "Path copied"
								: copied === "error"
									? "Copy unavailable"
									: "Copy path"}
						</Button>
						{write && (
							<>
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									onClick={() =>
										act.run((ctx) =>
											write.editLibrary(
												{ op: "Pin", id: f.id, on: !f.pinned },
												ctx,
											),
										)
									}
								>
									{f.pinned ? "Unpin" : "Pin"}
								</Button>
								{remove === f.id ? (
									<>
										{/* Keep takes the place of Remove, so a double click cannot delete. */}
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											onClick={() => confirm("")}
										>
											Keep
										</Button>
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											className="qp-danger"
											disabled={act.pending}
											onClick={() =>
												act.run((ctx) =>
													write.editLibrary({ op: "Remove", id: f.id }, ctx),
												)
											}
										>
											Confirm remove
										</Button>
									</>
								) : (
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() => confirm(f.id)}
									>
										{f.kind === "Folder" ? "Delete folder" : "Remove"}
									</Button>
								)}
							</>
						)}
					</div>
				);
				return (
					<div
						className="qp-file-row"
						key={f.id}
						data-directory={f.kind === "Folder"}
					>
						<FileDetails
							data-file={f.id}
							key={f.id}
							draggable={!!write}
							onDragStart={(e) =>
								e.dataTransfer.setData("application/x-qp-item", f.id)
							}
							summary={
								<>
									{f.pinned ? "Pinned · " : ""}
									{f.kind === "Folder" && <FolderIcon />}
									{directory ? f.path.slice(directory.length + 1) : f.path}
									<time dateTime={new Date(f.at).toISOString()}>
										{fileDate.format(f.at)}
									</time>
								</>
							}
						>
							{() => {
								return (
									<>
										{f.kind !== "Folder" && actions}
										{info === f.id && (
											<dl className="qp-file-info">
												<dt>Path</dt>
												<dd>{f.path}</dd>
												<dt>Type</dt>
												<dd>{f.mime || f.kind}</dd>
												<dt>Edited</dt>
												<dd>{new Date(f.at).toLocaleString()}</dd>
												{f.kind === "Folder" ? (
													<>
														<dt>Contents</dt>
														<dd>
															{
																files.filter((item) =>
																	item.path.startsWith(`${f.path}/`),
																).length
															}{" "}
															items
														</dd>
													</>
												) : (
													<>
														<dt>Size</dt>
														<dd>{f.bytes.toLocaleString()} bytes</dd>
													</>
												)}
											</dl>
										)}
										{f.kind === "Folder" ? (
											<Button
												hierarchy="secondary"
												density="compact"
												type="button"
												onClick={() => {
													enter(f.path);
													change(f.path);
												}}
											>
												Open folder
											</Button>
										) : (
											<FileContent held={held} file={f} />
										)}
										{write && text && (
											<div className="qp-ask">
												<Input
													aria-label="Question about file"
													value={question}
													onChange={(e) =>
														ask({ ...questions, [f.id]: e.target.value })
													}
													placeholder="Ask about the first 12,000 characters"
												/>
												<Button
													hierarchy="secondary"
													density="compact"
													type="button"
													disabled={!question.trim() || act.pending}
													onClick={() =>
														act.run(async (ctx) => {
															await write.editLibrary(
																{ op: "Send", id: f.id, text: question },
																ctx,
															);
															ask((rows) => ({ ...rows, [f.id]: "" }));
															show(f.id);
														})
													}
												>
													Ask coordinator
												</Button>
												{sent === f.id && <small>Sent</small>}
											</div>
										)}
									</>
								);
							}}
						</FileDetails>
						{f.kind === "Folder" && (
							<div className="qp-folder-options">
								<Popover.Root
									popup={{
										open: folderMenu === f.id,
										onOpenChange: (open) => {
											dismiss();
											if (open) optionsFor(f.id);
										},
									}}
								>
									<Popover.Trigger
										onClick={(e) => {
											folderTrigger.current =
												e.currentTarget as HTMLButtonElement;
										}}
										render={
											<IconButton
												hierarchy="tertiary"
												density="compact"
												aria-label={`Folder options for ${f.path}`}
											/>
										}
									>
										<MoreHorizIcon />
									</Popover.Trigger>
									<Popover.Portal>
										<Popover.Positioner align="end">
											<Popover.Popup
												className="qp-thread-flyout"
												aria-label="Folder actions"
											>
												{actions}
											</Popover.Popup>
										</Popover.Positioner>
									</Popover.Portal>
								</Popover.Root>
							</div>
						)}
					</div>
				);
			})}
			{!directory && repositories}
			{reports.length > 0 && <h3>Artifacts · {reports.length}</h3>}

			{reports.map((r) => {
				const title = reportTitle(r.id);
				return (
					<FileDetails key={r.request} summary={title}>
						{() => (
							<>
								<small>
									{r.state} · {r.proof.checks}
								</small>
								<pre>{r.report}</pre>
								<div className="qp-actions">
									{write && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											disabled={act.pending || savedFiles.has(r.request)}
											onClick={() =>
												act.run((ctx) =>
													write.editLibrary(
														{
															op: "Upload",
															id: r.request,
															file: {
																id: r.request,
																path: `Artifacts/${r.request}.md`,
																kind: "Artifact",
																mime: "text/markdown",
																content: r.report,
																pinned: false,
																at: Date.now(),
															},
														},
														ctx,
													),
												)
											}
										>
											{savedFiles.has(r.request)
												? "Saved to files"
												: "Save to files"}
										</Button>
									)}
									{write && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											onClick={() =>
												act.run((ctx) =>
													write.editLibrary(
														{
															op: "Remember",
															text: r.report.slice(0, 3000),
															source: title,
															id: crypto.randomUUID(),
														},
														ctx,
													),
												)
											}
										>
											Save to memory
										</Button>
									)}
									<a
										download="report.md"
										href={`data:text/plain;charset=utf-8,${encodeURIComponent(r.report)}`}
									>
										Download
									</a>
								</div>
							</>
						)}
					</FileDetails>
				);
			})}
			<div className="qp-file-total">
				<small>Project storage</small>
				<small>
					{files.length} / 100 items · {(used / 60000).toFixed(1)}%
				</small>
			</div>
			<Meter.Root aria-label="Project file storage" max={6000000} value={used}>
				<Meter.Track>
					<Meter.Indicator />
				</Meter.Track>
			</Meter.Root>
		</section>
	);
}
