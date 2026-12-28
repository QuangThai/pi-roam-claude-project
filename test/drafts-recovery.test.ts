import test from "node:test";
import assert from "node:assert/strict";
import { readDraft, writeDraft } from "../src/ui/drafts.ts";

test("session draft expiry, discard, scoping and unavailable storage", () => {
	const original = Object.getOwnPropertyDescriptor(
		globalThis,
		"sessionStorage",
	);
	const values = new Map<string, string>();
	const storage = {
		getItem: (k: string) => values.get(k) ?? null,
		setItem: (k: string, v: string) => values.set(k, v),
		removeItem: (k: string) => values.delete(k),
	};
	try {
		Object.defineProperty(globalThis, "sessionStorage", {
			configurable: true,
			value: storage,
		});
		writeDraft("", "anonymous");
		assert.equal(values.size, 0);
		writeDraft("a", "draft");
		assert.equal(readDraft<string>("a", ""), "draft");
		assert.equal(readDraft<string>("b", ""), "");
		writeDraft("a", "");
		assert.equal(values.size, 0);
		writeDraft("a", { name: "Weekly review" });
		assert.deepEqual(readDraft("a", null), { name: "Weekly review" });
		writeDraft("a");
		assert.equal(values.size, 0);
		values.set(
			"old",
			JSON.stringify({ expires: Date.now() - 1, value: "old" }),
		);
		assert.equal(readDraft("old", null), null);
		assert.equal(values.has("old"), false);
		values.set("bad", "{");
		assert.equal(readDraft("bad", null), null);
		Object.defineProperty(globalThis, "sessionStorage", {
			configurable: true,
			get() {
				throw Error("blocked");
			},
		});
		writeDraft("x", "value");
		assert.equal(readDraft("x", null), null);
	} finally {
		if (original) Object.defineProperty(globalThis, "sessionStorage", original);
		else Reflect.deleteProperty(globalThis, "sessionStorage");
	}
});
