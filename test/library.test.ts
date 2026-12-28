import assert from "node:assert/strict";
import { it } from "node:test";
import {
	capture,
	catalogOf,
	resourceUrl,
	memoryText,
	upcoming,
	validAssetPath,
	uploadIssue,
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
it("lists files without their contents and keeps the original size", () => {
	const file = { pinned: false, at: 1, mime: "" };
	const listed = catalogOf({
		enabled: true,
		auto: true,
		entries: [],
		files: [
			{ ...file, id: "t", path: "a.md", kind: "Text", content: "Chào" },
			{ ...file, id: "b", path: "a.bin", kind: "Binary", content: "AAE=" },
			{ ...file, id: "d", path: "docs", kind: "Folder", content: "" },
		],
	});
	assert.deepEqual(
		listed.files.map((f) => [f.size, f.bytes, "content" in f]),
		[
			[4, 5, false],
			[4, 2, false],
			[0, 0, false],
		],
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

const asset = (
	path: string,
	content = "",
	kind: "Text" | "Folder" | "Image" | "Binary" = "Text",
) => ({ id: path, path, content, kind, mime: "", at: 0, pinned: false });

it("checks ancestor paths in both upload orders and accepts explicit folders", () => {
	const nested = asset("docs/a/notes.md"),
		parent = asset("docs"),
		folder = asset("docs", "", "Folder");
	for (const pair of [
		[nested, parent],
		[parent, nested],
		[nested, nested],
		[nested, { ...parent, path: "other", id: nested.id }],
	]) {
		assert.match(uploadIssue([], pair) ?? "", /unique/);
		assert.match(uploadIssue(pair.slice(0, 1), pair.slice(1)) ?? "", /unique/);
	}
	assert.equal(uploadIssue([nested], [folder]), undefined);
	assert.equal(uploadIssue([folder], [nested]), undefined);
});
it("rejects malformed uploads without blocking valid files in an older project", () => {
	for (const content of [
		"a",
		"a=",
		"a==",
		"==",
		"x=== ",
		"ab==cd",
		"aa= ",
		"abcd=",
	]) {
		const file = asset("invalid", content, "Binary");
		assert.match(uploadIssue([], [file]) ?? "", /format/);
		assert.equal(uploadIssue([file], [asset("notes")]), undefined);
	}
	for (const content of ["", "YQ", "YQ==", "YWI", "YWI=", "YWJj"])
		assert.equal(uploadIssue([], [asset("ok", content, "Binary")]), undefined);
	assert.match(
		uploadIssue([], [asset("image", "YQ==", "Image")]) ?? "",
		/format/,
	);
});
it("enforces total storage across existing files and new uploads", () => {
	const files = Array.from({ length: 100 }, (_, i) =>
		asset(String(i), "x".repeat(60000)),
	);
	assert.equal(uploadIssue([], files), undefined);
	assert.match(uploadIssue(files, [asset("extra")]) ?? "", /full/);
	assert.match(
		uploadIssue(files.slice(1), [asset("extra", "a".repeat(60001))]) ?? "",
		/full/,
	);
});

it("skips decades of missed periods and keeps the scheduled local time", () => {
	const start = new Date(1980, 0, 7, 9, 30).getTime();
	const monday = new Date(2026, 11, 28, 9, 30).getTime();
	assert.equal(upcoming(start, "Daily", monday - 1), monday);
	assert.equal(
		upcoming(start, "Weekly", monday),
		new Date(2027, 0, 4, 9, 30).getTime(),
	);
	assert.equal(
		upcoming(start, "Weekdays", new Date(2026, 11, 25, 10).getTime()),
		monday,
	);
	assert.equal(upcoming(monday, "Weekly", monday - 1), monday);
	assert.throws(() => upcoming(start, "Daily", Infinity), /Invalid date/);
});
