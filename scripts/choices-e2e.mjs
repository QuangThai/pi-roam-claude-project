import {projectAction} from "./browser.mjs"
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { run, port, pickOption } from "./browser.mjs";
assert.equal(port, "8917");
const before = process.argv.includes("--baseline");
const state = ".review/choices-project.txt";
await run(async (p, shot) => {
	const click = (name) =>
		p.getByRole("button", { name, exact: true }).first().click();
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	if (before || !process.argv.includes("--reuse")) {
		await click("New Coordinator project");
		await click("New project");
		await p.getByLabel("Project name").fill("Cedar · Release review");
		await click("Create project");
		await click("Start coordinator");
		await p.locator(".qp-main .qp-frame [role=textbox]").first().waitFor();
		writeFileSync(state, p.url());
	} else {
		const url = readFileSync(state, "utf8");
		assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
		await p.goto(url);
		await p.locator(".qp-main .qp-frame [role=textbox]").first().waitFor();
	}
	await projectAction(p,"Project messages");
	const action = p.getByLabel("Project action", { exact: true });
	const destination = p.getByLabel("Destination project");
	await action.waitFor();
	const prefix = "live/menu-" + (before ? "before" : "after");
	for (const [w, h] of [
		[1280, 800],
		[390, 844],
	]) {
		await p.setViewportSize({ width: w, height: h });
		const close = p.locator('aside button[aria-label="Close overview"]');
		if (w === 390 && (await close.isVisible())) await close.click();
		await action.waitFor();
		await shot(prefix + w, w, h);
		if (before) continue;
		await action.click();
		await p.getByRole("option", { name: "Message", exact: true }).waitFor();
		await shot("live/menu-open" + w, w, h);
		await p.keyboard.press("ArrowDown");
		await p.keyboard.press("Enter");
		await p.getByRole("listbox").waitFor({ state: "hidden", timeout: 3500 });
		assert.equal(await action.innerText(), "Hand off");
		await action.click();
		await p.locator('[role="option"]:focus').waitFor({ timeout: 2500 });
		await p.keyboard.press("Escape");
		await p.getByRole("listbox").waitFor({ state: "hidden", timeout: 3500 });
		assert.equal(await action.innerText(), "Hand off");
		await pickOption(action, "Message");
		await destination.click();
		const list = p.getByRole("listbox");
		await list.waitFor();
		const box = await list.boundingBox();
		assert.ok(
			box.x >= 0 &&
				box.x + box.width <= w + 1 &&
				box.y >= 0 &&
				box.y + box.height <= h + 1,
			JSON.stringify(box),
		);
		await p.locator('[role="option"]:focus').waitFor({ timeout: 2500 });
		await p.keyboard.press("Escape");
		await list.waitFor({ state: "hidden" });
		console.log("PASS", w, "select, cancel, long list bounds");
	}
	if (before) return;
	await p.setViewportSize({ width: 1280, height: 800 });
	await click("Project settings");
	await click("Notifications");
	const dialog = p.locator(".qp-settings");
	await dialog.getByRole("switch",{name:"Notify me about this project"}).check();
	const threads = dialog.getByRole("combobox", { name: "Threads" });
	await threads.click();
	await p.getByRole("option", { name: "Off", exact: true }).waitFor();
	await shot("live/menu-dialog", 1280, 800);
	await p.locator('[role="option"]:focus').waitFor({ timeout: 2500 });
	await p.keyboard.press("Escape");
	await p.getByRole("listbox").waitFor({ state: "hidden" });
	assert.ok(await dialog.isVisible(), "Escape must close only the menu");
	assert.deepEqual(errors, []);
	console.log("PASS settings portal and Escape");
});
