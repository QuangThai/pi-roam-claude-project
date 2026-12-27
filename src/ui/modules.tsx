import {
	Button,
	IconButton,
	Input,
	Meter,
	Search,
	Switch,
	TextArea,
} from "@earendil-works/elanor-react";
import {
	ErrorLine,
	FolderIcon,
	MoreHorizIcon,
	Popover,
	useAction,
	useMe,
} from "@earendil-works/pi-roam/v1/web";
import {
	type ComponentProps,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";
import { Ideas, useControl } from "./autonomy.tsx";
import { Choice } from "./choice.tsx";
import type { Asset, Timer } from "../../contract.ts";
import { upcoming } from "../core/library.ts";
import type { Props } from "./board-types.ts";

const PreferenceSwitch = Switch.Root;

type Panel = Pick<Props, "held">;
const uid = () => crypto.randomUUID();
const date = (n: number) =>
	new Date(n).toLocaleString("en", {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
export function Memory({ held }: Panel) {
	const { enabled, auto, entries } = held.data.library;
	const [query, search] = useState("");
	const [editing, edit] = useState<(typeof entries)[number]>();
	const [deleting, remove] = useState<(typeof entries)[number]>();
	const [draft, revise] = useState("");
	const markdown = [
		"# Project memory",
		"",
		...entries.map((e) => `- ${e.text.replaceAll("\n", "\n  ")}`),
	].join("\n");
	const filtered = entries.filter((e) =>
		e.text.toLowerCase().includes(query.trim().toLowerCase()),
	);
	const [note, set] = useState("");
	const action = useAction(held),
		write = held.can.write;
	return (
		<section className="qp-library qp-memory">
			<h3>Memory</h3>
			<Ideas held={held} />
			<label className="qp-rule">
				<PreferenceSwitch
					disabled={!write || action.pending}
					checked={enabled}
					onCheckedChange={() =>
						write &&
						action.run((ctx) =>
							write.editLibrary(
								{ op: "Enabled", id: "memory", on: !enabled },
								ctx,
							),
						)
					}
				>
					<Switch.Thumb />
				</PreferenceSwitch>{" "}
				Use memory in this project
			</label>
			<label className="qp-rule">
				<PreferenceSwitch
					checked={auto}
					disabled={!write || !enabled || action.pending}
					onCheckedChange={() =>
						write &&
						action.run((ctx) =>
							write.editLibrary({ op: "Auto", id: "memory", on: !auto }, ctx),
						)
					}
				>
					<Switch.Thumb />
				</PreferenceSwitch>{" "}
				Save explicit decisions from chat
			</label>
			<small>
				Notes and switches save immediately. Start a message with “Remember
				that” or “Decision:” to save a note after the coordinator answers.
				Changes apply to future prompts. Past messages are retained.
			</small>
			<details className="qp-memory-file">
				<summary>
					MEMORY.md{" "}
					<small>
						{entries.length} {entries.length === 1 ? "note" : "notes"}
					</small>
				</summary>
				<pre>{markdown}</pre>
				<a
					href={`data:text/markdown;charset=utf-8,${encodeURIComponent(markdown)}`}
					download="MEMORY.md"
				>
					Download MEMORY.md
				</a>
			</details>
			{entries.length > 0 && (
				<Search
					rootClassName="qp-search-field"
					type="search"
					aria-label="Search memory"
					placeholder="Search memory"
					value={query}
					onChange={(e) => search(e.target.value)}
				/>
			)}
			{entries.length > 0 && !filtered.length && (
				<small>No matching notes.</small>
			)}
			{[...filtered].reverse().map((e) => (
				<article key={e.id}>
					{editing?.id === e.id ? (
						<>
							<small>Previous version</small>
							<p>{editing.text}</p>
							<TextArea
								aria-label="Edit memory"
								rows={3}
								maxLength={3000}
								value={draft}
								onChange={(event) => revise(event.target.value)}
							/>
							{editing.at !== e.at && (
								<small role="alert">
									Changed elsewhere. Cancel to view the latest note.
								</small>
							)}
							<div>
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									disabled={
										action.pending ||
										!draft.trim() ||
										draft.trim() === editing.text ||
										editing.at !== e.at
									}
									onClick={() =>
										write &&
										action.run(async (ctx) => {
											await write.editLibrary(
												{
													op: "Revise",
													id: e.id,
													expected: editing.at,
													text: draft,
												},
												ctx,
											);
											edit(undefined);
										})
									}
								>
									Save changes
								</Button>
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									onClick={() => edit(undefined)}
								>
									Cancel
								</Button>
							</div>
						</>
					) : (
						<>
							<p>{e.text}</p>
							<small>
								{e.source} {date(e.at)}
							</small>
							{write && (
								<div>
									{deleting?.id === e.id ? (
										<>
											<Button
												hierarchy="secondary"
												density="compact"
												type="button"
												disabled={action.pending}
												onClick={() =>
													action.run(async (ctx) => {
														await write.editLibrary(
															{ op: "Forget", id: e.id, expected: deleting.at },
															ctx,
														);
														remove(undefined);
													})
												}
											>
												Confirm forget
											</Button>
											<Button
												hierarchy="secondary"
												density="compact"
												type="button"
												onClick={() => remove(undefined)}
											>
												Cancel
											</Button>
										</>
									) : (
										<>
											<Button
												hierarchy="secondary"
												density="compact"
												type="button"
												disabled={action.pending || !!editing}
												onClick={() => {
													edit(e);
													revise(e.text);
													remove(undefined);
												}}
											>
												Edit
											</Button>
											<Button
												hierarchy="secondary"
												density="compact"
												type="button"
												disabled={action.pending}
												onClick={() => remove(e)}
											>
												Forget
											</Button>
										</>
									)}
								</div>
							)}
						</>
					)}
				</article>
			))}
			{write && (
				<div className="qp-memory-compose">
					<TextArea
						rows={2}
						aria-label="New memory"
						placeholder="What should the project remember?"
						value={note}
						maxLength={3000}
						onChange={(e) => set(e.target.value)}
					/>
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						disabled={!note.trim() || action.pending}
						onClick={() =>
							action.run(async (ctx) => {
								await write.editLibrary(
									{ op: "Remember", id: uid(), text: note },
									ctx,
								);
								set("");
							})
						}
					>
						Save memory
					</Button>
				</div>
			)}
			<ErrorLine text={action.error} />
		</section>
	);
}
function local(n: number) {
	const d = new Date(n);
	return new Date(n - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
export function Schedules({
	held,
	model,
	open,
}: Panel & { model: Timer["plan"]["model"]; open: (id: string) => void }) {
	const write = held.can.write,
		act = useAction(held),
		me = useMe();
	const { timers, config, links } = held.data;
	const [draft, set] = useState<Timer["plan"]>(),
		[id, edit] = useState(""),
		[remove, confirm] = useState("");
	const [zone, reportZone] = useState("");
	const read = held.can.read;
	const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	useEffect(() => {
		if (read)
			void act.run(async (ctx) => reportZone(await read.scheduleZone({}, ctx)));
	}, [read, act.run]);
	const firstRun =
		draft?.next && draft.interval === "Weekdays" && zone === localZone
			? upcoming(draft.next, draft.interval, draft.next - 1)
			: (draft?.next ?? 0);
	const suggestion = useControl({ held })?.draft;
	const ready = links.some((l) => l.id === "coordinator");
	return (
		<section
			className="qp-library qp-schedules"
			data-empty={!timers.length && !draft}
		>
			{!timers.length && !draft ? (
				<div className="qp-schedule-hint">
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
					<strong>
						Schedule recurring work, like a morning digest or a weekly report.
					</strong>
				</div>
			) : (
				<h3>Scheduled tasks</h3>
			)}
			{(!!timers.length || draft) && (
				<small>
					Each run starts a new thread. Keep Pi Roam running with background
					actions enabled.
				</small>
			)}
			{(draft || timers.length > 0) && (
				<small className="qp-timezone">
					Times shown in {localZone}.
					{zone && zone !== localZone && (
						<> Repeats follow the server clock in {zone}.</>
					)}
				</small>
			)}
			{!ready && <p>Start the coordinator to schedule tasks.</p>}
			{write && suggestion && !draft && (
				<div>
					<p>
						{suggestion.name} · {suggestion.interval}
					</p>
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						onClick={() => {
							edit("");
							set({ ...suggestion, model });
						}}
					>
						Review schedule
					</Button>
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						onClick={() =>
							act.run((ctx) =>
								write.coordinate({ op: "Clear", id: "schedule" }, ctx),
							)
						}
					>
						Dismiss
					</Button>
				</div>
			)}
			{write && ready && !draft && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={() => {
						edit("");
						set({
							name: "",
							prompt: "",
							interval: "Once",
							next: Math.ceil((Date.now() + 300000) / 60000) * 60000,
							model,
						});
					}}
				>
					New schedule
				</Button>
			)}
			{draft && write && (
				<form
					onSubmit={(e) => {
						e.preventDefault();
						act.run(async (ctx) => {
							const status = await write.background({ command: "Attach" }, ctx);
							if (!status.enabled)
								throw Error(
									"Resume background actions in Project messages first.",
								);
							await write.editTask(
								{
									op: id ? "Edit" : "Create",
									plan: draft,
									id: id || uid(),
									revision: config.revision,
								},
								ctx,
							);
							if (suggestion && suggestion.prompt === draft.prompt)
								await write.coordinate({ op: "Clear", id: "schedule" }, ctx);
							set(undefined);
						});
					}}
				>
					<h3>{id ? "Edit schedule" : "New schedule"}</h3>
					<label>
						Name
						<Input
							required
							maxLength={100}
							value={draft.name}
							onChange={(e) => set({ ...draft, name: e.target.value })}
						/>
					</label>
					<label>
						Task instructions
						<TextArea
							rows={4}
							required
							maxLength={4000}
							value={draft.prompt}
							onChange={(e) => set({ ...draft, prompt: e.target.value })}
						/>
					</label>
					<div className="qp-timing">
						<label>
							First run
							<input
								type="datetime-local"
								required
								value={draft.next ? local(draft.next) : ""}
								onChange={(e) =>
									set({ ...draft, next: Date.parse(e.target.value) || 0 })
								}
							/>
						</label>
						<Choice
							caption="Repeat"
							label="Repeat"
							value={draft.interval}
							onPick={(next) =>
								set({
									...draft,
									interval: next as Timer["plan"]["interval"],
								})
							}
							options={["Once", "Daily", "Weekdays", "Weekly"]}
						/>
					</div>
					{firstRun > 0 && (
						<small>
							{firstRun <= Date.now()
								? "Due immediately"
								: firstRun !== draft.next
									? "Weekend start moved to Monday, "
									: "First run: "}
							{firstRun > Date.now() && date(firstRun)}
							{zone && zone !== localZone && (
								<>
									{" "}
									/{" "}
									{new Date(firstRun).toLocaleString("en", { timeZone: zone })}{" "}
									in {zone}
									{draft.interval === "Weekdays"
										? " (weekends move to Monday)"
										: ""}
								</>
							)}
						</small>
					)}
					<small>
						Approve automatic worker runs in{" "}
						{config.repository?.folder || "a new scratch folder"}. Past dates
						run immediately. Native tool permissions still apply.
					</small>
					{!draft.model && <p>Select a worker model in Project settings.</p>}
					<div>
						<Button
							hierarchy="primary"
							density="compact"
							type="submit"
							disabled={
								act.pending ||
								!draft.model ||
								!draft.name.trim() ||
								!draft.prompt.trim() ||
								!draft.next
							}
						>
							Approve schedule
						</Button>{" "}
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() => set(undefined)}
						>
							Cancel
						</Button>
					</div>
				</form>
			)}
			<ErrorLine text={act.error} />

			{[...timers].reverse().map((t) => {
				const command = (op: "Pause" | "Resume" | "Delete" | "Run") =>
					write && act.run((ctx) => write.editTask({ op, id: t.id }, ctx));
				return (
					<article key={t.id}>
						<strong>{t.plan.name}</strong>
						<small>
							{t.plan.interval} · {t.status}
							{t.plan.next && !t.paused ? ` · Next ${date(t.plan.next)}` : ""}
						</small>
						{t.last > 0 && (
							<time dateTime={new Date(t.last).toISOString()}>
								Last run · {date(t.last)}
							</time>
						)}
						<details>
							<summary>Instructions</summary>
							<p>{t.plan.prompt}</p>
						</details>
						{[t.active || t.lastThread].map((thread) =>
							thread &&
							held.data.threads.some(
								(item) => item.id === thread && !item.archived,
							) ? (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									key={thread}
									onClick={() => open(thread)}
								>
									{t.active ? "Open thread" : "Open last thread"}
								</Button>
							) : null,
						)}
						{write &&
							me?.kind === "person" &&
							t.owner === me.person &&
							!t.active && (
								<div>
									{!!t.plan.next && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											disabled={act.pending}
											onClick={() => command(t.paused ? "Resume" : "Pause")}
										>
											{t.paused ? "Resume" : "Pause"}
										</Button>
									)}
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={act.pending}
										onClick={() => command("Run")}
									>
										Run now
									</Button>
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() => {
											edit(t.id);
											set({
												...t.plan,
												next: t.plan.next || Date.now() + 300000,
												model: t.plan.model ?? model,
											});
										}}
									>
										Edit
									</Button>
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={act.pending}
										onClick={() =>
											remove === t.id ? command("Delete") : confirm(t.id)
										}
									>
										{remove === t.id ? "Confirm delete" : "Delete"}
									</Button>
									{remove === t.id && (
										<Button
											hierarchy="secondary"
											density="compact"
											type="button"
											onClick={() => confirm("")}
										>
											Cancel
										</Button>
									)}
								</div>
							)}
					</article>
				);
			})}
		</section>
	);
}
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
		id: uid(),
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
		[question, ask] = useState(""),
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
	const used = files.reduce((sum, f) => sum + f.content.length, 0);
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
						const id = uid();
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
						Up to 1 MiB per file. All project viewers can read uploads.{" "}
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={close}
						>
							Done
						</Button>
					</small>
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
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									onClick={() =>
										remove === f.id
											? act.run((ctx) =>
													write.editLibrary({ op: "Remove", id: f.id }, ctx),
												)
											: confirm(f.id)
									}
								>
									{remove === f.id
										? "Confirm remove"
										: f.kind === "Folder"
											? "Delete folder"
											: "Remove"}
								</Button>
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
								const url = text
									? `data:text/plain;charset=utf-8,${encodeURIComponent(f.content)}`
									: "data:" +
										(f.kind === "Image" ? f.mime : "application/octet-stream") +
										";base64," +
										f.content;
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
														<dd>
															{(text
																? new Blob([f.content]).size
																: Math.max(
																		0,
																		Math.floor(
																			(f.content.replace(/=+$/, "").length *
																				3) /
																				4,
																		),
																	)
															).toLocaleString()}{" "}
															bytes
														</dd>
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
											<>
												{text ? (
													<pre>{f.content.slice(0, 12000)}</pre>
												) : f.kind === "Image" ? (
													<img alt={f.path} src={url} />
												) : (
													<small>Binary file</small>
												)}
												<a download={f.path.split("/").pop()} href={url}>
													Download
												</a>
											</>
										)}
										{write && (
											<>
												{" "}
												{text && (
													<>
														<Input
															aria-label="Question about file"
															value={question}
															onChange={(e) => ask(e.target.value)}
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
																	ask("");
																	show(f.id);
																})
															}
														>
															Ask coordinator
														</Button>
														{sent === f.id && <small>Sent</small>}
													</>
												)}
											</>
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
								<a
									download="report.md"
									href={`data:text/plain;charset=utf-8,${encodeURIComponent(r.report)}`}
								>
									Download
								</a>{" "}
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
														id: uid(),
													},
													ctx,
												),
											)
										}
									>
										Save to memory
									</Button>
								)}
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
