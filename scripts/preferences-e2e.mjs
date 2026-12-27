import { run, port } from "./browser.mjs";
import assert from "node:assert/strict";
assert.ok(["8917", "8918"].includes(port));
await run(async (p) => {
	p.setDefaultTimeout(10000);
	const click = (name, root = p) =>
		root.getByRole("button", { name, exact: true }).first().click();
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	await click("New Coordinator project");
	await click("New project");
	await p.getByLabel("Project name").fill("Preference lab " + Date.now());
	await click("Create project");
	await click("Start coordinator");
	await p.locator(".qp-main .qp-frame [role=textbox]").first().waitFor();
	const dialog = p.locator("[role=dialog].qp-settings");
	await click("Project settings");
	const row = dialog.locator(".qp-model-row").last();
	await row.getByRole("combobox", { name: "Model", exact: true }).click();
	await p
		.getByRole("option")
		.filter({ hasText: "faux-thinking" })
		.first()
		.click();
	await p.getByRole("listbox", { name: "Models" }).waitFor({ state: "hidden" });
	await p.waitForTimeout(300);
	await row.getByRole("combobox", { name: "Thinking level" }).click();
	await p.getByRole("option", { name: "high", exact: true }).click();
	await click("Environment", dialog);
	await dialog.getByRole("button", { name: "Manage in Context" }).waitFor();
	await click("Save settings", dialog);
	await dialog.waitFor({ state: "hidden" });
	await click("Project settings");
	assert.match(await row.innerText(), /High/i);
	await click("Notifications", dialog);
	await dialog
		.getByRole("switch", { name: "Notify me about this project" })
		.uncheck();
	await click("Save settings", dialog);
	await dialog.waitFor({ state: "hidden" });
	await click("Project settings");
	await click("Notifications", dialog);
	assert.equal(
		await dialog
			.getByRole("switch", { name: "Notify me about this project" })
			.isChecked(),
		false,
	);
	console.log(
		"PASS model, reasoning level, personal badges and environment picker",
	);
	await click("Memory", dialog);
	await click("Open project memory", dialog);
	const memory = p.locator(".qp-columns > aside");
	await memory.getByLabel("New memory").fill("Keep sample notes short");
	await click("Save memory", memory);
	await memory
		.locator("p")
		.getByText("Keep sample notes short", { exact: true })
		.waitFor();
	await click("Edit", memory);
	await memory.getByLabel("Edit memory").fill("Use short sample notes");
	await click("Save changes", memory);
	await memory
		.locator("p")
		.getByText("Use short sample notes", { exact: true })
		.waitFor();
	await memory.locator(".qp-memory-file summary").click();
	assert.match(
		await memory.locator(".qp-memory-file pre").innerText(),
		/Use short sample notes/,
	);
	await click("Forget", memory);
	await click("Confirm forget", memory);
	await memory
		.getByText("Use short sample notes", { exact: true })
		.waitFor({ state: "detached" });

	console.log("PASS memory editing, export preview and confirmation");
	const panel = p.locator(".qp-columns > aside");
	await panel.getByLabel("New tab", { exact: true }).click();
	await p.getByRole("menuitem", { name: "Scheduled tasks" }).click();
	await click("New schedule", panel);
	await panel.getByLabel("Name", { exact: true }).fill("Planning review");
	await panel.getByLabel("Task instructions").fill("Review tasks");
	await panel.getByRole("tab", { name: "Threads" }).click();
	await panel.getByRole("tab", { name: "Context" }).click();
	await panel.getByRole("tab", { name: "Scheduled tasks" }).click();
	assert.equal(
		await panel.getByLabel("Name", { exact: true }).inputValue(),
		"Planning review",
	);
	assert.equal(
		await panel.getByLabel("Task instructions").inputValue(),
		"Review tasks",
	);
	await panel.locator(".qp-timezone").waitFor();
	await click("Close tab", panel);
	assert.equal(await panel.locator(".qp-schedule-pane").count(), 0);
	assert.deepEqual(errors, []);
	console.log("PASS schedule draft and close without dispatch");
});
