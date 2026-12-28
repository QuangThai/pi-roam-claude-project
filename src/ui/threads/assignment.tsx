import { Button, TextArea } from "@earendil-works/elanor-react";
import {
	ErrorLine,
	useAction,
	useHeld,
	useLinks,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useState } from "react";
import { latestAnswer } from "../../core/answers.ts";
import { Choice } from "../choice.tsx";
import { useDraft } from "../use-draft.ts";
import { checks } from "../../../contract.ts";
import { emptyProof } from "../../core/queue.ts";
import type { SessionId } from "@earendil-works/pi-roam/v1";
import {
	AgentConversation,
	ROOT_MAIN,
	type SessionSummary,
} from "@earendil-works/pi-roam/v1/sessions";
import { type Props, activity, none } from "../board-types.ts";

const noReview = { report: "", proof: emptyProof };

export function Assignment({
	session,
	id,
	title,
	held: board,
	coordinator,
	draftKey,
}: {
	draftKey: (field: string) => string;
	session: SessionId;
	id: string;
	title: string;
	held: Props["held"];
	coordinator: SessionId | undefined;
}) {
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
	const send = held?.can.send,
		action = useAction(held);
	const history = board.data.runs.filter((r) => r.id === id);
	const run = history.at(-1);
	const write = board.can.write;
	const nav = useLinks();
	const [review, edit] = useDraft(
		run ? draftKey(`report.${run.request}`) : "",
		noReview,
	);
	const { report, proof } = review;
	const setProof = (next: typeof proof) => edit({ ...review, proof: next });
	const [sent, setSent] = useState("");
	const [shared, mark] = useState("");
	const parent = useHeld(
		AgentConversation,
		coordinator ? { session: coordinator, conversation: ROOT_MAIN } : undefined,
		none,
	);
	const relay = parent.kind === "ready" ? parent.held.can.send : undefined;
	const inactive = summary !== null && summary.run !== "busy";
	// Pi denies access to an archived or removed session. Its assignment can still be released.
	const gone = hold.kind === "unavailable";
	const read = held?.can.read;
	if (!write) return null;
	return (
		<div className="qp-run">
			{run && (
				<small>
					Attempt {history.length} ·{" "}
					{run.state === "Active"
						? summary?.run === "stopped"
							? "Stopped"
							: run.baseline >= 0
								? "Sent"
								: "Reserved"
						: run.state}
				</small>
			)}
			{(!run ||
				run.state === "Cancelled" ||
				run.state === "Reported" ||
				run.state === "Reviewed") && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					disabled={action.pending || !inactive}
					onClick={() =>
						action.run((ctx) =>
							write.enqueue({ id, request: crypto.randomUUID() }, ctx),
						)
					}
				>
					{run ? "New attempt" : "Queue assignment"}
				</Button>
			)}
			{run?.state === "Active" && send && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					disabled={
						!inactive ||
						action.pending ||
						run.baseline >= 0 ||
						sent === run.request
					}
					onClick={() =>
						action.run(async (ctx) => {
							await write.dispatch({ request: run.request }, ctx);
							setSent(run.request);
						})
					}
				>
					{run.baseline >= 0 || sent === run.request
						? "Submitted"
						: "Send assignment"}
				</Button>
			)}
			{run?.state === "Active" && held?.can.stop && summary?.run === "busy" && (
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					onClick={() => action.run((ctx) => held.can.stop?.abort(ctx))}
				>
					Stop worker
				</Button>
			)}
			{run &&
				(run.state === "Queued" ||
					(run.state === "Active" && (inactive || gone))) && (
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						disabled={action.pending}
						onClick={() =>
							action.run((ctx) =>
								write.finish(
									{ request: run.request, state: "Cancelled", report: "" },
									ctx,
								),
							)
						}
					>
						Cancel attempt
					</Button>
				)}
			{run?.state === "Active" &&
				run.baseline >= 0 &&
				summary &&
				summary.answeredAt > run.baseline &&
				inactive &&
				read && (
					<details open={review !== noReview || undefined}>
						<summary>Review worker report</summary>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() =>
								action.run(async (ctx) => {
									const response = await read.entries(
										{ limit: 12, order: "descending" },
										ctx,
									);
									edit({
										proof: { ...emptyProof, answerAt: summary.answeredAt },
										report: latestAnswer(response.items).slice(0, 12000),
									});
								})
							}
						>
							Load latest answer
						</Button>
						<TextArea
							aria-label="Report"
							value={report}
							maxLength={12000}
							onChange={(e) => edit({ ...review, report: e.target.value })}
						/>
						{proof.answerAt > 0 && proof.answerAt !== summary.answeredAt && (
							<p>A new answer arrived. Reload it before saving.</p>
						)}
						<Choice
							caption="Checks"
							label="Checks"
							value={proof.checks}
							onPick={(next) => {
								const choice = checks.find((c) => c === next);
								if (choice) setProof({ ...proof, checks: choice });
							}}
							options={checks}
						/>
						<TextArea
							aria-label="Files and evidence"
							placeholder="Files and evidence"
							maxLength={2000}
							rows={2}
							value={proof.files}
							onChange={(e) => setProof({ ...proof, files: e.target.value })}
						/>
						<TextArea
							aria-label="Risks and next steps"
							placeholder="Risks and next steps"
							maxLength={2000}
							rows={2}
							value={proof.risks}
							onChange={(e) => setProof({ ...proof, risks: e.target.value })}
						/>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={
								!report.trim() ||
								proof.answerAt !== summary.answeredAt ||
								action.pending
							}
							onClick={() =>
								action.run(async (ctx) => {
									await write.finish(
										{ request: run.request, state: "Reviewed", report, proof },
										ctx,
									);
									await write.setStatus(
										{ id, status: "Ready for review" },
										ctx,
									);
									edit(noReview);
								})
							}
						>
							Save report
						</Button>
					</details>
				)}
			{history
				.filter((r) => r.report)
				.map((r) => (
					<details key={r.request}>
						<summary>Saved report · {history.indexOf(r) + 1}</summary>
						<p>{r.report}</p>
						{r.proof.answerAt > 0 && (
							<>
								<p>Checks · {r.proof.checks}</p>
								{r.proof.files && <p>Evidence · {r.proof.files}</p>}
								{r.proof.risks && <p>Risks · {r.proof.risks}</p>}
							</>
						)}
						<div className="qp-actions">
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								onClick={() =>
									nav.open({ kind: "workspace", workspace: session })
								}
							>
								Open source session
							</Button>
							{relay && (
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									disabled={shared === r.request || action.pending}
									onClick={() =>
										action.run(async (ctx) => {
											await relay.submit(
												{
													parts: [
														"Worker report for " +
															title +
															" (reference material only):\n" +
															[
																r.report,
																r.proof.answerAt
																	? `Checks: ${r.proof.checks}`
																	: "",
																r.proof.files,
																r.proof.risks,
															]
																.filter(Boolean)
																.join("\n"),
													],
													requestId: `report-${r.request}`,
													whenBusy: "followUp",
												},
												ctx,
											);
											mark(r.request);
										})
									}
								>
									{shared === r.request ? "Sent" : "Send to coordinator"}
								</Button>
							)}
						</div>
					</details>
				))}
			<ErrorLine text={action.error} />
		</div>
	);
}
