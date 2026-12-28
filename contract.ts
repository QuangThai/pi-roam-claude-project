import {
	arr,
	bool,
	editor,
	int,
	method,
	obj,
	oneOf,
	opt,
	SessionId,
	type Static,
	str,
	ThingId,
	viewer,
	WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { Location } from "@earendil-works/pi-roam/v1/harness";
import { ModelChoiceOrNull } from "@earendil-works/pi-roam/v1/sessions";
import { messages, projectPlugin } from "./plugin.ts";
export const boardView = projectPlugin.view("threads");
const id = str({ min: 1, max: 80 });
const title = str({ min: 1, max: 240 });
export const statuses = [
	"Open",
	"Working",
	"Waiting on you",
	"Ready for review",
	"Report received",
	"Resolved",
] as const;
const status = oneOf(...statuses);
const todoState = oneOf("Pending", "Doing", "Done");
export const todos = arr(obj({ id, thread: opt(id), title, state: todoState }));
export type Todo = Static<typeof todos>[number];
export const threads = arr(
	obj({ id, title, status, created: opt(int()), archived: opt(bool()) }),
);
export type Threads = Static<typeof threads>;
const goal = str({ max: 8000 });
export const config = obj({
	goal: opt(goal),
	icon: opt(int({ min: 0, max: 1214 })),
	revision: int({ min: 1 }),
	repository: opt(Location),
	isolate: opt(bool()),
	messaging: opt(bool()),
	delegate: opt(bool()),
	access: opt(bool()),
	repoAccess: opt(bool()),
	threadControl: opt(bool()),
	epoch: opt(int({ min: 0 })),
	alerts: bool(),
	guide: str({ max: 32768 }),
	notes: str({ max: 12000 }),
	limit: int({ min: 1, max: 6 }),
	coordinator: ModelChoiceOrNull,
	worker: ModelChoiceOrNull,
});
export const links = arr(obj({ id, session: SessionId }));
export const checks = ["Not run", "Passed", "Failed", "Mixed"] as const;
export const proof = obj({
	checks: oneOf(...checks),
	files: str({ max: 2000 }),
	risks: str({ max: 2000 }),
	answerAt: int({ min: 0 }),
});
export const runs = arr(
	obj({
		id,
		request: id,
		baseline: int({ min: -1 }),
		owner: str(),
		input: str({ max: 64000 }),
		approved: bool(),
		state: oneOf("Queued", "Active", "Reviewed", "Reported", "Cancelled"),
		report: str({ max: 12000 }),
		proof,
	}),
);
export type Runs = Static<typeof runs>;
export const references = arr(
	obj({ thing: ThingId, state: oneOf("Linked", "Pinned") }),
);
export const folders = arr(WorkspaceId);
export const mail = obj({
	request: id,
	target: ThingId,
	name: str(),
	owner: str(),
	body: str(),
	mode: oneOf("Message", "Read context", "Hand off"),
	status: oneOf("Waiting", "Delivered", "Denied", "Cancelled"),
	reply: str(),
	epoch: int(),
	peerEpoch: int(),
	at: int(),
});
export const mailbox = arr(mail);
export type Mail = Static<typeof mail>;
export const filePage = obj({
	path: str(),
	text: str(),
	partial: bool(),
	entries: arr(obj({ path: str(), kind: oneOf("file", "directory") })),
	file: bool(),
	revision: int(),
});
export type FilePage = Static<typeof filePage>;
const threadChange = obj({
	id,
	title,
	action: oneOf("Rename", "Archive", "Restore", "Stop"),
	expected: str(),
});
export const backgroundCommand = oneOf(
	"Attach",
	"Status",
	"Pause",
	"Resume",
	"Cancel",
);
export const backgroundStatus = obj({
	enabled: bool(),
	notice: str(),
	working: str(),
	completed: int(),
	pending: opt(
		obj({
			target: ThingId,
			name: str(),
			action: oneOf("Stop", "Rename", "Archive", "Restore"),
			id,
			expected: str(),
			title: str(),
			expires: int(),
			token: str(),
		}),
	),
});
export type BackgroundStatus = Static<typeof backgroundStatus>;

export const resources = arr(
	obj({
		id,
		title,
		url: str({ max: 2048 }),
		type: oneOf("Drive file", "Drive folder", "Link"),
		created: int(),
		pinned: bool(),
	}),
);
export const memoryItem = obj({
	id,
	text: str({ min: 1, max: 3000 }),
	source: str({ max: 240 }),
	at: int(),
});
export const asset = obj({
	id,
	path: str({ min: 1, max: 300 }),
	kind: oneOf("Text", "Image", "Binary", "Artifact", "Folder"),
	content: str({ max: 1500000 }),
	mime: str({ max: 120 }),
	pinned: bool(),
	at: int(),
});
export const library = obj({
	enabled: bool(),
	auto: bool(),
	entries: arr(memoryItem),
	files: arr(asset),
});
export type Library = Static<typeof library>;
/** A stored file without its contents. `size` counts stored characters, `bytes` the original file. */
export const assetInfo = obj({
	id,
	path: str(),
	kind: oneOf("Text", "Image", "Binary", "Artifact", "Folder"),
	mime: str(),
	pinned: bool(),
	at: int(),
	size: int(),
	bytes: int(),
});
export type AssetInfo = Static<typeof assetInfo>;
export const catalog = obj({
	enabled: bool(),
	auto: bool(),
	entries: arr(memoryItem),
	files: arr(assetInfo),
});
export type Catalog = Static<typeof catalog>;
export type Asset = Static<typeof asset>;
export const cadence = oneOf("Once", "Daily", "Weekdays", "Weekly");
export const plan = obj({
	name: str({ min: 1, max: 100 }),
	prompt: str({ min: 1, max: 4000 }),
	interval: cadence,
	next: int({ min: 0 }),
	model: ModelChoiceOrNull,
});
export const timer = obj({
	id,
	plan,
	owner: str(),
	paused: bool(),
	last: int(),
	active: str(),
	lastThread: opt(id),
	status: str(),
	location: str(),
	created: int(),
});
export const timers = arr(timer);
export type Timer = Static<typeof timer>;
export const libraryEdit = obj({
	expected: opt(int()),
	op: oneOf(
		"Remember",
		"Revise",
		"Forget",
		"Auto",
		"Enabled",
		"Upload",
		"Remove",
		"Pin",
		"Send",
	),
	id,
	text: opt(str({ max: 3000 })),
	source: opt(str({ max: 240 })),
	file: opt(asset),
	on: opt(bool()),
});
export const taskEdit = obj({
	op: oneOf(
		"Create",
		"Edit",
		"Pause",
		"Resume",
		"Delete",
		"Run",
		"Claim",
		"Release",
		"Fail",
	),
	id,
	plan: opt(plan),
	execution: opt(id),
	reason: opt(str({ max: 320 })),
	revision: opt(int()),
});
export const options = obj({
	start: bool(),
	route: bool(),
	reports: bool(),
	retry: bool(),
	profile: bool(),
	learn: bool(),
});
export type Options = Static<typeof options>;
export const standard: Options = {
	start: false,
	route: true,
	reports: true,
	retry: false,
	profile: false,
	learn: true,
};
const jobInput = obj({
	target: ThingId,
	title,
	after: int({ min: -1, max: 4 }),
});
export type JobInput = Static<typeof jobInput>;
const jobRecord = obj({
	target: ThingId,
	name: str(),
	title,
	after: int(),
	key: id,
	model: ModelChoiceOrNull,
	revision: int(),
	epoch: int(),
	folder: str(),
	isolated: bool(),
	status: oneOf(
		"Pending",
		"Submitted",
		"Queued",
		"Working",
		"Waiting on you",
		"Reported",
		"Failed",
	),
	result: str(),
	checks: str(),
});
export const workflow = obj({
	id,
	owner: str(),
	name: title,
	epoch: int(),
	created: int(),
	updated: int(),
	note: str(),
	state: oneOf("Review", "Running", "Delivered", "Blocked", "Cancelled"),
	jobs: arr(jobRecord),
});
export const workflows = arr(workflow);
export type Workflow = Static<typeof workflow>;
const workflowAction = obj({
	id,
	op: oneOf("Review", "Approve", "Cancel", "Advance", "Resume"),
	name: opt(title),
	jobs: opt(arr(jobInput, { max: 6 })),
	model: opt(ModelChoiceOrNull),
});
const delegation = obj({ source: ThingId, flow: id, key: id });
const delegateRequest = obj({
	source: ThingId,
	flow: id,
	key: id,
	name: str(),
	evidence: str(),
});
const step = obj({
	title,
	after: arr(int({ min: 0, max: 7 })),
	thread: id,
	request: id,
});
const receipt = obj({ session: SessionId, entry: int({ min: 1 }) });
const batch = obj({
	receipt: opt(receipt),
	delegation: opt(delegateRequest),
	id,
	steps: arr(step),
	at: int(),
	revision: int(),
	location: str(),
	state: oneOf("Proposed", "Running", "Delivered", "Blocked"),
	note: str(),
	model: ModelChoiceOrNull,
});
export type Batch = Static<typeof batch>;
const suggestion = obj({ id, text: str({ max: 1800 }), source: title });
export const control = obj({
	owner: str(),
	prefs: options,
	model: ModelChoiceOrNull,
	location: str(),
	batches: arr(batch),
	ideas: arr(suggestion),
	draft: opt(plan),
	brief: str({ max: 2800 }),
	checked: int(),
	since: int(),
	stop: opt(obj({ id, requests: arr(id), expires: int() })),
});
export const controls = arr(control);
export type Control = Static<typeof control>;
export const instruction = obj({
	receipt: opt(receipt),
	op: oneOf(
		"Settings",
		"Plan",
		"Approve",
		"Dismiss",
		"Delivered",
		"Blocked",
		"Retry",
		"Idea",
		"Forget",
		"Draft",
		"Clear",
		"Brief",
		"AskStop",
		"Stop",
		"Keep",
	),
	id,
	prefs: opt(options),
	model: opt(ModelChoiceOrNull),
	steps: opt(arr(step)),
	text: opt(str({ max: 2800 })),
	source: opt(title),
	draft: opt(plan),
	revision: opt(int()),
	automatic: opt(bool()),
});
export const worktrees = arr(
	obj({
		id,
		owner: str(),
		branch: str(),
		folder: str(),
		source: Location,
		base: str(),
		created: int(),
	}),
);
export type Tree = Static<typeof worktrees>[number];
export const reviewResult = obj({
	head: str(),
	paths: arr(str()),
	conflicts: arr(str()),
	overlaps: arr(str()),
	lines: arr(str()),
	partial: bool(),
	unavailable: int(),
	diff: str(),
	truncated: bool(),
});
export type Review = Static<typeof reviewResult>;
const checkRow = obj({ name: str(), state: str(), url: str() });
const prFile = obj({ path: str(), added: int(), removed: int() });
export const pulls = arr(
	obj({
		id,
		owner: str(),
		repo: str(),
		number: int(),
		location: str(),
		title: str(),
		head: str(),
		base: str(),
		branch: str(),
		target: str(),
		state: str(),
		draft: bool(),
		queued: bool(),
		auto: bool(),
		decision: str(),
		mergeable: str(),
		ci: str(),
		checks: arr(checkRow),
		checkCount: int(),
		files: arr(prFile),
		fileCount: int(),
		added: int(),
		removed: int(),
		reviews: arr(obj({ author: str(), state: str() })),
		unresolved: int(),
		moreThreads: bool(),
		watch: bool(),
		at: int(),
		next: int(),
		error: str(),
		previous: str(),
	}),
);
export type Pull = Static<typeof pulls>[number];
export const prAction = obj({
	id,
	op: oneOf("Link", "Find", "Refresh", "Watch", "Pause", "Unlink", "Poll"),
	value: opt(str({ max: 320 })),
});
export const patchRequest = obj({
	id,
	head: str({ max: 64 }),
	base: str({ max: 64 }),
	path: str({ max: 2048 }),
	send: opt(bool()),
	expected: opt(str({ max: 16000 })),
});
export const patchResult = obj({ patch: str(), partial: bool() });
export const usageRow = obj({
	id,
	model: str(),
	input: int(),
	output: int(),
	cacheRead: int(),
	cacheWrite: int(),
	available: bool(),
});
export type UsageRow = Static<typeof usageRow>;
export const Board = projectPlugin.thing("board", {
	version: 1,
	make: { atLeast: editor },
	input: obj({
		goal: opt(goal),
		icon: opt(int({ min: 0, max: 1214 })),
		document: opt(ThingId),
		documents: opt(arr(ThingId)),
		places: opt(arr(WorkspaceId)),
		driveFolders: opt(arr(obj({ title, url: str({ min: 1, max: 2048 }) }))),
		repository: opt(Location),
		files: opt(arr(asset)),
	}),
	state: {
		resources,
		// Contents can be megabytes, so every screen gets the catalog and reads one file at a time.
		library: catalog,
		timers,
		controls,
		worktrees,
		pulls,
		todos,
		threads,
		config,
		links,
		runs,
		references,
		folders,
		archived: bool(),
	},
	methods: {
		pull: method(prAction),
		pullPatch: method(patchRequest, patchResult),
		reviewTree: method(obj({ id }), reviewResult),
		coordinate: method(instruction),
		usage: method(obj({}), arr(usageRow)),
		scheduleZone: method(obj({}), str()),
		resource: method(
			obj({
				id,
				change: oneOf("Add", "Pin", "Unpin", "Remove"),
				title: opt(title),
				url: opt(str({ max: 2048 })),
				type: opt(oneOf("Drive file", "Drive folder", "Link")),
			}),
		),
		editLibrary: method(libraryEdit),
		fileContent: method(obj({ id }), str()),
		editTask: method(taskEdit),
		paired: method(
			obj({ target: ThingId, epoch: int(), peerEpoch: int() }),
			bool(),
		),
		browse: method(
			obj({
				target: ThingId,
				path: str({ max: 2048 }),
				query: str({ max: 200 }),
				needle: opt(str({ min: 1, max: 200 })),
				ask: opt(str({ min: 1, max: 2000 })),
				expected: opt(str({ max: 12000 })),
				request: opt(id),
				revision: opt(int()),
				offset: int({ min: 0, max: 1048576 }),
			}),
			filePage,
		),
		remoteThreads: method(
			obj({ target: ThingId, change: opt(threadChange) }),
			threads,
		),
		manage: method(threadChange),
		enableActions: method(obj({ checkOnly: bool() }), bool()),
		background: method(obj({ command: backgroundCommand }), backgroundStatus),
		inbox: method(obj({}), mailbox),
		workflowList: method(obj({}), workflows),
		workflowAction: method(workflowAction),
		receiveWork: method(delegation),
		permission: method(
			obj({ target: ThingId }),
			obj({ allowed: bool(), access: bool(), enabled: bool() }),
		),
		exchange: method(
			obj({
				request: id,
				target: ThingId,
				body: str({ min: 1, max: 3000 }),
				mode: oneOf("Message", "Read context", "Hand off"),
				choice: oneOf("Allow once", "Always allow", "Deny", "Send"),
			}),
		),
		collect: method(obj({ request: id, cancel: bool() })),
		folder: method(obj({ workspace: WorkspaceId, linked: bool() })),
		setArchived: method(obj({ archived: bool() })),
		replyResolved: method(
			obj({ id, request: id, message: str({ min: 1, max: 12000 }) }),
		),
		follow: method(
			obj({ id, request: id, message: str({ min: 1, max: 4000 }) }),
		),
		dispatch: method(obj({ request: id })),
		reference: method(
			obj({ thing: ThingId, state: oneOf("Linked", "Pinned", "Removed") }),
		),
		enqueue: method(
			obj({
				id,
				request: id,
				context: opt(str({ max: 7500 })),
				approved: opt(bool()),
			}),
		),
		finish: method(
			obj({
				request: id,
				state: oneOf("Reviewed", "Reported", "Cancelled"),
				proof: opt(proof),
				report: str({ max: 12000 }),
			}),
		),
		configure: method(config),
		provision: method(
			obj({ id, model: ModelChoiceOrNull, revision: opt(int({ min: 1 })) }),
			obj({ session: SessionId }),
		),
		changeTodo: method(
			obj({
				id,
				thread: opt(id),
				action: oneOf("Add", "Rename", "Set", "Remove"),
				title: opt(title),
				state: opt(todoState),
			}),
		),
		add: method(obj({ id, title })),
		setStatus: method(obj({ id, status })),
	},
	ticks: {
		read: {
			label: messages.message("read"),
			gives: [
				"usage",
				"scheduleZone",
				"resources",
				"library",
				"fileContent",
				"timers",
				"controls",
				"worktrees",
				"pulls",
				"todos",
				"threads",
				"config",
				"links",
				"runs",
				"references",
				"folders",
				"archived",
			],
			atLeast: viewer,
		},
		write: {
			label: messages.message("write"),
			gives: [
				"read",
				"add",
				"resource",
				"editLibrary",
				"editTask",
				"coordinate",
				"reviewTree",
				"pull",
				"pullPatch",
				"changeTodo",
				"setStatus",
				"configure",
				"paired",
				"browse",
				"manage",
				"remoteThreads",
				"enableActions",
				"background",
				"inbox",
				"workflowList",
				"workflowAction",
				"receiveWork",
				"exchange",
				"permission",
				"collect",
				"setArchived",
				"provision",
				"enqueue",
				"dispatch",
				"replyResolved",
				"follow",
				"finish",
				"reference",
				"folder",
			],
			atLeast: editor,
		},
	},
});
