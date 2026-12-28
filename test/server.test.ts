import assert from "node:assert/strict";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import {
	BACKGROUND_CONTEXT as context,
	defineFacet,
	until,
} from "@earendil-works/pi-roam/v1";
import { MachineConnections } from "@earendil-works/pi-roam/v1/server/environments";
import { kindServer, within } from "@earendil-works/pi-roam/v1/testing";
import { Board } from "../contract.ts";
import { projectPlugin } from "../plugin.ts";
import server from "../server.ts";

it("keeps threads per board, deduplicates requests and restricts updates to editors", async () => {
	const k = await kindServer(
		{
			name: projectPlugin.name,
			root: fileURLToPath(new URL("../", import.meta.url)),
			server,
		},
		Board,
		context,
		[
			{
				name: "pi.environments",
				facet: defineFacet((host) => {
					host.serve(MachineConnections, {
						compose: () => ({
							reach: async () => undefined,
							status: () => "ready" as const,
						}),
					});
				}),
			},
		],
	);
	try {
		const a = await k.person("Alex"),
			b = await k.person("Sam");
		const board = await k.thingIn(k.pi);
		const other = await k.thingIn(k.pi);
		await k.role(k.pi, other, { kind: "person", person: a.person }, "editor");
		await k.role(k.pi, board, { kind: "person", person: a.person }, "editor");
		await k.role(k.pi, board, { kind: "person", person: b.person }, "viewer");
		await k.holding(a, k.pi, board, async (ref, ctx) => {
			assert.ok(ref.resource && ref.resources && ref.usage);
			const item = {
				id: "link",
				change: "Add" as const,
				title: "Sample",
				type: "Drive folder" as const,
				url: "https://drive.google.com/drive/folders/sample",
			};
			await assert.rejects(
				ref.resource(
					{
						...item,
						url: "https://drive.google.com.example.org/folders/sample",
					},
					ctx,
				),
				/Google Drive/,
			);
			await ref.resource(item, ctx);
			await ref.resource(item, ctx);
			await ref.resource({ id: item.id, change: "Pin" }, ctx);
			await until(
				ref.resources,
				(rows) => rows.length === 1 && rows[0].pinned,
				within("pin link", ctx),
			);
			await ref.resource({ id: item.id, change: "Remove" }, ctx);
			await until(
				ref.resources,
				(rows) => !rows.length,
				within("remove link", ctx),
			);
			assert.ok(ref.permission && ref.inbox && ref.exchange);
			await assert.rejects(ref.permission({ target: board }, ctx));
			assert.deepEqual(await ref.permission({ target: other }, ctx), {
				allowed: false,
				access: false,
				enabled: true,
			});
			assert.ok(ref.browse && ref.remoteThreads);
			await assert.rejects(
				ref.browse({ target: other, path: "", query: "", offset: 0 }, ctx),
				/Enable repository/,
			);
			await assert.rejects(
				ref.remoteThreads({ target: other }, ctx),
				/Enable thread control/,
			);
			const request = {
				request: "deny-one",
				mode: "Message" as const,
				target: other,
				body: "Sample",
				choice: "Deny" as const,
			};
			await ref.exchange(request, ctx);
			await ref.exchange(request, ctx);
			assert.deepEqual(
				(await ref.inbox({}, ctx)).map((r) => r.status),
				["Denied"],
			);
			await assert.rejects(
				ref.exchange(
					{ ...request, request: "no-session", choice: "Send" },
					ctx,
				),
			);
			await assert.rejects(
				ref.exchange(
					{
						...request,
						request: "no-read",
						mode: "Read context",
						choice: "Send",
					},
					ctx,
				),
				/Enable project access/,
			);
			for (const title of ["  Audit  ", "Duplicate"])
				await ref.add?.({ id: "a", title }, ctx);
			await ref.setStatus?.({ id: "a", status: "Resolved" }, ctx);
			assert.ok(ref.workflowList && ref.workflowAction && ref.receiveWork);
			assert.deepEqual(await ref.workflowList({}, ctx), []);
			await assert.rejects(
				ref.workflowAction(
					{ op: "Review", id: "bad", name: "No task", jobs: [] },
					ctx,
				),
			);
			await assert.rejects(
				ref.receiveWork({ source: other, flow: "forged", key: "forged" }, ctx),
			);
			assert.ok(ref.pull && ref.pullPatch);
			await assert.rejects(
				ref.pull({ id: "missing", op: "Link", value: "5" }, ctx),
			);
			await assert.rejects(
				ref.pullPatch(
					{ id: "missing", head: "x", base: "y", path: "file" },
					ctx,
				),
			);
			assert.ok(ref.reviewTree);
			await assert.rejects(ref.reviewTree({ id: "unbound" }, ctx));
			assert.ok(ref.coordinate && ref.controls);
			await assert.rejects(
				ref.coordinate({ op: "Stop", id: "no-consent" }, ctx),
			);
			await assert.rejects(
				ref.coordinate(
					{
						op: "Plan",
						id: "cycle",
						steps: [
							{ title: "A", after: [0], thread: "cycle-0", request: "cycle-0" },
						],
					},
					ctx,
				),
			);
			assert.ok(ref.editLibrary && ref.library && ref.editTask && ref.timers);
			const folder = {
				id: "folder",
				content: "",
				kind: "Folder" as const,
				path: "Notes",
				mime: "",
				at: 0,
				pinned: false,
			};
			await ref.editLibrary({ op: "Upload", id: folder.id, file: folder }, ctx);
			const binary = {
				...folder,
				id: "binary",
				path: "Notes/sample.bin",
				kind: "Binary" as const,
				content: "AA=",
			};
			await assert.rejects(
				ref.editLibrary({ op: "Upload", id: binary.id, file: binary }, ctx),
				/Invalid file format/,
			);
			// A failed upload must leave the ID and path available for a retry.
			await ref.editLibrary(
				{ op: "Upload", id: binary.id, file: { ...binary, content: "AA==" } },
				ctx,
			);
			await ref.editLibrary({ op: "Remove", id: binary.id }, ctx);
			await ref.editLibrary(
				{
					op: "Upload",
					id: "child",
					file: {
						...folder,
						id: "child",
						path: "Notes/readme.md",
						kind: "Text",
						content: "Read me",
					},
				},
				ctx,
			);
			await assert.rejects(
				ref.editLibrary({ op: "Remove", id: folder.id }, ctx),
				/Empty this folder/,
			);
			const listed = (await until(ref.library, (l) => l.files.length > 1, ctx))
				.files;
			assert.ok(ref.fileContent);
			assert.ok(listed.every((f) => !("content" in f)));
			assert.equal(
				(await ref.fileContent({ id: "child" }, ctx)).length,
				listed.find((f) => f.id === "child")?.size,
			);
			await ref.editLibrary({ op: "Remove", id: "child" }, ctx);
			await assert.rejects(
				ref.fileContent({ id: "child" }, ctx),
				/file was removed/,
			);
			await ref.editLibrary({ op: "Remove", id: folder.id }, ctx);
			const note = { op: "Remember" as const, id: "n", text: "Use blue" };
			await ref.editLibrary(note, ctx);
			await ref.editLibrary(note, ctx);
			await until(
				ref.library,
				(l) => l.entries.length === 1,
				within("deduplicate memory", ctx),
			);
			assert.ok(ref.scheduleZone);
			assert.equal(
				await ref.scheduleZone({}, ctx),
				Intl.DateTimeFormat().resolvedOptions().timeZone,
			);
			const initial = (
				await until(ref.library, (l) => l.entries.length === 1, ctx)
			).entries[0];
			const revise = {
				op: "Revise" as const,
				id: initial.id,
				expected: initial.at,
				text: "Use navy",
			};
			await ref.editLibrary(revise, ctx);
			const revised = (
				await until(
					ref.library,
					(l) => l.entries[0]?.text === "Use navy",
					within("edit memory", ctx),
				)
			).entries[0];
			assert.ok(revised.at > initial.at);
			await assert.rejects(ref.editLibrary(revise, ctx), /note changed/);
			await assert.rejects(
				ref.editLibrary({ ...revise, op: "Forget" }, ctx),
				/note changed/,
			);
			await ref.editLibrary(
				{ ...revise, expected: revised.at, text: initial.text },
				ctx,
			);
			await ref.editLibrary({ op: "Enabled", id: "memory", on: false }, ctx);
			await ref.editLibrary(
				{ ...note, id: "m", source: "Coordinator", text: "Blocked" },
				ctx,
			);
			assert.equal(
				(await until(ref.library, (l) => !l.enabled, ctx)).entries.length,
				1,
			);
			await assert.rejects(
				ref.editLibrary(
					{
						op: "Upload",
						id: "file",
						file: {
							id: "file",
							content: "",
							kind: "Text",
							path: "../bad",
							mime: "",
							at: 0,
							pinned: false,
						},
					},
					ctx,
				),
			);
			await assert.rejects(ref.editTask({ op: "Create", id: "bad" }, ctx));
			assert.ok(ref.todos && ref.changeTodo);
			const add = {
				id: "one",
				title: "  Check keyboard  ",
				action: "Add" as const,
			};
			await ref.changeTodo(add, ctx);
			await ref.changeTodo(add, ctx);
			await ref.changeTodo({ ...add, id: "two", thread: "a" }, ctx);
			await ref.changeTodo(
				{ action: "Set", id: "two", thread: "a", state: "Doing" },
				ctx,
			);
			await ref.changeTodo(
				{ action: "Rename", id: "one", title: "Review" },
				ctx,
			);
			await assert.rejects(
				ref.changeTodo({ action: "Remove", id: "two" }, ctx),
			);
			await assert.rejects(
				ref.changeTodo({ ...add, id: "bad", thread: "missing" }, ctx),
			);
			await until(
				ref.todos,
				(r) =>
					r.length === 2 &&
					r[0]?.title === "Review" &&
					r[1]?.state === "Doing" &&
					r[1]?.title === "Check keyboard",
				within("scoped tasks", ctx),
			);
			await ref.changeTodo({ action: "Set", id: "one", state: "Done" }, ctx);
			await ref.changeTodo({ action: "Remove", thread: "a", id: "two" }, ctx);
			await until(
				ref.todos,
				(r) => r.length === 1 && r[0]?.state === "Done",
				within("complete", ctx),
			);
			assert.ok(ref.replyResolved);
			await assert.rejects(
				ref.replyResolved(
					{ id: "a", message: "No worker", request: "reply-test" },
					ctx,
				),
			);
			assert.ok(ref.threads);
			await until(
				ref.threads,
				(rows) => rows.length === 1 && rows[0]?.status === "Resolved",
				within("resolved", ctx),
			);
		});
		await k.holding(a, k.pi, other, async (ref, ctx) => {
			assert.ok(ref.threads);
			await until(
				ref.threads,
				(rows) => rows.length === 0,
				within("other board", ctx),
			);
			assert.ok(ref.configure && ref.config && ref.setArchived && ref.add);
			const first = await until(ref.config, () => true, ctx);
			await ref.configure({ ...first, guide: "Keep existing labels" }, ctx);
			await assert.rejects(ref.configure(first, ctx));
			const repository = {
				machine: "local",
				folder: "/project",
			} as NonNullable<typeof first.repository>;
			await ref.configure(
				{ ...first, revision: first.revision + 1, repository },
				ctx,
			);
			const linked = await until(
				ref.config,
				(c) => !!c.repository,
				within("linked", ctx),
			);
			assert.deepEqual(linked.repository, repository);
			await ref.configure({ ...first, revision: linked.revision }, ctx);
			await until(ref.config, (c) => !c.repository, within("unlinked", ctx));
			await ref.setArchived({ archived: true }, ctx);
			assert.ok(ref.changeTodo);
			await assert.rejects(
				ref.changeTodo({ action: "Add", id: "x", title: "Archived" }, ctx),
			);
			await assert.rejects(ref.add({ id: "archived", title: "Blocked" }, ctx));
			await ref.setArchived({ archived: false }, ctx);
			assert.ok(ref.enqueue);
			await ref.enqueue({ id: "a", request: "foreign" }, ctx);
			assert.ok(ref.runs);
			await until(
				ref.runs,
				(rows) => rows.length === 0,
				within("no cross-board admission", ctx),
			);
		});
		await k.holding(b, k.pi, board, async (ref, ctx) => {
			assert.equal(ref.resource, undefined);
			assert.equal(ref.workflowList, undefined);
			assert.equal(ref.workflowAction, undefined);
			assert.equal(ref.receiveWork, undefined);
			assert.equal(ref.pull, undefined);
			assert.equal(ref.pullPatch, undefined);
			assert.equal(ref.reviewTree, undefined);
			assert.equal(ref.coordinate, undefined);
			assert.equal(ref.editTask, undefined);
			assert.equal(ref.editLibrary, undefined);
			assert.equal(ref.changeTodo, undefined);
			assert.equal(ref.replyResolved, undefined);
			assert.equal(ref.configure, undefined);
			assert.equal(ref.background, undefined);
			assert.equal(ref.manage, undefined);
			assert.equal(ref.remoteThreads, undefined);
			assert.equal(ref.browse, undefined);
			assert.equal(ref.inbox, undefined);
			assert.equal(ref.permission, undefined);
			assert.equal(ref.exchange, undefined);
			assert.equal(ref.collect, undefined);
			assert.equal(ref.provision, undefined);
			assert.equal(ref.setArchived, undefined);
			assert.equal(ref.dispatch, undefined);
			assert.equal(ref.follow, undefined);
			assert.equal(ref.enqueue, undefined);
			assert.equal(ref.add, undefined);
			assert.equal(ref.setStatus, undefined);
			assert.ok(ref.threads);
			await until(
				ref.threads,
				(rows) => rows[0]?.title === "Audit" && rows[0].status === "Resolved",
				within("viewer", ctx),
			);
		});
	} finally {
		await k.close();
	}
});
