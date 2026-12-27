import { Button, Input, Search, TextArea } from "@earendil-works/elanor-react";
import { ErrorLine, useAction } from "@earendil-works/pi-roam/v1/web";
import { useCallback, useEffect, useRef, useState } from "react";
import { scanRepository } from "../../core/actions.ts";
import { Choice } from "../choice.tsx";
import type { FilePage, Threads } from "../../../contract.ts";
import type { Props } from "../board-types.ts";

type OtherProps = {
	held: Props["held"];
	target: import("@earendil-works/pi-roam/v1").ThingId;
};
export function RepoReader({ held, target }: OtherProps) {
	const work = useAction(held),
		write = held.can.write;
	const [page, set] = useState<FilePage>(),
		[path, enter] = useState(""),
		[query, search] = useState(""),
		[question, ask] = useState(""),
		[offset, move] = useState(0),
		[sent, confirm] = useState(false);
	const run = work.run;
	const cancel = useRef(false);
	const [scanning, mark] = useState(false),
		[progress, describe] = useState(""),
		[matches, found] = useState<
			Array<{ path: string; line: string; offset: number }>
		>([]);
	useEffect(
		() => () => {
			cancel.current = true;
		},
		[],
	);
	function scan() {
		if (!write || !query.trim() || work.pending) return;
		cancel.current = false;
		found([]);
		set(undefined);
		confirm(false);
		void run(async (ctx) => {
			mark(true);
			try {
				await scanRepository(write, ctx, target, query, cancel, describe, (m) =>
					found((old) => [...old, m]),
				);
			} finally {
				mark(false);
			}
		});
	}
	function browse(path: string, query = "", offset = 0, send = false) {
		if (!write) return;
		confirm(false);
		void run(async (ctx) => {
			const data = await write.browse(
				{
					target,
					path,
					query,
					offset,
					...(send && page
						? {
								revision: page.revision,
								expected: page.text,
								ask: question,
								request: crypto.randomUUID(),
							}
						: {}),
				},
				ctx,
			);
			set(data);
			enter(path);
			search(query);
			move(offset);
			confirm(send);
			ask("");
		});
	}
	useEffect(() => {
		if (!write) return;
		void run(async (ctx) =>
			set(await write.browse({ target, path: "", query: "", offset: 0 }, ctx)),
		);
	}, [write, target, run]);
	const up = page?.path.split("/").slice(0, -1).join("/") ?? "";
	return (
		<section className="qp-remote">
			<form
				className="qp-lookup"
				onSubmit={(e) => {
					e.preventDefault();
					set(undefined);
					found([]);
					describe("");
					browse(path.trim(), query);
				}}
			>
				<Input
					aria-label="Repository path"
					value={path}
					onChange={(e) => enter(e.target.value)}
					placeholder="Repository root"
				/>
				<Search
					rootClassName="qp-search-field"
					type="search"
					aria-label="Find files"
					placeholder="File name or source text"
					maxLength={200}
					value={query}
					onChange={(e) => search(e.target.value)}
				/>
				<div className="qp-form-actions">
					<Button
						hierarchy="primary"
						density="compact"
						type="submit"
						disabled={work.pending}
					>
						Open
					</Button>
					{scanning ? (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() => {
								cancel.current = true;
							}}
						>
							Stop search
						</Button>
					) : (
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={work.pending || !query.trim()}
							onClick={scan}
						>
							Search all text
						</Button>
					)}
				</div>
			</form>
			<ErrorLine text={work.error} />
			<output>{progress}</output>
			{!page &&
				matches.map((m) => (
					<Button
						hierarchy="tertiary"
						density="compact"
						key={m.path}
						className="qp-entry"
						type="button"
						disabled={work.pending}
						onClick={() => browse(m.path, "", m.offset)}
					>
						{m.path} · {m.line}
					</Button>
				))}
			{page && (
				<>
					<div className="qp-line">
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={work.pending}
							onClick={() => browse("")}
						>
							Root
						</Button>
						{page.path && (
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={work.pending}
								onClick={() => browse(up)}
							>
								Up
							</Button>
						)}
						<strong>{page.path || "Repository files"}</strong>
					</div>
					{page.file ? (
						<>
							<pre>{page.text}</pre>
							<div className="qp-line">
								{offset > 0 && (
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={work.pending}
										onClick={() => browse(page.path, "", offset - 12000)}
									>
										Previous excerpt
									</Button>
								)}
								{page.partial && (
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										disabled={work.pending}
										onClick={() => browse(page.path, "", offset + 12000)}
									>
										Next excerpt
									</Button>
								)}
							</div>
							<TextArea
								aria-label="File question"
								value={question}
								onChange={(e) => ask(e.target.value)}
								maxLength={2000}
								placeholder="Ask about this excerpt…"
								rows={2}
							/>
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={!question.trim() || work.pending}
								onClick={() => browse(page.path, "", offset, true)}
							>
								Send excerpt to coordinator
							</Button>
							{sent && <output>Excerpt sent to this conversation.</output>}
						</>
					) : (
						<>
							{page.entries.map((e) => (
								<Button
									hierarchy="tertiary"
									density="compact"
									type="button"
									className="qp-entry"
									disabled={work.pending}
									key={e.path}
									onClick={() => browse(e.path)}
								>
									{e.path}
									{e.kind === "directory" ? "/" : ""}
								</Button>
							))}
							{!page.entries.length && <p>No matching files.</p>}
							{!query && offset > 0 && (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									onClick={() => browse(page.path, "", offset - 200)}
								>
									Previous files
								</Button>
							)}
							{!query && page.partial && (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									onClick={() => browse(page.path, "", offset + 200)}
								>
									More files
								</Button>
							)}
							{query && page.partial && (
								<small>
									Partial results. Refine the search or open a relative path.
								</small>
							)}
						</>
					)}
				</>
			)}
		</section>
	);
}
export function RemoteThreads({ held, target }: OtherProps) {
	const work = useAction(held),
		write = held.can.write;
	const [threads, set] = useState<Threads>([]),
		[id, select] = useState(""),
		[title, edit] = useState(""),
		[result, tell] = useState(""),
		[confirm, choose] = useState<"Stop" | "Rename" | "Archive" | "Restore">();
	const run = work.run;
	const current = threads.find((r) => r.id === id);
	const load = useCallback(() => {
		if (!write) return;
		set([]);
		choose(undefined);
		tell("");
		void run(async (ctx) => set(await write.remoteThreads({ target }, ctx)));
	}, [target, write, run]);
	useEffect(load, [load]);
	function apply() {
		if (!current || !confirm || !write) return;
		tell("");
		void run(async (ctx) => {
			const rows = await write.remoteThreads(
				{
					target,
					change: {
						id,
						action: confirm,
						title: confirm === "Rename" ? title.trim() : current.title,
						expected: current.title,
					},
				},
				ctx,
			);
			set(rows);
			tell(
				confirm === "Stop"
					? "Stop requested. Review the worker before releasing its assignment."
					: confirm === "Rename"
						? "Thread renamed."
						: confirm === "Archive"
							? "Thread archived."
							: "Thread restored.",
			);
			choose(undefined);
			edit("");
		});
	}
	return (
		<section className="qp-remote">
			<div className="qp-line">
				<Choice
					label="Remote thread"
					value={id}
					onPick={(next) => {
						select(next);
						choose(undefined);
						edit("");
						tell("");
					}}
					options={[
						{ value: "", label: "Choose a thread" },
						...threads.map((t) => ({
							value: t.id,
							label: `${t.archived ? "Archived" : t.status} · ${t.title}`,
						})),
					]}
				/>
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={load}
					disabled={work.pending}
				>
					Refresh
				</Button>
			</div>
			{current && (
				<>
					<strong title={current.title}>{current.title}</strong>
					{!confirm ? (
						<div className="qp-line">
							{current.archived ? (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									onClick={() => choose("Restore")}
								>
									Restore thread
								</Button>
							) : (
								<>
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() => choose("Rename")}
									>
										Rename thread
									</Button>
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() => choose("Stop")}
									>
										Stop worker
									</Button>
									<Button
										hierarchy="secondary"
										density="compact"
										type="button"
										onClick={() => choose("Archive")}
									>
										Archive thread
									</Button>
								</>
							)}
						</div>
					) : (
						<div className="qp-line">
							{confirm === "Rename" && (
								<Input
									aria-label="New thread name"
									maxLength={200}
									placeholder="New thread name"
									value={title}
									onChange={(e) => edit(e.target.value)}
								/>
							)}
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={
									work.pending || (confirm === "Rename" && !title.trim())
								}
								onClick={apply}
							>
								Confirm {confirm.toLowerCase()}
							</Button>
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								disabled={work.pending}
								onClick={() => choose(undefined)}
							>
								Cancel
							</Button>
						</div>
					)}
				</>
			)}
			<output>{result}</output>
			<ErrorLine text={work.error} />
		</section>
	);
}
