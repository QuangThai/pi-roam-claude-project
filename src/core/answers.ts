// AgentConversation.entries returns the selected window oldest first, including for descending queries.
export function latestAnswer(items: readonly unknown[]): string {
	for (const entry of [...items].reverse()) {
		if (
			!entry ||
			typeof entry !== "object" ||
			!("model" in entry) ||
			!Array.isArray(entry.model)
		)
			continue;
		for (const message of [...entry.model].reverse()) {
			if (message?.role !== "assistant" || !Array.isArray(message.content))
				continue;
			const lines: string[] = [];
			for (const part of message.content)
				if (part?.type === "text" && typeof part.text === "string")
					lines.push(part.text);
			if (lines.length) return lines.join("\n");
		}
	}
	return "";
}
export function proposals(items: readonly unknown[]) {
	return [
		...new Set(
			latestAnswer(items)
				.split(/\r?\n/)
				.filter((s) => /^TASK:/.test(s))
				.map((s) => s.slice(5).trim())
				.filter((s) => s.length > 0 && s.length <= 240),
		),
	];
}

export function routing(items: readonly unknown[]) {
	const routes = latestAnswer(items)
		.split(/\r?\n/)
		.filter((s) => s.startsWith("ROUTE:"));
	if (!routes.length) return null;
	const fields = routes[0]?.match(/^ROUTE:\s*([^|]+)\|(.{1,4000})$/);
	if (
		routes.length !== 1 ||
		!fields ||
		!fields[1]?.trim() ||
		!fields[2]?.trim() ||
		proposals(items).length
	)
		return "ambiguous";
	return { title: fields[1].trim(), message: fields[2].trim() };
}

// Workspace names are shorter than assignments. Never truncate the worker input.
export function sessionName(title: string) {
	return title.length <= 200
		? title
		: `${title
				.slice(0, 197)
				.replace(/[\uD800-\uDBFF]$/, "")
				.trimEnd()}...`;
}

export function projectRequest(text: string) {
	const parts = /^PROJECT:\s*([^|\n]+)\|\s*([^\n]+)$/i.exec(text.trim());
	return parts?.[1]?.trim() && parts[2]?.trim()
		? { name: parts[1].trim(), body: parts[2].trim() }
		: null;
}
export function exchangeAnswer(items: readonly unknown[], token: string) {
	let matched = false;
	for (const row of items) {
		if (
			!row ||
			typeof row !== "object" ||
			!("model" in row) ||
			!Array.isArray(row.model)
		)
			continue;
		for (const m of row.model) {
			if (m?.role === "user") {
				if (matched) return "";
				matched = Array.isArray(m.content)
					? m.content.some((p: { text?: string }) => p?.text?.includes(token))
					: typeof m.content === "string" && m.content.includes(token);
			} else if (matched && m?.role === "assistant" && m.stopReason === "stop")
				return latestAnswer([{ model: [m] }]);
		}
	}
	return "";
}

/** Only slash-separated paths below the selected checkout. */
export function repositoryPath(path: string) {
	if (!path) return true;
	return path
		.split("/")
		.every(
			(name) =>
				name.length > 0 &&
				name.length <= 255 &&
				!Array.from(name).some((c) => c.charCodeAt(0) < 32) &&
				!/[\\:*?"<>|]/.test(name) &&
				!/[. ]$/.test(name) &&
				!/^(?:\.git|\.ssh|\.aws|\.gnupg|\.env(?:\..*)?|\.npmrc|\.netrc|\.pypirc|credentials(?:\..*)?|id_(?:rsa|ed25519|ecdsa)|(?:con|nul|aux|prn|com[0-9]|lpt[0-9])(?:\..*)?|.*\.(?:key|p12|pfx|pem))$/i.test(
					name,
				),
		);
}

export function needsReply(report: string) {
	// "Blocked: none" is a finished report, not a question.
	return /^(?:BLOCKED|WAITING):(?![ \t]*(?:none|no|nothing|n\/a)[ \t.]*$)/im.test(
		report,
	);
}
