import {
	defineFacet,
	forbidden,
	invalid,
	type Static,
	until,
	Workspace,
} from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { thingServer } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { serveBackground } from "./src/server/background.ts";
import { Board, type resources } from "./contract.ts";
import { validAssetPath } from "./src/core/library.ts";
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
} from "./src/server/storage.ts";
import { checkedUrl } from "./src/server/validation.ts";
import { projectContext } from "./src/server/context.ts";
import { repositoryMethods } from "./src/server/repositories.ts";
import { threadMethods } from "./src/server/threads.ts";
import { coordinatorMethods } from "./src/server/coordinator.ts";
import { delegationMethods } from "./src/server/delegation.ts";
import { projectMethods } from "./src/server/project.ts";
import { libraryMethods } from "./src/server/library.ts";

export default defineFacet((host) => {
	// Shared across all callers served by this server facet. No caller can supply a session id.
	serveBackground(host);
	const creating = new Set<string>();
	// The queue pump and the background collector can observe the same reservation before Git verification completes.
	const sending = new Map<string, string>();
	thingServer(host, Board, {
		making: async ({ thing, input, workspace }, ctx) => {
			const places = [...new Set(input.places ?? [])];
			const documents = [
				...new Set([
					...(input.documents ?? []),
					...(input.document ? [input.document] : []),
				]),
			];
			const drive = input.driveFolders ?? [];
			if (places.length + documents.length + drive.length > 100)
				throw invalid("args", "Choose up to 100 references.");
			for (const target of places) {
				const place = await ctx.get(Workspace, { workspace: target });
				const info = await until(place.info, () => true, ctx);
				if (
					!info.present ||
					info.parent !== workspace ||
					!(info.kind === Project.name || info.kind === SessionWorkspace.name)
				)
					throw forbidden(
						"Choose an accessible chat or Coding project in this workspace.",
					);
			}
			const folders: Static<typeof resources> = [];
			for (const entry of drive) {
				if (!entry.title.trim()) throw invalid("args", "Enter a folder name.");
				const url = checkedUrl(entry.url, "Drive folder");
				if (!folders.some((item) => item.url === url))
					folders.push({
						id: crypto.randomUUID(),
						title: entry.title.trim(),
						url,
						type: "Drive folder",
						pinned: false,
						created: Date.now(),
					});
			}

			if (input.files?.length) {
				const files = input.files;
				if (
					files.length > 100 ||
					files.reduce((n, f) => n + f.content.length, 0) > 6000000 ||
					new Set(files.map((f) => f.id)).size !== files.length ||
					new Set(files.map((f) => f.path)).size !== files.length ||
					files.some(
						(f) =>
							!validAssetPath(f.path) ||
							f.kind === "Folder" ||
							files.some((other) => other.path.startsWith(`${f.path}/`)) ||
							(f.kind === "Image" &&
								!/^image\/(png|jpeg|gif|webp)$/.test(f.mime)) ||
							(["Binary", "Image"].includes(f.kind) &&
								!/^[A-Za-z0-9+/]*={0,2}$/.test(f.content)),
					)
				)
					throw invalid(
						"args",
						"Check file types, unique paths and storage limits.",
					);
				await storage.start(
					thing,
					{
						enabled: true,
						auto: true,
						entries: [],
						files: files.map((f) => ({ ...f, at: Date.now() })),
					},
					ctx,
				);
			}
			if (input.goal || input.icon !== undefined || input.repository)
				await preferences.start(
					thing,
					{
						revision: 1,
						alerts: true,
						guide: "",
						notes: "",
						limit: 2,
						coordinator: null,
						worker: null,
						goal: input.goal?.trim() ?? "",
						icon: input.icon ?? 0,
						...(input.repository ? { repository: input.repository } : {}),
					},
					ctx,
				);
			if (documents.length)
				await materials.start(
					thing,
					documents.map((id) => ({ thing: id, state: "Linked" as const })),
					ctx,
				);
			if (places.length) await projects.start(thing, places, ctx);
			if (folders.length) await sources.start(thing, folders, ctx);
		},
		values: [
			letters,
			trust,
			projects,
			archive,
			origins,
			checkouts,
			prLinks,
			items,
			checklist,
			preferences,
			sessions,
			attempts,
			storage,
			clocks,
			flows,
			workPlans,
			materials,
			sources,
		],
		implement: (args) => {
			const context = projectContext(args, creating, sending);
			return {
				...repositoryMethods(context),
				...threadMethods(context),
				...coordinatorMethods(context),
				...delegationMethods(context),
				...projectMethods(context),
				...libraryMethods(context),
			};
		},
	});
});
