import { poll } from "../poll.ts";
import { Button } from "@earendil-works/elanor-react";
import { ErrorLine, useAction } from "@earendil-works/pi-roam/v1/web";
import { useCallback, useEffect, useState } from "react";
import type { BackgroundStatus } from "../../../contract.ts";
import type { Props } from "../board-types.ts";

export function BackgroundSettings({ held }: { held: Props["held"] }) {
	const write = held.can.write,
		action = useAction(held);
	const [state, set] = useState<BackgroundStatus>(),
		[asking, ask] = useState(false);
	const run = useCallback(
		(command: "Status" | "Pause" | "Resume") => {
			if (write)
				action.run(async (ctx) => {
					set(await write.background({ command }, ctx));
					ask(false);
				});
		},
		[write, action.run],
	);
	useEffect(() => {
		run("Status");
	}, [run]);
	return (
		<section className="qp-background">
			<h3>Background actions</h3>
			<small>
				Pausing stops your background actions on this Pi. Existing conversations
				and running workers stay active.
			</small>
			{state &&
				(asking ? (
					<div>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							disabled={action.pending}
							onClick={() => run("Pause")}
						>
							Confirm pause
						</Button>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() => ask(false)}
						>
							Cancel
						</Button>
					</div>
				) : (
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						disabled={action.pending}
						onClick={() => (state.enabled ? ask(true) : run("Resume"))}
					>
						{state.enabled
							? "Pause background actions"
							: "Resume background actions"}
					</Button>
				))}
			<ErrorLine text={action.error} />
		</section>
	);
}
// Keep SDK pending-state renders out of the mail panel.
function BackgroundMonitor({
	held,
	receive,
}: {
	held: Props["held"];
	receive: (state: BackgroundStatus) => void;
}) {
	const { run, error } = useAction(held);
	const write = held.can.write;
	useEffect(() => {
		if (!write) return;
		let command: "Attach" | "Status" = "Attach";
		return poll(
			() => run((ctx) => write.background({ command }, ctx)),
			(state) => {
				command = "Status";
				receive(state);
				return 1500;
			},
		);
	}, [write, run, receive]);
	return <ErrorLine text={error} />;
}

export function useChatActions({
	held,
	open,
}: {
	held: Props["held"];
	open: boolean;
}) {
	const write = held.can.write;
	const action = useAction(held),
		status = useAction(held);
	const [state, set] = useState<BackgroundStatus>();
	const [installed, mark] = useState(false);
	useEffect(() => {
		if (!open || !write || installed) return;
		void status.run(async (ctx) =>
			mark(await write.enableActions({ checkOnly: true }, ctx)),
		);
	}, [open, write, status.run, installed]);
	const receive = useCallback((next: BackgroundStatus) => {
		set((previous) =>
			previous &&
			previous.enabled === next.enabled &&
			previous.working === next.working &&
			previous.completed === next.completed &&
			previous.notice === next.notice &&
			JSON.stringify(previous.pending) === JSON.stringify(next.pending)
				? previous
				: next,
		);
	}, []);
	const control = (command: "Pause" | "Resume" | "Cancel") =>
		write &&
		action.run(async (ctx) => set(await write.background({ command }, ctx)));
	const pending = state?.pending;
	return {
		install: () =>
			write &&
			action.run(async (ctx) => {
				await write.enableActions({ checkOnly: false }, ctx);
				mark(true);
			}),
		installed,
		settings: state && (
			<div className="qp-mail-status">
				<small>
					{state.enabled
						? "Background actions stay on when you close this tab."
						: "Background actions paused. Sessions may still run."}
				</small>
				{state.completed > 0 && (
					<small>
						Last delivery{" "}
						<time dateTime={new Date(state.completed).toISOString()}>
							{new Date(state.completed).toLocaleTimeString("en-GB")}
						</time>
					</small>
				)}
				<Button
					hierarchy="secondary"
					density="compact"
					type="button"
					aria-label={
						state.enabled
							? "Pause background actions"
							: "Resume background actions"
					}
					disabled={action.pending}
					onClick={() => control(state.enabled ? "Pause" : "Resume")}
				>
					{state.enabled ? "Pause" : "Resume"}
				</Button>
			</div>
		),
		feedback: (
			<>
				{pending && (
					<div className="qp-confirm">
						<strong>
							{pending.action} · {pending.name} · {pending.expected}
							{pending.action === "Rename" ? ` → ${pending.title}` : ""}
						</strong>
						<div>
							Reply <code>{pending.token}</code> within 3 minutes. Any other
							message cancels.
						</div>
						<Button
							hierarchy="secondary"
							density="compact"
							type="button"
							onClick={() => control("Cancel")}
						>
							Cancel request
						</Button>
					</div>
				)}
				{(state?.working || state?.notice) && (
					<output className="qp-action-note">
						{state.working || state.notice}
						{state.working.startsWith("Searching") && (
							<Button
								hierarchy="secondary"
								density="compact"
								type="button"
								onClick={() => control("Cancel")}
							>
								Stop search
							</Button>
						)}
					</output>
				)}
				<BackgroundMonitor held={held} receive={receive} />
				<ErrorLine text={action.error} />
			</>
		),
	};
}
