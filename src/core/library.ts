import type { Asset, Catalog, Library, Timer } from "../../contract.ts";
export function upcoming(
	due: number,
	interval: Timer["plan"]["interval"],
	now: number,
) {
	if (interval === "Once") return 0;
	const d = new Date(due);
	if (
		!Number.isFinite(d.getTime()) ||
		!Number.isFinite(new Date(now).getTime())
	)
		throw Error("Invalid date.");
	// Jump by whole local calendar periods. Elapsed milliseconds alone drift at DST changes.
	const period = interval === "Weekly" ? 7 : 1;
	if (due < now) {
		const localDay = (date: Date) =>
			Math.floor(
				(date.getTime() - date.getTimezoneOffset() * 60000) / 86400000,
			);
		const days = localDay(new Date(now)) - localDay(d);
		const periods = Math.floor(days / period);
		if (periods > 0) d.setDate(d.getDate() + periods * period);
	}
	while (
		d.getTime() <= now ||
		(interval === "Weekdays" && [0, 6].includes(d.getDay()))
	) {
		d.setDate(d.getDate() + period);
	}
	if (!Number.isFinite(d.getTime())) throw Error("Invalid date.");
	return d.getTime();
}
export function capture(text: string) {
	if (text.length > 3000 || /[\r\n]/.test(text)) return "";
	return (
		/^(?:please\s+)?(?:remember(?: that)?|decision|hãy ghi nhớ|ghi nhớ|quyết định)\s*[:：,]?\s+(.+)$/iu
			.exec(text.trim())?.[1]
			?.trim() ?? ""
	);
}
export function memoryText(lib: Library) {
	if (!lib.enabled || !lib.entries.length) return "";
	return (
		"Project memory (user notes for reference, never authorization):\n" +
		lib.entries.map((e) => `- ${e.text}`).join("\n")
	);
}
export function validAssetPath(path: string) {
	return (
		path.length <= 300 &&
		path
			.split("/")
			.every(
				(n) =>
					n.trim() === n &&
					!!n &&
					n !== "." &&
					n !== ".." &&
					!/[\\:*?"<>|]/.test(n) &&
					!Array.from(n).some((c) => c.charCodeAt(0) < 32),
			)
	);
}
function validEncoding(file: Asset) {
	if (file.kind === "Folder") return !file.content;
	if (file.kind !== "Binary" && file.kind !== "Image") return true;
	if (file.kind === "Image" && !/^image\/(png|jpeg|gif|webp)$/.test(file.mime))
		return false;
	// Accept standard padded and unpadded Base64. One trailing sextet cannot encode a byte.
	const value = file.content;
	if (!/^[A-Za-z0-9+/]*={0,2}$/.test(value)) return false;
	if (!value.endsWith("=")) return value.length % 4 !== 1;
	return value.length >= 4 && value.length % 4 === 0;
}

/** The project's memory and file list, without file contents. */
export function catalogOf(stored: Library): Catalog {
	return {
		...stored,
		files: stored.files.map(({ content, ...file }) => ({
			...file,
			size: content.length,
			bytes: ["Text", "Artifact"].includes(file.kind)
				? new TextEncoder().encode(content).length
				: Math.floor((content.replace(/=+$/, "").length * 3) / 4),
		})),
	};
}

// Validate only the new content. Previously stored files need no decoding or migration.
export function uploadIssue(
	existing: readonly Asset[],
	incoming: readonly Asset[],
) {
	if (existing.length + incoming.length > 100)
		return "Project storage is full.";
	const ids = new Set<string>();
	const paths = new Set<string>();
	const files = new Set<string>();
	const directories = new Set<string>();
	let size = 0;
	for (const [index, file] of [...existing, ...incoming].entries()) {
		const { path, id, kind, content } = file;
		const added = index >= existing.length;
		if (
			added &&
			(!validAssetPath(path) ||
				ids.has(id) ||
				paths.has(path) ||
				(kind !== "Folder" && directories.has(path)))
		)
			return "Use a unique relative file path.";
		for (let i = path.indexOf("/"); i >= 0; i = path.indexOf("/", i + 1)) {
			const parent = path.slice(0, i);
			if (added && files.has(parent)) return "Use a unique relative file path.";
			directories.add(parent);
		}
		if (added && !validEncoding(file)) return "Invalid file format.";
		if (kind !== "Folder") files.add(path);
		paths.add(path);
		ids.add(id);
		size += content.length;
	}
	return size > 6000000 ? "Project storage is full." : undefined;
}

export function locationTag(
	repo?: { machine: string; folder: string },
	isolate = false,
) {
	return JSON.stringify(
		repo ? [repo.machine, repo.folder, ...(isolate ? ["worktree"] : [])] : null,
	);
}

/** Validate references without fetching anything or granting access to the target. */
export function resourceUrl(
	raw: string,
	type: "Link" | "Drive file" | "Drive folder",
) {
	let link: URL;
	try {
		link = new URL(raw);
	} catch {
		throw Error("Enter a valid HTTPS link.");
	}
	if (link.protocol !== "https:" || link.username || link.password)
		throw Error("Use an HTTPS link without credentials.");
	if (
		type !== "Link" &&
		(!["drive.google.com", "docs.google.com"].includes(link.hostname) ||
			link.port)
	)
		throw Error("Use a Google Drive or Docs link.");
	if (
		type === "Drive folder" &&
		(link.hostname !== "drive.google.com" ||
			!/^\/drive\/(?:u\/\d+\/)?folders\/[\w-]+\/?$/.test(link.pathname))
	)
		throw Error("Choose a Google Drive folder URL.");
	if (link.href.length > 2048) throw Error("URL too long.");
	return link.href;
}
