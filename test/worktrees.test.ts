import assert from "node:assert/strict";
import { it } from "node:test";
import { locationTag } from "../src/core/library.ts";
import {
	cleanPath,
	overlap,
	overlappingHunks,
} from "../src/server/worktrees.ts";

it("matches Git paths on Windows and keeps POSIX case", () => {
	assert.equal(cleanPath("d:\\Repo Space\\"), "D:/Repo Space");
	assert.notEqual(cleanPath("/x/y"), cleanPath("/x/Y"));
});
it("compares full paths and finds changed base lines and insertions", () => {
	assert.deepEqual(overlap(["a/x", "b/x"], ["b/x"]), ["b/x"]);
	const h = (s: string) => `@@ -${s} +1,3 @@ function`;
	assert.ok(overlappingHunks(h("4,3"), h("6")));
	assert.ok(!overlappingHunks(h("4,3"), h("7")));
	assert.ok(overlappingHunks(h("5,0"), h("5,0")));
	assert.ok(!overlappingHunks(h("5,0"), h("5")));
	assert.ok(overlappingHunks(`${h("1")}\n${h("9,2")}`, h("10")));
	assert.ok(!overlappingHunks("Binary files differ", h("1")));
});
it("changing isolation invalidates an old dispatch or timer approval", () => {
	const loc = { machine: "here", folder: "/work" };
	assert.equal(locationTag(loc, false), JSON.stringify(["here", "/work"]));
	assert.notEqual(locationTag(loc, true), locationTag(loc, false));
});
