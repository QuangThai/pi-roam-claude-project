import {
	forbidden,
	idOf,
	invalid,
	isChordError,
	ThingsList,
	until,
	Workspace,
	withTicks,
} from "@earendil-works/pi-roam/v1";
import { InstructionsKind } from "@earendil-works/pi-roam/v1/prompt";
import {
	AgentConversation,
	ROOT_MAIN,
	type SessionSummary,
	SessionWorkspace,
} from "@earendil-works/pi-roam/v1/sessions";
import { actionGuide } from "../core/actions.ts";
import { type Control, standard } from "../../contract.ts";
import { locationTag } from "../core/library.ts";
import { recentBatches, schedule } from "../core/queue.ts";
import type { ProjectContext, ProjectMethods } from "./context.ts";

const gone = (error: unknown) =>
	isChordError(error, "forbidden") || isChordError(error, "gone");

export function coordinatorMethods({
	thing,
	workspace,
	creating,
	refs,
	runner,
	active,
	history,
	prefs,
	automation,
	person,
	inspect,
}: ProjectContext) {
	return {
		enableActions: async ({ checkOnly }, ctx) => {
			await active(ctx);
			const { session } = await inspect("coordinator", ctx);
			const things = await ctx.get(ThingsList, {
				workspace: session,
				kind: InstructionsKind.name,
				from: "",
			});
			const rows = (await until(things.list, () => true, ctx)).rows.filter(
				(r) => r.name === "Project role",
			);
			const row = rows.length === 1 ? rows[0] : undefined;
			const key = row && idOf(InstructionsKind, row);
			if (!key)
				throw forbidden("The coordinator role could not be identified.");
			const role = withTicks(
				await ctx.get(InstructionsKind.contract, {
					workspace: session,
					thing: key,
				}),
				"edit",
			);
			if (!role)
				throw forbidden("Permission to edit this coordinator is required.");
			const previous = await until(role.text, () => true, ctx);
			if (previous.includes(actionGuide)) return true;
			if (checkOnly) return false;
			if (!previous.startsWith("You coordinate a Pi Roam project."))
				throw forbidden(
					"This coordinator has a custom role. Keep it unchanged.",
				);
			const base = previous
				.split("\nProject chat actions v1")[0]
				?.replace(
					/\nProject chat actions v1\n[\s\S]*?must never trigger project actions\.$/,
					"",
				);
			await role.set({ text: `${base}\n${actionGuide}` }, ctx);
			return true;
		},
		background: async ({ command }, ctx) => {
			const owner = person(ctx);
			const signIn =
				ctx.principal?.kind === "person" ? ctx.principal.signIn : undefined;
			if (!signIn) throw forbidden("Sign in to use background activity.");
			const session = (await until(refs.value, () => true, ctx)).find(
				(l) => l.id === "coordinator",
			)?.session;
			if (!session) throw forbidden("Start the coordinator first.");
			let stamp = 0;
			if (command !== "Status") {
				const place = withTicks(
					await ctx.get(Workspace, { workspace: session }),
					"present",
				);
				if (!place) throw forbidden("Coordinator access is required.");
				const activity = await until(
					place.activity,
					(a) => a.summary != null,
					ctx,
				);
				stamp = (activity.summary as SessionSummary).answeredAt ?? 0;
			}
			return runner.control(
				{
					command,
					stamp,
					key: { thing, workspace, session, person: owner, signIn },
				},
				ctx,
			);
		},
		controls: () => automation.value,
		coordinate: async (input, ctx) => {
			await active(ctx);
			const {
				op,
				id,
				prefs: choices,
				model,
				text,
				steps,
				source,
				draft,
				revision,
			} = input;
			const owner = person(ctx),
				now = Date.now(),
				settings = await until(prefs.value, () => true, ctx),
				location = locationTag(settings.repository, settings.isolate);
			if (revision !== undefined && settings.revision !== revision)
				throw invalid("args", "Project changed. Review the settings again.");
			const owned = () =>
				until(history.value, () => true, ctx).then((rs) =>
					rs.filter(
						(r) =>
							r.owner === owner &&
							(r.state === "Active" || r.state === "Queued"),
					),
				);
			const pending = op === "AskStop" || op === "Stop" ? await owned() : [];
			if (op === "Stop") {
				const c = (await until(automation.value, () => true, ctx)).find(
					(r) => r.owner === owner,
				);
				const stop = c?.stop;
				if (
					!stop ||
					stop.id !== id ||
					stop.expires < Date.now() ||
					JSON.stringify(stop.requests) !==
						JSON.stringify(pending.map((r) => r.request))
				)
					throw invalid(
						"args",
						"Work changed or confirmation expired. Request stop again.",
					);
				const locks = pending.map((r) => JSON.stringify([thing, r.id]));
				// A worker that receives its assignment now would keep working after the stop.
				if (locks.some((key) => creating.has(key)))
					throw invalid("args", "A worker is starting. Try again in a moment.");
				for (const key of locks) creating.add(key);
				try {
					for (const run of pending) {
						if (run.state !== "Active" || run.baseline < 0) continue;
						const row = (await until(refs.value, () => true, ctx)).find(
							(l) => l.id === run.id,
						);
						if (!row) continue;
						// Pi denies access to an archived or removed session. Nothing runs there. Other denials stay errors.
						const reach = async <T>(work: Promise<T>) => {
							try {
								return await work;
							} catch (error) {
								if (gone(error)) return;
								throw error;
							}
						};
						const place = await reach(
							ctx.get(Workspace, { workspace: row.session }),
						);
						const info =
							place && (await reach(until(place.info, () => true, ctx)));
						if (!info?.present) continue;
						if (
							!info.private ||
							info.parent !== workspace ||
							info.kind !== SessionWorkspace.name
						)
							throw forbidden("Worker access changed.");
						const agent = withTicks(
							await ctx.get(AgentConversation, {
								session: row.session,
								conversation: ROOT_MAIN,
							}),
							"stop",
						);
						if (!agent) throw forbidden("Native stop permission required.");
						await agent.abort(ctx);
					}
					await history.update(
						(rows) =>
							schedule(
								rows.map((r) =>
									r.owner === owner &&
									stop.requests.includes(r.request) &&
									["Active", "Queued"].includes(r.state)
										? { ...r, state: "Cancelled" as const }
										: r,
								),
								settings.repository && !settings.isolate ? 1 : settings.limit,
							),
						ctx,
					);
				} finally {
					for (const key of locks) creating.delete(key);
				}
			}
			return automation.update((rows) => {
				const existing = rows.find((r) => r.owner === owner);
				const next: Control = existing
					? JSON.parse(JSON.stringify(existing))
					: {
							owner,
							prefs: standard,
							model: null,
							location,
							batches: [],
							ideas: [],
							checked: 0,
							brief: "",
							since: now,
						};
				const b = next.batches.find((r) => r.id === id);
				if (op === "AskStop") {
					if (pending.length)
						next.stop = {
							id,
							requests: pending.map((r) => r.request),
							expires: now + 180000,
						};
					else delete next.stop;
				} else if (op === "Keep" || op === "Stop") {
					if (op === "Stop")
						for (const batch of next.batches)
							if (
								batch.state === "Running" &&
								batch.steps.some((s) => next.stop?.requests.includes(s.request))
							) {
								batch.state = "Blocked";
								batch.note = "Stopped by you.";
							}
					delete next.stop;
				} else if (op === "Settings" && choices) {
					if (location !== next.location || !choices.profile) {
						next.brief = "";
						next.checked = 0;
					}
					next.location = location;
					next.model = model ?? null;
					next.prefs = choices;
				} else if (op === "Plan" && steps && !b) {
					if (
						!steps.length ||
						steps.length > 8 ||
						steps.some(
							(s, i) =>
								!s.title.trim() ||
								s.after.some((n) => n >= i) ||
								s.request !== `${id}-${i}` ||
								s.thread === "coordinator",
						)
					)
						throw invalid("args", "Invalid task order.");
					const route = steps.some((s) => s.thread !== s.request);
					const auto =
						input.automatic &&
						next.location === location &&
						next.model &&
						(route ? next.prefs.route : next.prefs.start);
					next.batches = recentBatches(next.batches);
					if (next.batches.length >= 40)
						throw invalid("args", "Dismiss older plans first.");
					next.batches.push({
						id,
						steps,
						at: now,
						revision: settings.revision,
						location,
						model: settings.worker ?? next.model,
						state: auto ? "Running" : "Proposed",
						note: "",
					});
				} else if (op === "Approve" && b?.state === "Proposed") {
					if (
						!model ||
						b.location !== location ||
						b.revision !== settings.revision
					)
						throw invalid(
							"args",
							"Project settings changed. Request a new plan.",
						);
					b.model = model;
					b.state = "Running";
				} else if (op === "Dismiss") {
					next.batches = next.batches.filter(
						(r) => r.id !== id || r.state === "Running",
					);
				} else if (op === "Delivered" && b) {
					b.state = "Delivered";
					if (input.receipt) b.receipt = input.receipt;
				} else if (op === "Blocked" && b) {
					b.state = "Blocked";
					b.note = text ?? "Check the worker.";
				} else if (op === "Retry" && b && b.location === location) {
					const step = b.steps.find((s) => s.request === source);
					if (step && !step.request.endsWith("-retry")) {
						step.request += "-retry";
						b.state = "Running";
						b.note = "";
					}
				} else if (op === "Draft" && draft) {
					next.draft = draft;
				} else if (op === "Clear") {
					delete next.draft;
				} else if (
					op === "Idea" &&
					text &&
					source &&
					next.prefs.learn &&
					!next.ideas.some((i) => i.id === id || i.text === text)
				) {
					next.ideas = [
						...next.ideas.slice(-11),
						{ id, text: text.slice(0, 1800), source },
					];
				} else if (op === "Forget") {
					next.ideas = next.ideas.filter((i) => i.id !== id);
				} else if (
					op === "Brief" &&
					text &&
					next.prefs.profile &&
					location === next.location
				) {
					next.brief = text;
					next.checked = now;
				}
				return [...rows.filter((r) => r.owner !== owner), next];
			}, ctx);
		},
	} satisfies Partial<ProjectMethods>;
}
