import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import {
	ArchiveIcon,
	appView,
	FolderIcon,
	pageHold,
	thingPage,
} from "@earendil-works/pi-roam/v1/web";
import {
	CodingRailRows,
	CodingRailSections,
} from "@earendil-works/pi-roam/v1/web/coding";
import { Board, boardView } from "./contract.ts";
import { messages, projectPlugin } from "./plugin.ts";
import { CoordinatorRail, projectRow } from "./src/ui/rail.tsx";
import { LibraryHost, ProjectsPage } from "./src/ui/library/projects.tsx";
import { ProjectsApp } from "./src/ui/library/navigation.ts";
import type { Props } from "./src/ui/board-types.ts";
import { ProjectBoard } from "./src/ui/project-board.tsx";

// Preserve the cascade across the board, workspace and shared controls.
import "./src/ui/styles/board.css";
import "./src/ui/styles/workspace.css";
import "./src/ui/styles/library.css";
import "./src/ui/styles/controls.css";

export default defineFacet((_host, self) => {
	pageHold(self, LibraryHost);
	appView(self, {
		id: ProjectsApp,
		title: messages.message("projects"),
		icon: ArchiveIcon,
		component: ProjectsPage,
	});
	self.contribute(CodingRailRows, [projectRow]);
	self.contribute(CodingRailSections, [
		{
			slot: "header",
			part: projectPlugin.id("coordinator"),
			order: 3,
			component: CoordinatorRail,
		},
	]);
	thingPage(self, Board, {
		title: messages.message("kind"),
		icon: FolderIcon,
		views: [
			{
				id: boardView,
				title: messages.message("view"),
				area: "main",
				component: (props: Props) => (
					<ProjectBoard key={props.thing} {...props} />
				),
				read: [
					"resources",
					"library",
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
			},
		],
	});
	self.contribute(Translations, messages.translations);
});
