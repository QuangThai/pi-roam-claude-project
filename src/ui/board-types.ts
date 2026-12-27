import type { ThingViewProps } from "@earendil-works/pi-roam/v1/web";
import type { Board } from "../../contract.ts";

export type Props = ThingViewProps<
	typeof Board,
	[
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
	]
>;
export const none = [] as const;
export const activity = ["activity"] as const;

export const projectDate = (n: number) =>
	new Date(n).toLocaleString("en", {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
