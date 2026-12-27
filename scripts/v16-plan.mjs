import { run, port } from "./browser.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
assert.equal(port, "8917");
const phase = process.argv[2],
	marker = ".review/v16/pending.url";
await run(async (p) => {
	const click = (name) =>
		p.getByRole("button", { name, exact: true }).first().click();
	await p.emulateMedia({ colorScheme: "dark" });
	if (phase === "before" && !existsSync(marker)) {
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name")
			.fill("Cedar conversation " + Date.now().toString().slice(-5));
		await click("Create project");
		await click("Start coordinator");
		await click("Project settings");
		await click("Advanced");
		await click("Save settings");
		await p.locator(".qp-settings").waitFor({ state: "hidden" });
		const box = p.locator(".qp-main [role=textbox]").first();
		await box.fill("Review only Harbor");
		await box.press("Enter");
		await p
			.locator("button").filter({hasText:"Approve and start"}).first()
			.waitFor({ state: "attached", timeout: 20000 });
		writeFileSync(marker, p.url());
	} else {
		const url = readFileSync(marker, "utf8");
		assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
		await p.goto(url);
	}
	for (const [width, height] of [
		[1280, 800],
		[390, 844],
	]) {
		await p.setViewportSize({ width, height });
		const close = p.getByRole("button", { name: "Close overview" });
		if (width === 390 && (await close.isVisible())) await close.click();
		await p
			.locator("button").filter({hasText:"Approve and start"}).first()
			.waitFor({ state: "attached", timeout: 20000 });
		if (phase === "after") {
			await p.locator(".qp-main .qp-review-answer").waitFor();
			assert.equal(
				await p.getByRole("button", { name: "Approve and start" }).count(),
				1,
			);
		}
		await p.mouse.move(0, 0);
		await p.waitForTimeout(500);
		await p.screenshot({
			path: ".review/v16/pending-" + phase + width + ".png",
		});
	}
});
