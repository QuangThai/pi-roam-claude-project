import { useState } from "react";
import { readDraft, writeDraft } from "./drafts.ts";

/**
 * State that survives closing its panel and reloading the tab, until it is saved or cleared. `fallback` is the empty
 * value: setting it removes the stored draft. The key may arrive later, once the signed-in person is known.
 */
export function useDraft<T>(key: string, fallback: T) {
	const [state, setState] = useState(() => ({
		key,
		value: readDraft(key, fallback),
	}));
	let current = state;
	if (state.key !== key) {
		current = {
			key,
			value:
				!state.key && state.value !== fallback
					? state.value
					: readDraft(key, fallback),
		};
		setState(current);
	}
	function set(value: T) {
		setState({ key, value });
		writeDraft(key, value === fallback ? undefined : (value ?? undefined));
	}
	return [current.value, set] as const;
}
