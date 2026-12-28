import {
	type Ctx,
	callerKeyOf,
	forbidden,
	idOf,
	invalid,
	type PiRoamPrincipal,
	type SessionId as SessionKey,
	type ThingId,
	ThingsList,
	until,
	Workspace,
	withTicks,
} from "@earendil-works/pi-roam/v1";
import type { Location } from "@earendil-works/pi-roam/v1/harness";
import {
	Gives,
	Things,
	type ThingImplementation,
} from "@earendil-works/pi-roam/v1/server";
import {
	MachineConnections,
	reachMachine,
} from "@earendil-works/pi-roam/v1/server/environments";
import { placeReachNow } from "@earendil-works/pi-roam/v1/server/files";
import {
	AgentConversation,
	ROOT_MAIN,
	type SessionSummary,
	SessionWorkspace,
} from "@earendil-works/pi-roam/v1/sessions";
import { Runner } from "./background.ts";
import { Board, type Mail, type Pull } from "../../contract.ts";
import { github } from "./github.ts";
import { catalogOf, locationTag } from "../core/library.ts";
import { originRepo } from "../core/pulls.ts";
import { finish, sendReady } from "../core/queue.ts";
import { repositoryGit } from "./worktrees.ts";
import {
	letters,
	trust,
	prLinks,
	checkouts,
	origins,
	projects,
	archive,
	checklist,
	items,
	preferences,
	sessions,
	storage,
	workPlans,
	flows,
	clocks,
	attempts,
	sources,
	materials,
	type Grant,
} from "./storage.ts";
import { sameFolder, locationOf } from "./validation.ts";

type Implementation = ThingImplementation<
	typeof Board.contract,
	unknown
>["implement"];
export type ProjectMethods = ReturnType<Implementation>;
export type ProjectContext = ReturnType<typeof projectContext>;

