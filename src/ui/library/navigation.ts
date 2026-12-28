import { useEffect, useMemo, useState } from "react";
import { projectPlugin } from "../../../plugin.ts";

export const ProjectsApp = projectPlugin.app("projects");
export const read = ["info", "children"] as const;
const railChanged = "quangthai.project.preferences";
export const projectRequested = "quangthai.project.open";
export function projectScope(workspace: string, person: string) {
	return `quangthai.project.last.${workspace}.${person}`;
}
// Every project card and rail row reads several flags on each render. Keep them in memory. The rail and the board can
// be separate bundles, so a write is announced on the window, and another tab's write arrives as a storage event.
const flags = new Map<string, string | null>();
if (typeof window !== "undefined") {
	window.addEventListener(railChanged, (event) => {
		flags.delete((event as CustomEvent<string>).detail);
	});
	window.addEventListener("storage", (event) => {
		if (event.key) flags.delete(event.key);
		else flags.clear();
	});
}
export function readFlag(key: string) {
	const known = flags.get(key);
	if (known !== undefined) return known;
	try {
		const value = localStorage.getItem(key);
		flags.set(key, value);
		return value;
	} catch {
		return null;
	}
}
export function storeProject(key: string, value: string) {
	localStorage.setItem(key, value);
	window.dispatchEvent(new CustomEvent(railChanged, { detail: key }));
}
// A blocked storage write should not disable the disclosure for this view.
export function useProjectFolds(scope: string, sidebar = false) {
	const revision = useRailRefresh(scope, sidebar ? "sidebar" : "groups");
	const flags = useMemo(() => {
		const values = new Map<string, boolean>();
		for (const name of sidebar
			? ["sidebar"]
			: ["Pinned", "Projects", "Archived"]) {
			const key = `${scope}.collapsed.${name}`;
			values.set(key, readFlag(key) === "1");
		}
		return { values, revision };
	}, [scope, sidebar, revision]);
	const [local, setLocal] = useState<Record<string, boolean>>({});
	return (name: string) => {
		const key = `${scope}.collapsed.${name}`;
		const collapsed = local[key] ?? flags.values.get(key) ?? false;
		return {
			collapsed,
			toggle() {
				if (!(key in local)) {
					try {
						storeProject(key, collapsed ? "0" : "1");
						return;
					} catch {}
				}
				setLocal((old) => ({ ...old, [key]: !collapsed }));
			},
		};
	};
}
export function useRailRefresh(
	scope: string,
	target?: "header" | "groups" | "sidebar" | { thing: string },
) {
	const [version, update] = useState(0);
	const filter = typeof target === "object" ? target.thing : target;
	useEffect(() => {
		function sync(event: Event) {
			const key =
				event instanceof StorageEvent
					? event.key
					: (event as CustomEvent<string>).detail;
			if (key) {
				if (!key.startsWith(`${scope}.`)) return;
				const field = key.slice(scope.length + 1);
				if (filter === "groups") {
					if (!field.startsWith("collapsed.") || field === "collapsed.sidebar")
						return;
				} else if (filter === "sidebar") {
					if (field !== "collapsed.sidebar") return;
				} else if (filter === "header") {
					if (!field.startsWith("pin.")) return;
				} else if (filter) {
					if (field !== `pin.${filter}` && field !== `unread.${filter}`) return;
				} else if (field.startsWith("collapsed.")) return;
			}
			update((n) => n + 1);
		}
		window.addEventListener(railChanged, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(railChanged, sync);
			window.removeEventListener("storage", sync);
		};
	}, [scope, filter]);
	return version;
}
export function requestProject(thing: string, target: string) {
	const event = new CustomEvent(projectRequested, {
		detail: { thing, target },
		cancelable: true,
	});
	if (!window.dispatchEvent(event)) return true;
	sessionStorage.setItem(`qp.open.${thing}`, target);
	return false;
}
export const openLibrary = "quangthai.project.open-library";
export function browse(pins = false) {
	window.dispatchEvent(new CustomEvent(openLibrary, { detail: pins }));
}
