import { run, port } from "./browser.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
assert.equal(port, "8917");
await run(async (p) => {
	const url = readFileSync(".review/atlas.url", "utf8").trim();
	assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
	await p.goto(url);
	const box = p.locator(".qp-frame [role=textbox]:visible").first(),
		rows = p.locator(".qp-item");
	const back = () => p.locator(".qp-worker-head button").first().click();
	const inspect = async (text) => {
		await box.waitFor();
		await p.waitForTimeout(500);
		assert.equal((await box.innerText()).trim(), text);
	};
	await inspect("");
	await box.fill("Coordinator draft");
	await rows.first().click();
	await inspect("");
	await box.fill("First draft");
	await rows.nth(1).click();
	await inspect("");
	await box.fill("Second draft");
	await rows.first().click();
	await inspect("First draft");
	await box.fill("");
	await back();
	await inspect("Coordinator draft");
	await box.fill("");
	await rows.nth(1).click();
	await inspect("Second draft");
	await box.fill("");
	await back();
	await inspect("");
	console.log("PASS coordinator and two worker drafts, no sends");
});
