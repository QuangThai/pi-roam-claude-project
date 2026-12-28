import assert from "node:assert/strict";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as context } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import {
	pageStandIns,
	standIn,
	standInValue,
} from "@earendil-works/pi-roam/v1/testing/page";
import { PageView, usePageView } from "@earendil-works/pi-roam/v1/web";
import { waitFor } from "@testing-library/dom";
import { Board, boardView, type Threads } from "../contract.ts";
import web from "../web.tsx";

function Page() {
	return <PageView current page={usePageView()} />;
}
it("adds, filters and resolves a thread and hides controls for readers", async () => {
	const pi = ids.workspace("pi"),
		thing = ids.thing("p1", Board);
	const rows = standInValue<Threads>([]);
	const themePath = process.env.PROJECT_TEST_THEME;
	const extra = themePath
		? [{ name: "quangthai.theme", facet: (await import(themePath)).default }]
		: [];
	const page = await pageStandIns(
		{
			tree: {
				workspace: pi,
				kind: ids.kind("pi.things.pi"),
				name: "Root",
				things: [
					{
						thing,
						kind: Board.name,
						name: "Release",
						ticks: ["read", "write"],
					},
				],
			},
			serve: [
				standIn(Board, ({ self }) => ({
					paired: async () => false,
					browse: async () => ({
						path: "",
						text: "",
						entries: [],
						partial: false,
						file: false,
						revision: 0,
					}),
					remoteThreads: async () => [],
					manage: async () => null,
					enableActions: async () => true,
					usage: async () => [],
					resources: () => standInValue<never[]>([]).watch(self),
					resource: async () => null,
					background: async () => ({
						enabled: true,
						notice: "",
						working: "",
						completed: 0,
					}),
					workflowList: async () => [],
					workflowAction: async () => null,
					receiveWork: async () => null,
					inbox: async () => [],
					permission: async () => ({
						enabled: true,
						allowed: false,
						access: false,
					}),
					exchange: async () => null,
					collect: async () => null,
					archived: () => standInValue(false).watch(self),
					setArchived: async () => null,
					pulls: () => standInValue<never[]>([]).watch(self),
					pull: async () => null,
					pullPatch: async () => {
						throw Error("Not linked");
					},
					worktrees: () => standInValue<never[]>([]).watch(self),
					reviewTree: async () => {
						throw Error("No worktree");
					},
					folders: () => standInValue<never[]>([]).watch(self),
					folder: async () => null,
					references: () => standInValue<never[]>([]).watch(self),
					reference: async () => null,
					runs: () => standInValue<never[]>([]).watch(self),
					replyResolved: async () => null,
					follow: async () => null,
					dispatch: async () => null,
					enqueue: async () => null,
					finish: async () => null,
					config: () =>
						standInValue({
							guide: "",
							revision: 1,
							alerts: true,
							notes: "",
							limit: 2,
							coordinator: null,
							worker: null,
						}).watch(self),
					links: () => standInValue<never[]>([]).watch(self),
					provision: async () => {
						throw Error("Unexpected session creation");
					},
					configure: async () => null,
					coordinate: async () => null,
					controls: () => standInValue<never[]>([]).watch(self),
					scheduleZone: async () => "UTC",
					fileContent: async () => "",
					timers: () => standInValue<never[]>([]).watch(self),
					library: () =>
						standInValue({
							enabled: true,
							auto: true,
							files: [],
							entries: [],
						}).watch(self),
					editTask: async () => null,
					editLibrary: async () => null,
					todos: () => standInValue<never[]>([]).watch(self),
					changeTodo: async () => null,
					threads: () => rows.watch(self),
					add: async ({ id, title }) => {
						rows.set([{ id, title, status: "Open" }]);
						return null;
					},
					setStatus: async ({ status }) => {
						rows.set(rows.value.map((t) => ({ ...t, status })));
						return null;
					},
				})),
			],
			builtIns: ["things", "transcript", "mentions", "preferences", "coding"],
			facets: [...extra, { name: "quangthai.project", facet: web }],
			address: `/w/${pi}/t/${thing}?view=${boardView}`,
		},
		context,
	);
	try {
		page.render(<Page />);
		const { user, screen } = page;
		const [newThread] = await screen.findAllByRole("button", {
			name: "+ New thread",
		});
		assert.ok(newThread);
		await user.click(newThread);
		await user.type(screen.getByLabelText("Assignments"), "Audit");
		await user.click(screen.getByText("Save draft"));
		await user.click(await screen.findByText("Audit"));
		await user.click(screen.getByLabelText("Review status"));
		await user.click(await screen.findByRole("option", { name: "Resolved" }));
		await user.click(screen.getByRole("button", { name: "‹ Threads" }));
		await screen.findByText(/Resolved/, { selector: "summary" });
		await user.type(screen.getByLabelText("Search threads"), "zzz");
		await screen.findByText("No matching threads.");
		page.behavior.setTicks(thing, ["read"]);
		await waitFor(() =>
			assert.equal(
				screen.queryAllByRole("button", { name: "+ New thread" }).length,
				0,
			),
		);
		assert.deepEqual(page.errors, []);
	} finally {
		await page.close(context);
	}
});
