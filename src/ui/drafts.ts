// Keep private edits in this browser tab. Never store credentials or file contents.
export function readDraft<T>(key: string, fallback: T): T {
	if (!key) return fallback;
	try {
		const raw = sessionStorage.getItem(key);
		if (raw) {
			const saved = JSON.parse(raw);
			if (saved?.expires > Date.now()) return saved.value ?? fallback;
			sessionStorage.removeItem(key);
		}
	} catch {}
	return fallback;
}
export function writeDraft(key: string, value?: unknown) {
	if (!key) return;
	try {
		if (value === undefined || value === "") sessionStorage.removeItem(key);
		else
			sessionStorage.setItem(
				key,
				JSON.stringify({ value, expires: Date.now() + 86400000 }),
			);
	} catch {
		/* Editing remains available when browser storage is blocked. */
	}
}
