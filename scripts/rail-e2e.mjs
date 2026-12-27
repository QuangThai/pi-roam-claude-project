import { run, port } from "./browser.mjs";
import assert from "node:assert/strict";
assert.equal(port, "8918");
await run(async (p) => {
	p.setDefaultTimeout(7000);
	const click = (name, root = p) =>
		root.getByRole("button", { name, exact: true }).first().click();
	const row = p
		.locator("[data-coding-thing]")
		.filter({ hasText: "Release audit" })
		.first();
	const action = async (name) => {
		await row.click({ button: "right" });
		await p.getByRole("menuitem", { name, exact: true }).click();
	};
	await p.emulateMedia({ colorScheme: "dark" });
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	await action("Pin project");
	await click("Pinned projects");
	const dialog = p.locator("[role=dialog].qp-library");
	assert.equal(await dialog.locator(".qp-grid>div").count(), 1);
	await click("Release audit", dialog);
	await p.locator(".qp-item").nth(1).waitFor();
	await action("Mark as unread");
	await p.locator(".qp-rail-status [title=Unread]").waitFor();
	await action("Mark as read");
	await p
		.locator(".qp-rail-status [title=Unread]")
		.waitFor({ state: "detached" });
	console.log("PASS pin, unread, read");
	await action("Notifications");
	const settings = p.locator("[role=dialog].qp-settings");
	await settings.getByRole("switch",{name:"Notify me about this project"}).waitFor();
	await click("Close settings", settings);
	await action("Project settings");
	await settings.getByText("Name and icon", { exact: true }).waitFor();
	await click("Close settings", settings);
	await action("Archive project");
	await settings.getByText("Confirm archive", { exact: true }).waitFor();
	await click("Close settings", settings);
	await click("Project actions");
	await p.getByRole("menuitem",{name:"Unpin"}).click();
	await p
		.getByRole("button", { name: "Pinned projects" })
		.waitFor({ state: "detached" });
	console.log("PASS same project actions and title sync");
	await action("Pin project");
	await click("New Coordinator project");
	await click("Project options for Release audit", dialog);
	await p.getByRole("menuitem",{name:"Notifications"}).click();
	await settings.getByRole("switch",{name:"Notify me about this project"}).waitFor();
	console.log("PASS same-project grid handoff");
	await click("Close settings", settings);
	await action("Unpin project");
	await p.locator(".qt-rail>button").first().click();
	await click("Sort projects");
	await p.getByRole("menuitem",{name:"A to Z"}).click();
	const cards = p.locator(".qp-page .qp-grid>div>button:first-child");
	await cards.first().waitFor();
	const names = await cards.evaluateAll((rows) =>
		rows.map((r) => r.getAttribute("aria-label")),
	);
	assert.deepEqual(
		names,
		[...names].sort((a, b) => a.localeCompare(b)),
	);
	await p.reload();
	await click("Sort projects");
	assert.equal(
		await p
			.getByRole("button", { name: "A to Z", exact: true })
			.getAttribute("aria-pressed"),
		"true",
	);
	await click("Last updated");
	assert.deepEqual(errors, []);
	console.log("PASS persisted project sort and no page errors");
	const project = "Archive sample " + Date.now();
	await click("New project");
	await p.getByLabel("Project name", { exact: true }).fill(project);
	await click("Create project");
	await p.getByRole("button", { name: "Start coordinator" }).waitFor();
	const sample = p
		.locator("[data-coding-thing]")
		.filter({ hasText: project })
		.first();
	await sample.click({ button: "right" });
	await p
		.getByRole("menuitem", { name: "Archive project", exact: true })
		.click();
	await click("Confirm archive", settings);
	await p.getByRole("heading", { name: "Archived project" }).waitFor();
	await p.locator(".qt-rail>button").first().click();
	const archived = p
		.locator(".qp-page section")
		.filter({ has: p.getByRole("heading", { name: "Archived", exact: true }) });
	await click(project, archived);
	await click("Restore project");
	await p.getByRole("button", { name: "Start coordinator" }).waitFor();
	await p.locator(".qt-rail>button").first().click();
	await p.getByRole("button", { name: project, exact: true }).waitFor();
	assert.equal(
		await archived.getByRole("button", { name: project, exact: true }).count(),
		0,
	);
	assert.deepEqual(errors, []);
	console.log("PASS archive and restore of a disposable project");
});
