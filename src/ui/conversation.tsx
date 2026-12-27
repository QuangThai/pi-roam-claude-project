import { Button } from "@earendil-works/elanor-react";
import type { SessionId } from "@earendil-works/pi-roam/v1";
import {
	AgentConversation,
	ROOT_MAIN,
	type SessionSummary,
} from "@earendil-works/pi-roam/v1/sessions";
import {
	useAction,
	useHeld,
	useMe,
	useComponent,
	useWorkspace,
	createPortal,
} from "@earendil-works/pi-roam/v1/web";
import { SessionFrame } from "@earendil-works/pi-roam/v1/web/coding";
import { useRef, useEffect, useLayoutEffect, useState } from "react";
import { latestAnswer, proposals, routing } from "../core/answers.ts";
import type { Timer } from "../../contract.ts";
import { ThreadReceipts } from "./thread-receipt.tsx";
import type { Props } from "./board-types.ts";
const activity = ["activity"] as const;
const none = [] as const;
function useReadingPosition(
	session: SessionId,
	positions: Map<SessionId, number>,
) {
	const frame = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const node = frame.current;
		if (!node) return;
		const selector = "[data-transcript-scroller]";
		const saved = positions.get(session);
		let ready = saved === undefined;
		let timer = 0;
		const observer = new MutationObserver(restore);
		function cancel() {
			ready = true;
			observer.disconnect();
			window.clearTimeout(timer);
		}
		function restore() {
			if (!node || ready || saved === undefined) return;
			const list = node.querySelector<HTMLElement>(selector);
			if (
				!list ||
				!list.clientHeight ||
				list.scrollHeight - list.clientHeight < saved
			)
				return;
			window.clearTimeout(timer);
			timer = window.setTimeout(() => {
				if (!ready && list.isConnected) {
					list.scrollTop = saved;
					cancel();
				}
			}, 100);
		}
		function capture(event: Event) {
			const target = event.target;
			if (
				!ready ||
				!(target instanceof HTMLElement) ||
				!target.matches(selector) ||
				!target.clientHeight
			)
				return;
			if (target.scrollHeight - target.clientHeight - target.scrollTop < 4)
				positions.delete(session);
			else positions.set(session, target.scrollTop);
		}
		const timeout = window.setTimeout(cancel, 4500);
		if (!ready) {
			observer.observe(node, { childList: true, subtree: true });
			restore();
		}
		node.addEventListener("scroll", capture, true);
		node.addEventListener("wheel", cancel);
		node.addEventListener("touchstart", cancel);
		node.addEventListener("keydown", cancel);
		return () => {
			cancel();
			window.clearTimeout(timeout);
			node.removeEventListener("scroll", capture, true);
			node.removeEventListener("wheel", cancel);
			node.removeEventListener("touchstart", cancel);
			node.removeEventListener("keydown", cancel);
		};
	}, [session, positions]);
	return frame;
}
export function Conversation({
	board,
	visit,
	model,
	onInline,
	positions,
	session,
	onPlan,
	onRoute,
}: {
	board?: Props;
	visit?: (id: string, button: HTMLButtonElement) => void;
	model?: Timer["plan"]["model"];
	onInline?: (id: string) => void;
	session: SessionId;
	positions: Map<SessionId, number>;
	onPlan?: (text: string) => void;
	onRoute?: (title: string, message: string) => void;
}) {
	const frame = useReadingPosition(session, positions);
	const Frame = useComponent(SessionFrame);
	const hold = useWorkspace(session, activity);
	const summary =
		hold.kind === "ready"
			? (hold.held.data.activity.summary as SessionSummary | null)
			: null;
	const feed = useHeld(
		AgentConversation,
		{ session, conversation: summary?.main ?? ROOT_MAIN },
		none,
	);
	const held = feed.kind === "ready" ? feed.held : undefined;

	const [error, setError] = useState("");
	const [original, showOriginal] = useState(false);
	const [ideas, setIdeas] = useState<{
		raw: string;
		at: number;
		lines: string[];
		route?: ReturnType<typeof routing>;
	}>({
		raw: "",
		at: 0,
		lines: [],
	});
	const reader = useAction(held);
	const completed = summary?.answeredAt;
	const read = held?.can.read;
	useEffect(() => {
		if (!completed || !read || !board?.held.can.write) return;
		let live = true;
		void reader.overlap(async (ctx) => {
			const result = await read.entries(
				{ limit: 20, order: "descending" },
				ctx,
			);
			if (live) {
				const route = routing(result.items);
				setIdeas({
					raw: latestAnswer(result.items),
					at: completed,
					route,
					lines: route ? [] : proposals(result.items),
				});
			}
		});
		return () => {
			live = false;
		};
	}, [completed, read, board?.held.can.write, reader.overlap]);
	const write = board?.held.can.write;
	const me = useMe();
	const owner = me?.kind === "person" ? me.person : "";
	const ids =
		summary?.main === ROOT_MAIN
			? board?.held.data.controls
					.find((c) => c.owner === owner)
					?.batches.flatMap((b) =>
						b.receipt?.session === session ? [b.receipt.entry] : [],
					)
					.join(",")
			: "";
	const [entries, setEntries] = useState<readonly unknown[]>([]);
	const receipts = useAction(held);
	const cache = useRef(new Map<number, unknown>());
	useEffect(() => {
		cache.current.clear();
		setEntries([]);
	}, [session, owner, read]);
	useEffect(() => {
		if (!ids || !read) {
			cache.current.clear();
			return;
		}
		let live = true;
		void receipts.overlap(async (ctx) => {
			const next = new Map<number, unknown>();
			for (const raw of ids.split(",")) {
				if (!live) return;
				const id = Number(raw) as NonNullable<
					Parameters<typeof read.entries>[0]["minEntry"]
				>;
				if (cache.current.has(id)) {
					next.set(id, cache.current.get(id));
					continue;
				}
				const page = await read
					.entries({ minEntry: id, maxEntry: id, limit: 1 }, ctx)
					.catch(() => undefined);
				if (page?.items.length === 1) next.set(id, page.items[0]);
			}
			if (live) {
				cache.current = next;
				setEntries([...next.values()]);
			}
		});
		return () => {
			live = false;
		};
	}, [ids, read, receipts.overlap, session, owner]);

	const action = useAction(board?.held);
	const jobId =
		me?.kind === "person" && completed
			? `job-${completed}-${me.person.slice(-8)}`
			: "";
	const batch = board?.held.data.controls
		.find((c) => me?.kind === "person" && c.owner === me.person)
		?.batches.find((b) => b.id === jobId);
	const proposed = batch?.state === "Proposed" ? batch : undefined;
	const [dismissed, dismiss] = useState("");
	const [lastApproval, setLastApproval] = useState("");
	useEffect(() => {
		if (proposed) setLastApproval(proposed.id);
	}, [proposed]);

	const [answer, attach] = useState<Element | null>(null);
	const reviewable =
		ideas.at === completed &&
		dismissed !== jobId &&
		!!(ideas.route || ideas.lines.length || proposed);
	useEffect(() => {
		setError("");
		showOriginal(false);
		attach(null);
		const area = frame.current;
		if (!reviewable || !area) return;
		// The theme owns AnswerFoot. Attach to the matching finished response only.
		const locate = () => {
			const last = Array.from(
				area.querySelectorAll('[data-transcript-answer="final"]'),
			).at(-1);
			const marker = ideas.route
				? "ROUTE:"
				: ideas.lines.length
					? "TASK:"
					: proposed?.steps[0]?.title;

			attach(
				last?.querySelector("[data-transcript-answer-foot]") &&
					marker &&
					last.textContent?.includes(marker) &&
					(!proposed ||
						proposed.steps.every((step) =>
							last.textContent?.includes(step.title),
						))
					? last
					: null,
			);
		};
		const watch = new MutationObserver(locate);
		watch.observe(area, { subtree: true, childList: true });
		locate();
		return () => watch.disconnect();
	}, [completed, frame, reviewable, session, ideas, proposed]);
	const pending = ideas.lines.filter(
		(title) =>
			!board?.held.data.threads.some((t) => !t.archived && t.title === title),
	);
	const inline = answer && proposed && reviewable ? proposed.id : "";
	useEffect(() => {
		onInline?.(inline);
		return () => onInline?.("");
	}, [inline, onInline]);
	const destination = proposed?.steps.find(
		(step) => step.thread !== step.request,
	);
	const target =
		destination &&
		board?.held.data.threads.find((t) => t.id === destination.thread);
	const route = ideas.route;

	const raw = ideas.raw.trim();
	const tasks = ideas.lines.map((line) => `TASK: ${line}`).join("\n");
	const intro =
		!route && tasks && raw.endsWith(`\n${tasks}`)
			? raw.slice(0, -tasks.length).trim()
			: "";
	const exact =
		!!raw &&
		(route && route !== "ambiguous"
			? raw === `ROUTE: ${route.title} | ${route.message}`
			: !route &&
				(raw === tasks ||
					(!!intro && !intro.includes("\n") && !intro.includes("TASK:"))));
	const normalized = (s: string) =>
		s
			.replace(/\s+/g, " ")
			.replace(/ ?TASK: /g, "TASK: ")
			.trim();
	const markdown = answer?.querySelectorAll("[data-transcript-markdown]");
	const formatted =
		exact &&
		markdown?.length === 1 &&
		normalized(markdown[0]?.textContent ?? "") === normalized(raw);

	return (
		<div className="qp-chat">
			<div className="qp-frame" ref={frame}>
				{Frame ? (
					<Frame session={session} />
				) : (
					<p>Enable Coding to view this session.</p>
				)}
			</div>
			{board && visit && ids && (
				<ThreadReceipts
					frame={frame}
					data={board.held.data}
					owner={owner}
					session={session}
					items={entries}
					visit={visit}
				/>
			)}
			{answer &&
				reviewable &&
				write &&
				onPlan &&
				(proposed ||
					(!batch &&
						lastApproval !== jobId &&
						(route || pending.length > 0))) &&
				createPortal(
					<div
						className="qp-review-answer"
						data-formatted={!!formatted && !original}
					>
						{formatted && !original && (
							<div className="qp-suggestion">
								{intro && <p>{intro}</p>}
								{route && route !== "ambiguous" ? (
									<>
										{!target && <strong>{route.title}</strong>}
										<p>{route.message}</p>
									</>
								) : (
									<ul>
										{ideas.lines.map((line) => (
											<li key={line}>{line}</li>
										))}
									</ul>
								)}
							</div>
						)}
						{proposed ? (
							<>
								{target && (
									<strong className="qp-destination">
										Reply to {target.title}
									</strong>
								)}
								<Button
									hierarchy="primary"
									density="compact"
									type="button"
									disabled={
										action.pending ||
										!model ||
										!!summary?.busy ||
										(!!destination && !target)
									}
									onClick={() =>
										action.run((ctx) =>
											write.coordinate(
												{ op: "Approve", id: proposed.id, model },
												ctx,
											),
										)
									}
								>
									{target ? "Send follow-up" : "Approve and start"}
								</Button>
								<Button
									hierarchy="tertiary"
									density="compact"
									type="button"
									disabled={action.pending}
									onClick={() =>
										action.run(async (ctx) => {
											await write.coordinate(
												{ op: "Dismiss", id: proposed.id },
												ctx,
											);
											dismiss(proposed.id);
										})
									}
								>
									Dismiss
								</Button>
								{action.error && <output>{action.error}</output>}
							</>
						) : (
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								onClick={() => {
									if (route === "ambiguous")
										setError(
											"Ask the coordinator to name one thread or propose only new work.",
										);
									else if (route) onRoute?.(route.title, route.message);
									else onPlan(pending.join("\n"));
								}}
							>
								Review proposals
							</Button>
						)}
						{formatted && (
							<Button
								hierarchy="tertiary"
								density="compact"
								type="button"
								onClick={() => showOriginal(!original)}
							>
								{original ? "Show summary" : "Show original"}
							</Button>
						)}
						{error && <output>{error}</output>}
					</div>,
					answer,
				)}
		</div>
	);
}
