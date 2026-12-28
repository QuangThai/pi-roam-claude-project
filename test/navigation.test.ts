import assert from "node:assert/strict";
import { it } from "node:test";

it("reads a stored flag once until this or another tab changes it", async (t) => {
	const stored = new Map<string, string>();
	let reads = 0;
	const page = new EventTarget();
	const original = {
		window: Object.getOwnPropertyDescriptor(globalThis, "window"),
		localStorage: Object.getOwnPropertyDescriptor(globalThis, "localStorage"),
	};
	t.after(() => {
		for (const [name, value] of Object.entries(original))
			if (value) Object.defineProperty(globalThis, name, value);
			else Reflect.deleteProperty(globalThis, name);
	});
	Object.defineProperty(globalThis, "window", {
		value: page,
		configurable: true,
	});
	Object.defineProperty(globalThis, "localStorage", {
		configurable: true,
		value: {
			getItem(key: string) {
				reads++;
				return stored.get(key) ?? null;
			},
			setItem: (key: string, value: string) => stored.set(key, value),
		},
	});
	const { readFlag, storeProject } = await import(
		"../src/ui/library/navigation.ts"
	);
	for (let i = 0; i < 5; i++) assert.equal(readFlag("scope.pin.a"), null);
	assert.equal(reads, 1);
	storeProject("scope.pin.a", "1");
	assert.equal(readFlag("scope.pin.a"), "1");
	assert.equal(readFlag("scope.pin.a"), "1");
	assert.equal(reads, 2);
	stored.set("scope.pin.a", "0");
	page.dispatchEvent(
		Object.assign(new Event("storage"), { key: "scope.pin.a" }),
	);
	assert.equal(readFlag("scope.pin.a"), "0");
	assert.equal(reads, 3);
});
