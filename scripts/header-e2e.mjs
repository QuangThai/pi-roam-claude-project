import { run, port, projectAction } from "./browser.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
assert.equal(port, "8917");
const url = readFileSync(".review/atlas.url", "utf8").trim();
assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
await run(async (p) => {
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	await p.goto(url);
	const row = p.locator(".qt-rail");
	const title = p.locator('[data-title-bar-slot="title"]');
	const crumb = title.locator(".qp-path");
	const button = (name) => p.getByRole("button", { name, exact: true }).first();
	await crumb.waitFor();
	const name = await crumb.locator("span[title]").innerText();
	const check = async () => {
		const end = await p.locator('[data-title-bar-slot="end"]').boundingBox();
		const r = await title.boundingBox();
		assert.ok(r && end && r.width > 0 && r.x + r.width <= end.x + 1);
		assert.ok((await title.innerText()).includes(name));
	};
	await check();
	await crumb.getByRole("button").click();
	await p.locator(".qp-library .qp-dismiss").click();
	await projectAction(p, "Pin");
	await button("Pinned projects").waitFor();
	await p.mouse.move(600, 400);
	for (const icon of await row.locator("button svg").all()) {
		assert.equal(await icon.evaluate((e) => getComputedStyle(e).opacity), "1");
		const r = await icon.boundingBox();
		console.log("rail icon", r.width, r.height);
		assert.ok(r.width >= 15 && r.width === r.height);
	}
	await projectAction(p, "Unpin");
	console.log("PASS breadcrumb and pinned controls");
	await p
		.getByRole("button", { name: /Collapse sidebar|Hide sidebar/ })
		.first()
		.click();
	await crumb.waitFor({ state: "hidden" });
	await p.waitForTimeout(450);
	await check();
	console.log("PASS collapsed title");
	await p
		.getByRole("button", {
			name: /Expand sidebar|Show sidebar|Projects and sessions/,
		})
		.first()
		.click();
	await crumb.waitFor();
	await p.evaluate(() => (document.body.style.zoom = "125%"));
	await p.waitForTimeout(450);
	await check();
	console.log("PASS reopened and zoom");
	await p.evaluate(() => (document.body.style.zoom = ""));
	await p.setViewportSize({ width: 390, height: 844 });
	await crumb.waitFor({ state: "hidden" });
	await check();
	if (await button("Close overview").isVisible())
		await button("Close overview").click();
	await projectAction(p, "Project messages");
	await button("Close project panel").click();
	await projectAction(p,"Project messages");await p.getByRole("button",{name:"Workflows",exact:true}).click();
	await button("New workflow").waitFor();
	await button("Close project panel").click();
	assert.deepEqual(errors, []);
	console.log("PASS mobile and menu actions");
});
