import { mkdirSync } from "node:fs";
import { run, port } from "./browser.mjs";
import assert from "node:assert/strict";
assert.equal(port, "8918");
await run(async (p, shot) => {
	p.setDefaultTimeout(8500);
	const click = (name, root = p) =>
		root.getByRole("button", { name, exact: true }).first().click();
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	await p.emulateMedia({ colorScheme: "dark" });
	await p.locator(".qt-rail>button").first().click();
	await click("New project");
	const dlg = p.locator("[role=dialog].qp-library");
	const name = "Context review " + Date.now();
	await p.getByLabel("Project name").fill(name);
	const add = async (kind) => {
		await click("Add project context");
		await click(kind, dlg);
	};
	const search = async (text) => {
		await dlg.getByLabel("Search sources").fill(text);
		await dlg.locator(".qp-source-results button").first().click();
	};
	await add("Add chats");
	await p.keyboard.press("Escape");
	await dlg.getByRole("button", { name: "Add chats", exact: true }).waitFor();
	await p.keyboard.press("Escape");
	assert.equal(await p.getByLabel("Project name").inputValue(), name);
	await add("Add repository");
	await search("Sample folder");
	await click("Done", dlg);
	await add("Add chats");
	await search("Review onboarding");
	await click("Done", dlg);
	await add("Add document");
	await search("Onboarding notes");
	await click("Done", dlg);
	await add("Add a Google Drive folder");
	await dlg.getByLabel("Drive folder name").fill("Planning docs");
	await dlg
		.getByLabel("Drive folder URL")
		.fill("https://drive.google.com.example.org/drive/folders/demo");
	await click("Add link", dlg);
	await dlg.getByRole("alert").waitFor();
	await dlg
		.getByLabel("Drive folder URL")
		.fill("https://drive.google.com/drive/folders/demo");
	await click("Add link", dlg);
	await add("Add artifact");
	await search("Release audit");
	await dlg.locator(".qp-source-results button").first().click();
	await click("Done", dlg);
	assert.equal(await dlg.locator(".qp-seed-list>div").count(), 5);
	mkdirSync(".review/newproject", { recursive: true });
	await shot("newproject/selected");
	await click("Create project");
	await p.getByRole("button", { name: "Start coordinator" }).waitFor();
	await p.reload();
	await p.getByRole("tab",{name:"Context",exact:true}).click();
	const panel = p.locator(".qp-context");
	await panel.getByText("Linked chats", { exact: true }).waitFor();
	await panel
		.locator(".qp-linked-chats")
		.getByText("Review onboarding", { exact: true })
		.first()
		.waitFor();
	await panel.getByText("Sample folder", { exact: true }).first().waitFor();
	await panel.getByText("Onboarding notes", { exact: true }).waitFor();
	await panel
		.locator(".qp-links a")
		.filter({ hasText: "Planning docs" })
		.waitFor();
	await panel
		.locator("[data-file] summary")
		.filter({ hasText: "Artifacts/" })
		.first()
		.waitFor();
	assert.deepEqual(errors, []);
	console.log(
		"PASS persisted Coding project, chat, document, folder link and report copy",
	);
});