// Each caller gets its own handles and permission checks. Locks belong to the facet.
export function projectContext(
	{ thing, self, caller, workspace }: Parameters<Implementation>[0],
	creating: Set<string>,
	sending: Map<string, string>,
) {
	const runner = self.get(Runner, {});
	const given = self.get(Gives, {
		workspace,
		callerKey: callerKeyOf(caller),
	}).answers;
	const archived = archive.at(self, thing);
	const active = async (ctx: Ctx<PiRoamPrincipal>) => {
		person(ctx);
		if (await until(archived.value, () => true, ctx))
			throw forbidden("Restore this project before editing it.");
	};
	const folders = origins.at(self, thing);
	const linkedProjects = projects.at(self, thing);
	const docs = materials.at(self, thing);
	const external = sources.at(self, thing);
	const history = attempts.at(self, thing);
	const prefs = preferences.at(self, thing),
		refs = sessions.at(self, thing);
	const list = items.at(self, thing);
	const routes = workPlans.at(self, thing);
	const automation = flows.at(self, thing);
	const vault = storage.at(self, thing);
	const catalog = self.derive([vault.value], ([stored]) => catalogOf(stored));
	const calendar = clocks.at(self, thing);
	const tasks = checklist.at(self, thing);
	const person = (ctx: Ctx<PiRoamPrincipal>) => {
		const principal = ctx.principal;
		if (
			!principal ||
			principal.kind !== "person" ||
			caller.kind !== "person" ||
			principal.person !== caller.person
		)
			throw forbidden("Only the signed-in project editor may dispatch work.");
		return principal.person;
	};
	const inspect = async (id: string, ctx: Ctx<PiRoamPrincipal>) => {
		const grant = await until(given, () => true, ctx);
		if (!Object.hasOwn(grant, thing) || grant[thing]?.depth !== 0)
			throw forbidden("Open this project in its own workspace.");
		const row = (await until(refs.value, () => true, ctx)).find(
			(r) => r.id === id,
		);
		if (!row) throw invalid("args", "No session for this thread.");
		const place = await ctx.get(Workspace, { workspace: row.session });
		const present = withTicks(place, "present");
		if (!present) throw forbidden("Session access is unavailable.");
		const info = await until(place.info, () => true, ctx);
		if (
			!info.present ||
			info.kind !== SessionWorkspace.name ||
			info.parent !== workspace ||
			!info.private
		)
			throw forbidden(
				"The original private session must remain in the project workspace.",
			);
		await ctx.get(AgentConversation, {
			session: row.session,
			conversation: ROOT_MAIN,
		});
		const activity = await until(
			present.activity,
			(a) => a.summary != null,
			ctx,
		);
		const summary = activity.summary as SessionSummary | null;
		if (!summary || summary.busy || summary.run === "busy")
			throw invalid("args", "Wait for the worker to finish or confirm Stop.");
		return { session: row.session, summary };
	};
	const prStore = prLinks.at(self, thing);
	const treeStore = checkouts.at(self, thing);
	const machines = self.registry(MachineConnections);
	const directory = self.get(Things, {});
	async function machineFor(source: Location, ctx: Ctx<PiRoamPrincipal>) {
		person(ctx);
		const { machine } = source;
		const reach = await placeReachNow(
			directory,
			{ workspace, machine },
			caller,
			ctx,
		);
		if (reach.kind !== "use")
			throw forbidden(
				"Machine Use permission is required for repository access.",
			);
		const on = await reachMachine(
			directory,
			machines.value,
			workspace,
			machine,
			ctx,
		);
		if (!on) throw forbidden("The linked machine is offline.");
		return on.env;
	}
	async function gitFor(source: Location, ctx: Ctx<PiRoamPrincipal>) {
		return repositoryGit(await machineFor(source, ctx), ctx);
	}
	async function pullSource(ctx: Ctx<PiRoamPrincipal>, prior?: Pull) {
		const source = (await until(prefs.value, () => true, ctx)).repository;
		if (!source)
			throw invalid("args", "Link a GitHub checkout in Context first.");
		const location = locationTag(source);
		if (prior && prior.location !== location)
			throw forbidden(
				"The linked working folder changed. Unlink this PR first.",
			);
		const env = await machineFor(source, ctx),
			git = repositoryGit(env, ctx);
		await git.root(source.folder);
		const repo = originRepo(await git.origin(source.folder));
		if (!repo || (prior && prior.repo !== repo))
			throw forbidden("A matching github.com origin is required.");
		return {
			remote: github(env, source.folder, repo, ctx),
			location,
			repo,
			git,
			folder: source.folder,
		};
	}
	async function prepare(
		id: string,
		source: Location,
		ctx: Ctx<PiRoamPrincipal>,
	) {
		const owner = person(ctx),
			git = await gitFor(source, ctx);
		const head = await git.root(source.folder);
		let tree = (await until(treeStore.value, () => true, ctx)).find(
			(t) => t.id === id,
		);
		if (!tree) {
			const batch = (await until(automation.value, () => true, ctx))
				.find((c) => c.owner === owner)
				?.batches.find((b) => b.steps.some((s) => s.thread === id));
			const token = crypto.randomUUID();
			await treeStore.update((rows) => {
				if (rows.some((t) => t.id === id)) return rows;
				const first = rows.find(
					(t) =>
						sameFolder(t.source, source) &&
						batch?.steps.some((s) => s.thread === t.id),
				);
				return [
					...rows,
					{
						id,
						source,
						owner,
						base: first?.base ?? head,
						created: Date.now(),
						branch: `pi-roam/${token}`,
						folder: `${source.folder.replace(/[\\/]+$/, "")}-pi-${token}`,
					},
				];
			}, ctx);
			tree = (await until(treeStore.value, () => true, ctx)).find(
				(t) => t.id === id,
			);
		}
		if (!tree || !sameFolder(tree.source, source) || tree.owner !== owner)
			throw forbidden("This thread belongs to a different checkout or editor.");
		return { machine: source.machine, folder: await git.create(tree) };
	}
	const verifyFolder = async (
		session: SessionKey,
		ctx: Ctx<PiRoamPrincipal>,
	) => {
		const binding = (await until(folders.value, () => true, ctx)).find(
			(b) => b.session === session,
		);
		if (!binding)
			throw forbidden(
				"This legacy worker has no verified working folder. Start a new thread to dispatch work.",
			);
		const settings = await until(prefs.value, () => true, ctx),
			repository = settings.repository;
		const link = (await until(refs.value, () => true, ctx)).find(
			(r) => r.session === session,
		);
		const tree = (await until(treeStore.value, () => true, ctx)).find(
			(t) => t.id === link?.id,
		);
		if (tree) {
			if (
				tree.owner !== person(ctx) ||
				!sameFolder(tree.source, repository) ||
				tree.folder.replaceAll("\\", "/") !==
					binding.location.folder.replaceAll("\\", "/")
			)
				throw forbidden("Worktree owner or folder changed.");
			await (await gitFor(tree.source, ctx)).verify(tree);
		} else if (settings.isolate && repository && link?.id !== "coordinator")
			throw forbidden(
				"This worker uses the shared checkout. Start a new thread for isolated work.",
			);
		if (
			!sameFolder(
				tree?.source ?? (binding.sharedFolder ? binding.location : undefined),
				repository,
			)
		)
			throw forbidden(
				"The project folder changed. Start a new thread for this folder.",
			);
		const current = await locationOf(session, ctx);
		if (
			binding.location.machine !== current.machine ||
			binding.location.folder !== current.folder
		)
			throw forbidden(
				"This session has moved. Restore its original working folder before sending work.",
			);
	};
	const dispatch = async (request: string, ctx: Ctx<PiRoamPrincipal>) => {
		await active(ctx);
		const owner = person(ctx);
		const run = (await until(history.value, () => true, ctx)).find(
			(r) => r.request === request,
		);
		if (!run || run.state !== "Active" || run.baseline >= 0) return null;
		if (run.owner !== owner)
			throw forbidden("Only the editor who queued the attempt may send it.");
		const key = JSON.stringify([thing, run.id]);
		if (sending.get(key) === request) return null;
		if (creating.has(key))
			throw invalid("args", "Another operation is in progress.");
		creating.add(key);
		sending.set(key, request);
		try {
			const { session, summary } = await inspect(run.id, ctx);
			await verifyFolder(session, ctx);
			try {
				await validateWork(request, ctx);
			} catch (_e) {
				ctx.abortSignal?.throwIfAborted();
				const settings = await until(prefs.value, () => true, ctx);
				await history.update(
					(rows) =>
						finish(
							rows,
							request,
							"Cancelled",
							"",
							settings.repository && !settings.isolate ? 1 : settings.limit,
						),
					ctx,
				);
				return null;
			}
			if (summary.main !== ROOT_MAIN)
				throw invalid(
					"args",
					"The original conversation is no longer selected.",
				);
			const send = withTicks(
				await ctx.get(AgentConversation, {
					session,
					conversation: ROOT_MAIN,
				}),
				"send",
			);
			if (!send)
				throw forbidden("You no longer have permission to send to the worker.");
			await send.submit(
				{
					parts: [run.input],
					requestId: `project-${thing}-${request}`,
					whenBusy: "followUp",
				},
				ctx,
			);
			return await history.update(
				(rows) =>
					rows.map((r) =>
						r.request === request && r.state === "Active" && r.baseline === -1
							? { ...r, baseline: summary.answeredAt }
							: r,
					),
				ctx,
			);
		} finally {
			sending.delete(key);
			creating.delete(key);
		}
	};
	const outbox = letters.at(self, thing),
		approvals = trust.at(self, thing);
	type Context = Ctx<PiRoamPrincipal>;
	async function connection(target: ThingId, ctx: Context) {
		await active(ctx);
		const grant = await until(given, () => true, ctx);
		if (
			target === thing ||
			![thing, target].every(
				(id) => Object.hasOwn(grant, id) && grant[id]?.depth === 0,
			)
		)
			throw forbidden("Choose another project in this workspace.");
		const catalog = await ctx.get(ThingsList, {
			workspace,
			kind: Board.name,
			from: "",
		});
		const rows = (await until(catalog.list, () => true, ctx)).rows;
		const row = rows.find((r) => r.thing === target),
			from = rows.find((r) => r.thing === thing);
		const key = row && idOf(Board, row);
		if (!key || !from || !row) throw forbidden("Project not found.");
		const peer = withTicks(
			await ctx.get(Board.contract, { workspace, thing: key }),
			"write",
		);
		if (!peer || (await until(peer.archived, () => true, ctx)))
			throw forbidden("Both projects must be active and editable.");
		const here = await until(prefs.value, () => true, ctx),
			there = await until(peer.config, () => true, ctx);
		const epoch = here.epoch ?? 0,
			peerEpoch = there.epoch ?? 0;
		const owner = person(ctx),
			enabled = here.messaging !== false && there.messaging !== false;
		const matches = (r: Grant) =>
			r.owner === owner &&
			r.target === target &&
			r.epoch === epoch &&
			r.peerEpoch === peerEpoch;
		const allowed =
			enabled &&
			((await until(approvals.value, () => true, ctx)).some(matches) ||
				(await peer.paired(
					{ target: thing, epoch: peerEpoch, peerEpoch: epoch },
					ctx,
				)));
		return {
			peer,
			key,
			here,
			there,
			owner,
			allowed,
			enabled,
			epoch,
			peerEpoch,
			name: row.name,
			from: from.name,
			matches,
		};
	}
	async function checkDelegation(
		source: ThingId,
		flow: string,
		key: string,
		ctx: Context,
	) {
		const c = await connection(source, ctx);
		if (!c.enabled || !c.here.delegate) throw forbidden("Delegation disabled.");
		const request = (await c.peer.workflowList({}, ctx)).find(
			(r) => r.id === flow && r.state === "Running" && r.owner === c.owner,
		);
		const job = request?.jobs.find((j) => j.key === key && j.target === thing);
		if (
			!job ||
			!request ||
			request.epoch !== c.peerEpoch ||
			job.epoch !== c.epoch ||
			job.revision !== c.here.revision ||
			job.name !== c.from ||
			job.status === "Failed" ||
			job.status === "Reported"
		)
			throw forbidden("Workflow permission or destination changed.");
		if (job.after >= 0 && request.jobs[job.after]?.status !== "Reported")
			throw forbidden("The previous report is not ready.");
		await coordinator(c.peer.links, ctx);
		await coordinator(refs.value, ctx);
		return { job, request, c };
	}
	async function validateWork(id: string, ctx: Context) {
		const b = (await until(automation.value, () => true, ctx))
			.find((c) => c.owner === person(ctx))
			?.batches.find((b) => b.id === id);
		if (b?.delegation) {
			const d = b.delegation;
			if (b.state !== "Running") throw forbidden("Workflow stopped.");
			await checkDelegation(d.source, d.flow, d.key, ctx);
		}
	}
	async function chat(session: SessionKey | undefined, ctx: Context) {
		if (!session)
			throw invalid("args", "Start the coordinator in both projects first.");
		const place = await ctx.get(Workspace, { workspace: session });
		const info = await until(place.info, () => true, ctx);
		if (
			!info.present ||
			!info.private ||
			info.parent !== workspace ||
			info.kind !== SessionWorkspace.name
		)
			throw forbidden("Private coordinator required.");
		const channel = withTicks(
			await ctx.get(AgentConversation, {
				session,
				conversation: ROOT_MAIN,
			}),
			"send",
			"read",
		);
		if (!channel) throw forbidden("Coordinator access is required.");
		return channel;
	}
	async function coordinator(source: typeof refs.value, ctx: Context) {
		return chat(
			(await until(source, () => true, ctx)).find((r) => r.id === "coordinator")
				?.session,
			ctx,
		);
	}
	async function serial(
		request: string,
		ctx: Context,
		fn: () => Promise<void>,
	) {
		const lock = JSON.stringify(["mail", thing, person(ctx), request]);
		if (creating.has(lock))
			throw invalid("args", "Message already in progress.");
		creating.add(lock);
		try {
			await fn();
			return null;
		} finally {
			creating.delete(lock);
		}
	}
	const token = (r: Mail) => `[Project message ${thing}/${r.request}]`;
	const pump = async (ctx: Ctx<PiRoamPrincipal>, own?: string) => {
		const owner = person(ctx);
		const runs = await until(history.value, () => true, ctx);
		await sendReady(
			runs,
			owner,
			(request) => {
				ctx.abortSignal?.throwIfAborted();
				return dispatch(request, ctx);
			},
			own,
		);
		ctx.abortSignal?.throwIfAborted();
		return null;
	};

	return {
		thing,
		caller,
		workspace,
		creating,
		refs,
		calendar,
		approvals,
		runner,
		given,
		archived,
		active,
		folders,
		linkedProjects,
		docs,
		external,
		history,
		prefs,
		list,
		routes,
		automation,
		vault,
		catalog,
		tasks,
		person,
		inspect,
		prStore,
		treeStore,
		gitFor,
		pullSource,
		prepare,
		verifyFolder,
		dispatch,
		outbox,
		connection,
		checkDelegation,
		validateWork,
		coordinator,
		serial,
		token,
		pump,
	};
}
