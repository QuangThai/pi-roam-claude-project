import { readDraft, writeDraft } from "./drafts.ts";
import { Button, Search, Switch, TextArea } from "@earendil-works/elanor-react";
import { ErrorLine, useAction } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect, useRef, useState } from "react";
import { Ideas } from "./autonomy.tsx";
import type { Props } from "./board-types.ts";

import { projectDate as date } from "./board-types.ts";
const PreferenceSwitch = Switch.Root;
type Panel = Pick<Props, "held"> & { hidden: boolean; draftKey: string };
export function Memory({ held, hidden, draftKey }: Panel) {
	const [note, change] = useState(() => readDraft<string>(draftKey, ""));
	function set(value: string) {
		change(value);
		writeDraft(draftKey, value);
	}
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
	// A search never hides the note being edited.
	const filtered = entries.filter(
		(e) =>
			e.id === editing?.id ||
			e.text.toLowerCase().includes(query.trim().toLowerCase()),
	);
	const root = useRef<HTMLElement>(null);
	const edited = useRef("");
	useLayoutEffect(() => {
		if (editing) {
			edited.current = editing.id;
			root.current
				?.querySelector<HTMLElement>('[aria-label="Edit memory"]')
				?.focus();
			return;
		}
		if (!edited.current) return;
		const note = Array.from(
			root.current?.querySelectorAll<HTMLElement>("[data-note]") ?? [],
		).find((n) => n.dataset.note === edited.current);
		edited.current = "";
		(
			note?.querySelector<HTMLElement>("button") ??
			root.current?.querySelector<HTMLElement>('[aria-label="Search memory"]')
		)?.focus();
	}, [editing]);

	const action = useAction(held),
		write = held.can.write;
	return (
		<section ref={root} className="qp-library qp-memory" hidden={hidden}>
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
				Switches save automatically. Select Save memory to keep a note. For chat
				decisions, start with “Remember that” or “Decision:”. Notes apply to
				future prompts.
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
				<article key={e.id} data-note={e.id}>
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
						disabled={action.pending}
						placeholder="Add a project note"
						value={note}
						maxLength={3000}
						onChange={(e) => set(e.target.value)}
					/>
					<div className="qp-note-actions">
						<Button
							hierarchy="tertiary"
							type="button"
							density="compact"
							onClick={() => set("")}
							disabled={!note || action.pending}
						>
							Clear draft
						</Button>
						<Button
							hierarchy="primary"
							density="compact"
							type="button"
							disabled={!note.trim() || action.pending}
							onClick={() =>
								action.run(async (ctx) => {
									await write.editLibrary(
										{ op: "Remember", id: crypto.randomUUID(), text: note },
										ctx,
									);
									set("");
								})
							}
						>
							Save memory
						</Button>
					</div>
				</div>
			)}
			<ErrorLine text={action.error} />
		</section>
	);
}
