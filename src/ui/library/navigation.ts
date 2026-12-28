import { useEffect, useState } from "react";
import { projectPlugin } from "../../../plugin.ts";

export const ProjectsApp = projectPlugin.app("projects");
export const read = ["info", "children"] as const;
const railChanged = "quangthai.project.preferences";
export const projectRequested = "quangthai.project.open";
export function projectScope(workspace: string, person: string) {
	return `quangthai.project.last.${workspace}.${person}`;
}
export function readFlag(key: string) {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}
export function storeProject(key: string, value: string) {
	localStorage.setItem(key, value);
	window.dispatchEvent(new CustomEvent(railChanged, { detail: key }));
}
// A blocked storage write should not disable the disclosure for this view.
export function useProjectFolds(scope: string) {
	const [local, setLocal] = useState<Record<string, boolean>>({});
	return (name: string) => {
		const key = `${scope}.collapsed.${name}`;
		const collapsed = local[key] ?? readFlag(key) === "1";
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
export function useRailRefresh(scope: string) {
	const [, update] = useState(0);
	useEffect(() => {
		function sync(event: Event) {
			const key =
				event instanceof StorageEvent
					? event.key
					: (event as CustomEvent<string>).detail;
			if (!key || key.startsWith(scope)) update((n) => n + 1);
		}
		window.addEventListener(railChanged, sync);
		window.addEventListener("storage", sync);
		return () => {
			window.removeEventListener(railChanged, sync);
			window.removeEventListener("storage", sync);
		};
	}, [scope]);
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
