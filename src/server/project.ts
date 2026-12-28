import {
	forbidden,
	idOf,
	invalid,
	ThingsList,
	until,
	Workspace,
	withTicks,
} from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { InstructionsKind } from "@earendil-works/pi-roam/v1/prompt";
import {
	AgentConversation,
	ROOT_MAIN,
} from "@earendil-works/pi-roam/v1/sessions";
import type { UsageRow } from "../../contract.ts";
import { schedule } from "../core/queue.ts";
import { sameFolder, checkedUrl } from "./validation.ts";
import type { ProjectContext, ProjectMethods } from "./context.ts";

export function projectMethods({
	workspace,
	refs,
	archived,
	active,
	inspect,
	linkedProjects,
	docs,
	external,
	history,
	prefs,
	list,
	tasks,
	person,
	gitFor,
	pump,
}: ProjectContext) {
	return {
		usage: async (_, ctx) => {
			person(ctx);
			const totals: UsageRow[] = [];
			const seen = new Set<string>();
			for (const { id, session } of await until(refs.value, () => true, ctx)) {
				if (seen.has(session)) continue;
				seen.add(session);
				const row: UsageRow = {
					id,
					model: "",
					available: false,
					input: 0,
					output: 0,
					cacheRead: 0,
					cacheWrite: 0,
				};
				totals.push(row);
				try {
					const conversation = await ctx.get(AgentConversation, {
						session,
						conversation: ROOT_MAIN,
					});
					try {
						const read = withTicks(conversation, "read");
						if (!read) continue;
						const view = (await until(read.view, () => true, ctx)) as {
							docs?: Record<string, unknown>;
						} | null;
						const ledger = view?.docs?.["pi.usage"] as
							| {
									models?: Record<string, Record<string, number>>;
									tools?: Record<string, Record<string, number>>;
							  }
							| undefined;
						if (!ledger) continue;
						row.model = Object.keys(ledger.models ?? {}).join(", ");
						for (const bucket of [ledger.models, ledger.tools]) {
							for (const values of Object.values(bucket ?? {})) {
								for (const key of [
									"input",
									"output",
									"cacheRead",
									"cacheWrite",
								] as const) {
									const count = values[key];
									if (
										typeof count === "number" &&
										Number.isSafeInteger(count) &&
										count >= 0
									) {
										row[key] += count;
										row.available = true;
									}
								}
							}
						}
					} finally {
						conversation.release();
					}
				} catch (error) {
					if (ctx.abortSignal?.aborted) throw error;
				}
			}
			return totals;
		},
		resources: () => external.value,
		resource: async ({ change, id, title, url, type }, ctx) => {
			await active(ctx);
			return external.update((rows) => {
				if (change === "Remove") return rows.filter((r) => r.id !== id);
				if (change !== "Add")
					return rows.map((r) =>
						r.id === id ? { ...r, pinned: change === "Pin" } : r,
					);
				if (!title?.trim() || !type || !url)
					throw invalid("args", "Enter a name and URL.");
				const href = checkedUrl(url, type);
				if (rows.some((r) => r.id === id || r.url === href)) return rows;
				if (rows.length >= 150)
					throw invalid("args", "Too many links or URL too long.");
				return [
					...rows,
					{
						id,
						title: title.trim(),
						type,
						url: href,
						created: Date.now(),
						pinned: false,
					},
				];
			}, ctx);
		},
		todos: () => tasks.value,
		changeTodo: async ({ id, thread, title, state, action }, ctx) => {
			await active(ctx);
			if (
				thread !== undefined &&
				!(await until(list.value, () => true, ctx)).some(
					(t) => t.id === thread && !t.archived,
				)
			)
				throw forbidden("Thread unavailable.");
			const name = title?.trim();
			return tasks.update((rows) => {
				if (action === "Add") {
					if (!name) throw forbidden("Enter a task title.");
					if (rows.some((t) => t.id === id)) return rows;
					if (rows.filter((t) => t.thread === thread).length >= 100)
						throw forbidden("This list already has 100 tasks.");
					return [
						...rows,
						{
							id,
							...(thread ? { thread } : {}),
							title: name,
							state: "Pending",
						},
					];
				}
				const match = rows.find((t) => t.id === id && t.thread === thread);
				if (!match) throw forbidden("Task no longer available.");
				if (action === "Remove") return rows.filter((t) => t.id !== id);
				if (action === "Rename" && name)
					return rows.map((t) => (t.id === id ? { ...t, title: name } : t));
				if (action === "Set" && state)
					return rows.map((t) => (t.id === id ? { ...t, state } : t));
				throw forbidden("Invalid task change.");
			}, ctx);
		},
		threads: () => list.value,
		archived: () => archived.value,
		setArchived: async ({ archived: target }, ctx) => {
			person(ctx);
			if (
				target &&
				(await until(history.value, () => true, ctx)).some(
					(r) => r.state === "Active" || r.state === "Queued",
				)
			)
				throw invalid(
					"args",
					"Review or cancel pending assignments before archiving.",
				);
			return archived.update(() => target, ctx);
		},
		config: () => prefs.value,
		links: () => refs.value,
		references: () => docs.value,
		folders: () => linkedProjects.value,
		folder: async ({ workspace: target, linked }, ctx) => {
			await active(ctx);
			if (linked) {
				const place = await ctx.get(Workspace, { workspace: target });
				const info = await until(place.info, () => true, ctx);
				if (
					!info.present ||
					info.parent !== workspace ||
					info.kind !== Project.name
				)
					throw forbidden(
						"Select an accessible Coding project in this workspace.",
					);
			}
			return linkedProjects.update(
				(rows) =>
					linked
						? [...new Set([...rows, target])]
						: rows.filter((id) => id !== target),
				ctx,
			);
		},
		reference: async ({ thing, state }, ctx) => {
			await active(ctx);
			return docs.update((rows) => {
				const rest = rows.filter((row) => row.thing !== thing);
				return state === "Removed" ? rest : [...rest, { thing, state }];
			}, ctx);
		},
		configure: async (value, ctx) => {
			await active(ctx);
			const prior = await until(prefs.value, () => true, ctx);
			if (
				(!sameFolder(prior.repository, value.repository) ||
					!!prior.isolate !== !!value.isolate) &&
				(await until(history.value, () => true, ctx)).some(
					(r) => r.state === "Active" || r.state === "Queued",
				)
			)
				throw invalid(
					"args",
					"Review or cancel pending work before changing folders.",
				);
			if (value.isolate && value.repository)
				await (await gitFor(value.repository, ctx)).root(
					value.repository.folder,
				);
			// Keep project guidance separate from the coordinator role and memory.
			// Check access and ownership before changing either copy.
			const prepareGuide = async () => {
				if (prior.guide === value.guide || prior.revision !== value.revision)
					return;
				const bindings = await until(refs.value, () => true, ctx);
				if (!bindings.some((r) => r.id === "coordinator")) return;
				const { session } = await inspect("coordinator", ctx);
				const things = await ctx.get(ThingsList, {
					workspace: session,
					kind: InstructionsKind.name,
					from: "",
				});
				const rows = (await until(things.list, () => true, ctx)).rows.filter(
					(r) => r.name === "Project instructions",
				);
				const row = rows[0];
				const text = value.guide;
				if (!row) {
					if (!text.trim()) return;
					const make = withTicks(
						await ctx.get(Workspace, { workspace: session }),
						"make",
					);
					if (!make)
						throw forbidden(
							"Coordinator access is required to set project instructions.",
						);
					return () =>
						make.makeThing(
							{
								kind: InstructionsKind.name,
								name: "Project instructions",
								input: { text },
							},
							ctx,
						);
				}
				const key = idOf(InstructionsKind, row);
				if (!key || rows.length !== 1)
					throw forbidden(
						"Cannot identify the coordinator's project instructions.",
					);
				const edit = withTicks(
					await ctx.get(InstructionsKind.contract, {
						workspace: session,
						thing: key,
					}),
					"edit",
				);
				if (!edit)
					throw forbidden(
						"Coordinator access is required to edit project instructions.",
					);
				const current = await until(edit.text, () => true, ctx);
				if (current === text) return;
				if (current !== prior.guide)
					throw forbidden(
						"Coordinator instructions were edited separately. Review them before saving.",
					);
				return () => edit.set({ text }, ctx);
			};
			const syncGuide = await prepareGuide();
			await prefs.update((current) => {
				if (current.revision !== value.revision)
					throw invalid(
						"args",
						"Settings changed elsewhere. Reopen settings to load the latest version.",
					);
				return {
					...value,
					isolate: !!value.repository && !!value.isolate,
					repoAccess:
						!!value.repoAccess &&
						!!value.repository &&
						sameFolder(current.repository, value.repository),
					epoch:
						(current.epoch ?? 0) +
						(value.messaging === false && current.messaging !== false ? 1 : 0),
					revision: current.revision + 1,
				};
			}, ctx);
			await syncGuide?.();
			await history.update(
				(rows) =>
					schedule(rows, value.repository && !value.isolate ? 1 : value.limit),
				ctx,
			);
			return pump(ctx);
		},
	} satisfies Partial<ProjectMethods>;
}
