import assert from "node:assert/strict";
import { it } from "node:test";
import {
	capture,
	resourceUrl,
	memoryText,
	upcoming,
	validAssetPath,
} from "../src/core/library.ts";

it("skips missed occurrences and retains local wall time", () => {
	const fri = new Date(2026, 11, 25, 9).getTime(),
		mon = new Date(2026, 11, 28, 9).getTime();
	assert.equal(upcoming(fri, "Once", fri), 0);
	assert.equal(upcoming(fri, "Weekdays", fri), mon);
	assert.equal(upcoming(fri, "Daily", mon - 1), mon);
	assert.equal(upcoming(fri, "Weekly", mon), new Date(2027, 0, 1, 9).getTime());
});
it("captures explicit single-line notes and respects disabled memory", () => {
	assert.equal(capture("Remember that A"), "A");
	assert.equal(capture("Ghi nhớ: B"), "B");
	assert.equal(capture("Decision: C"), "C");
	assert.equal(capture("What do you remember about D?"), "");
	assert.equal(capture("Remember x\nDecision: y"), "");
	assert.equal(
		memoryText({
			enabled: false,
			auto: true,
			entries: [{ id: "a", text: "Hidden", at: 1, source: "Manual" }],
			files: [],
		}),
		"",
	);
});
it("allows nested paths without traversal or device prefixes", () => {
	for (const path of ["../x", "/a", "b/./c", "a//b", "C:/bad", "a\\b"])
		assert.equal(validAssetPath(path), false);
	assert.ok(validAssetPath("Design/Brief.md"));
});

it("validates a Drive folder before attaching a project reference", () => {
	for (const url of [
		"http://drive.google.com/drive/folders/demo",
		"https://docs.google.com/drive/folders/demo",
		"https://drive.google.com.evil.test/drive/folders/demo",
		"https://name@drive.google.com/drive/folders/demo",
		"https://drive.google.com/drive/folders/",
		"https://drive.google.com/file/d/demo/view",
	])
		assert.throws(() => resourceUrl(url, "Drive folder"));
	const url = "https://drive.google.com/drive/u/0/folders/demo_1-2?usp=sharing";
	assert.equal(resourceUrl(url, "Drive folder"), url);
});
