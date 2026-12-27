import assert from "node:assert/strict";
import { it, type TestContext } from "node:test";
import { poll } from "../src/ui/poll.ts";

function browser(t: TestContext) {
	const tab = Object.assign(new EventTarget(), { hidden: false });
	const network = new EventTarget();
	for (const [name, value] of Object.entries({
		document: tab,
		window: network,
	})) {
		const original = Object.getOwnPropertyDescriptor(globalThis, name);
		Object.defineProperty(globalThis, name, { configurable: true, value });
		t.after(() => {
			if (original) Object.defineProperty(globalThis, name, original);
			else Reflect.deleteProperty(globalThis, name);
		});
	}
	t.mock.timers.enable({ apis: ["setTimeout"] });
	return {
		async advance(ms: number) {
			t.mock.timers.tick(ms);
			await Promise.resolve();
		},
		online() {
			network.dispatchEvent(new Event("online"));
		},
		hidden(value: boolean) {
			tab.hidden = value;
			tab.dispatchEvent(new Event("visibilitychange"));
		},
	};
}

it("backs off on failure, refreshes on reconnect, and pauses hidden reads", async (t) => {
	const b = browser(t);
	let reads = 0;
	const seen: number[] = [];
	const stop = poll<number>(
		async () =>
			++reads < 3 ? { kind: "failed" } : { kind: "done", value: reads },
		(value) => {
			seen.push(value);
			return 100;
		},
	);
	await b.advance(0);
	await b.advance(1499);
	assert.equal(reads, 1);
	await b.advance(1);
	await b.advance(2999);
	assert.equal(reads, 2);
	b.online();
	await b.advance(0);
	assert.deepEqual(seen, [3]);
	b.hidden(true);
	await b.advance(10000);
	b.online();
	assert.equal(reads, 3);
	b.hidden(false);
	await b.advance(0);
	await b.advance(100);
	assert.deepEqual(seen, [3, 4, 5]);
	stop();
	b.online();
	await b.advance(20000);
	assert.equal(reads, 5);
});

it("does not overlap slow reads or publish results after cleanup", async (t) => {
	const b = browser(t);
	let reads = 0;
	const pending = Promise.withResolvers<{ kind: "done"; value: string }>();
	let published = false;
	const stop = poll(
		() => {
			reads++;
			return pending.promise;
		},
		() => {
			published = true;
			return 100;
		},
	);
	b.online();
	b.hidden(true);
	b.hidden(false);
	await b.advance(20000);
	assert.equal(reads, 1);
	stop();
	pending.resolve({ kind: "done", value: "late" });
	await b.advance(0);
	assert.equal(published, false);
});
