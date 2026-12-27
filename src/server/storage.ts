import {
	arr,
	bool,
	int,
	obj,
	opt,
	SessionId,
	type SessionId as SessionKey,
	type Static,
	str,
	ThingId,
} from "@earendil-works/pi-roam/v1";
import { Location } from "@earendil-works/pi-roam/v1/harness";
import {
	Board,
	type Control,
	config,
	controls,
	folders as folderSchema,
	library,
	links,
	mailbox,
	pulls,
	references,
	resources,
	runs,
	threads,
	timers,
	todos,
	workflows,
	worktrees,
	type Runs,
} from "../../contract.ts";
import { projectPlugin } from "../../plugin.ts";
import { emptyProof } from "../core/queue.ts";

const grantSchema = obj({
	owner: str(),
	target: ThingId,
	epoch: int(),
	peerEpoch: int(),
});
export type Grant = Static<typeof grantSchema>;
export const letters = projectPlugin.thingValue(Board, "letters", {
	version: 1,
	schema: mailbox,
	empty: [],
});
export const trust = projectPlugin.thingValue(Board, "trust", {
	version: 1,
	schema: arr(grantSchema),
	empty: [],
});
export const prLinks = projectPlugin.thingValue(Board, "pulls", {
	version: 1,
	schema: pulls,
	empty: [],
});
export const checkouts = projectPlugin.thingValue(Board, "worktrees", {
	version: 1,
	schema: worktrees,
	empty: [],
});
export const origins = projectPlugin.thingValue(Board, "origins", {
	version: 2,
	migrate: (old) =>
		old as Array<{
			session: SessionKey;
			location: Location;
			sharedFolder?: boolean;
		}>,
	schema: arr(
		obj({ session: SessionId, location: Location, sharedFolder: opt(bool()) }),
	),
	empty: [],
});
export const projects = projectPlugin.thingValue(Board, "folders", {
	version: 1,
	schema: folderSchema,
	empty: [],
});
export const archive = projectPlugin.thingValue(Board, "archived", {
	version: 1,
	schema: bool(),
	empty: false,
});
export const checklist = projectPlugin.thingValue(Board, "todos", {
	version: 1,
	schema: todos,
	empty: [],
});
export const items = projectPlugin.thingValue(Board, "threads", {
	version: 3,
	migrate: (old) => old as Static<typeof threads>,
	schema: threads,
	empty: [],
});
export const preferences = projectPlugin.thingValue(Board, "config", {
	version: 7,
	migrate: (old, from) => {
		const value = old as Static<typeof config>;
		return from === 1 ? { ...value, revision: 1, alerts: true } : value;
	},
	schema: config,
	empty: {
		revision: 1,
		alerts: true,
		guide: "",
		notes: "",
		limit: 2,
		coordinator: null,
		worker: null,
	},
});
export const sessions = projectPlugin.thingValue(Board, "links", {
	version: 1,
	schema: links,
	empty: [],
});
export const storage = projectPlugin.thingValue(Board, "library", {
	version: 2,
	migrate: (old) => old as Static<typeof library>,
	schema: library,
	empty: { enabled: true, auto: true, entries: [], files: [] },
});
export const workPlans = projectPlugin.thingValue(Board, "workflows", {
	version: 1,
	schema: workflows,
	empty: [],
});
export const flows = projectPlugin.thingValue(Board, "controls", {
	version: 3,
	migrate: (old) => old as Control[],
	schema: controls,
	empty: [],
});
export const clocks = projectPlugin.thingValue(Board, "timers", {
	version: 2,
	migrate: (old) => old as Static<typeof timers>,
	schema: timers,
	empty: [],
});
export const attempts = projectPlugin.thingValue(Board, "runs", {
	version: 7,
	migrate: (old, from) =>
		from >= 5
			? (old as Runs)
			: (old as Runs).map((row) => ({
					...row,
					baseline: row.baseline ?? -1,
					owner: row.owner ?? "",
					input: row.input ?? "",
					approved: row.approved ?? false,
					proof: emptyProof,
				})),
	schema: runs,
	empty: [],
});
export const sources = projectPlugin.thingValue(Board, "resources", {
	version: 1,
	schema: resources,
	empty: [],
});
export const materials = projectPlugin.thingValue(Board, "references", {
	version: 1,
	schema: references,
	empty: [],
});
