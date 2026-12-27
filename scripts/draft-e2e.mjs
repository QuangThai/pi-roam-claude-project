import { run, port } from "./browser.mjs";
import assert from "node:assert/strict";
assert.equal(port, "8917");
await run(async (p) => {
	const click = (name) =>
		p.getByRole("button", { name, exact: true }).first().click();
	await click("New Coordinator project");
	const dlg = p.locator(".qp-sheet");
	await click("Search projects");
	await p.getByPlaceholder("Search projects").fill("Release");
	assert.equal(
		await dlg
			.locator(".qp-project-search")
			.evaluate((e) => parseFloat(getComputedStyle(e).borderWidth)),
		0,
	);
	await click("New project");
	const name = p.getByLabel("Project name", { exact: true });
	const goal = p.getByPlaceholder("Describe the project goal");
	await name.fill("Unsaved demo");
	await goal.fill("Retain this draft");
	await click("Add project context");
	await dlg
		.locator("input[type=file]")
		.first()
		.setInputFiles({
			name: "brief.txt",
			mimeType: "text/plain",
			buffer: Buffer.from("Sample"),
		});
	await dlg.getByText("brief.txt", { exact: false }).first().waitFor();
	for (const width of [390, 320, 1100, 1280]) {
		await p.setViewportSize({ width, height: 844 });
		await p.waitForTimeout(350);
		assert.ok(await dlg.isVisible());
		assert.equal(await name.inputValue(), "Unsaved demo");
		assert.equal(await goal.inputValue(), "Retain this draft");
		assert.ok(
			await dlg.getByText("brief.txt", { exact: false }).first().isVisible(),
		);
		assert.ok(await dlg.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
	}
	await click("Cancel");
	await click("New project");
	assert.equal(await name.inputValue(), "");
	assert.equal(await goal.inputValue(), "");
	assert.equal(await dlg.getByText("brief.txt", { exact: false }).count(), 0);
	console.log("PASS draft and attachment retention, cancel clears all");
});
