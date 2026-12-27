import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep, basename } from "node:path";
import { run, port } from "./browser.mjs";
import assert from "node:assert/strict";
assert.ok(["8917","8918"].includes(port));
await run(async (p) => {
	p.setDefaultTimeout(12000);
	const click = (name) =>
		p.getByRole("button", { name, exact: true }).first().click();
	await p.emulateMedia({ colorScheme: "dark" });
	await p.locator(".qt-rail>button").first().click();
	await click("Sort projects");
	await p.getByRole("menuitem",{name:"A to Z"}).click();
	await click("New project");
	await p.getByLabel("Project name").fill("Source audit");
	await click("Change project icon");
	assert.equal(
		await p.locator(".qp-icons section>div").first().locator("button").count(),
		113,
	);
	await p.getByPlaceholder("Search icons").fill("star");
	await click("Star");
	await click("No color");
	await p.keyboard.press("Escape");
	await click("Add project context");
	await click("Link local folder");
	const input = p.locator("[role=dialog] [role=combobox]");
	await input.waitFor();
	await p.waitForFunction(
		() => document.activeElement?.getAttribute("role") === "combobox",
	);
	await p.keyboard.press("Escape");
	await input.waitFor({ state: "detached" });
	await p.getByLabel("Project name").waitFor();
	assert.equal(await p.getByLabel("Project name").inputValue(), "Source audit");
	console.log("PASS picker focus and escape");
	await click("Link local folder");
	await input.waitFor();

	const path = mkdtempSync(join(tmpdir(), "roam-source-")) + sep;
	writeFileSync(join(path, "example.ts"), "/* Sample */");
	await input.fill(path);
	await p
		.getByRole("option")
		.filter({ hasText: basename(path) })
		.first()
		.click();
	await p.getByRole("button", { name: "Unlink", exact: true }).waitFor();
	console.log("PASS native location chosen");
	await click("Create project");
	await p
		.getByRole("button", { name: "Start coordinator", exact: true })
		.waitFor();
	await p.reload();
	await p
		.getByRole("button", { name: "Start coordinator", exact: true })
		.waitFor();
	assert(
		(await p.locator(".qp-repository").first().innerText()).includes(
			basename(path),
		),
	);
	assert.equal(
		await p
			.locator(".qp-toolbar .qp-symbol svg path")
			.first()
			.getAttribute("d"),
		"M12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9Z",
	);
	console.log("PASS attached location and icon after reload");
	await p.getByRole("tab",{name:"Context",exact:true}).click();
	await click("Add to project");
	await p.getByRole("menuitem",{name:"New folder",exact:true}).click();
	await p.getByLabel("Folder name").fill("Research");
	await click("Create folder");
	await click("Folder options for Research");
	await click("Get info");
	await p.getByText("0 items", { exact: true }).waitFor();
	await click("Folder options for Research");
	await click("Delete folder");
	await click("Confirm remove");
	await p
		.getByRole("button", { name: "Folder options for Research" })
		.waitFor({ state: "detached" });
	console.log("PASS internal folder actions");
	await click("Add to project");
	await p.getByRole("menuitem",{name:"Upload files",exact:true}).click();
	const file = p.getByLabel("Upload files", { exact: true }),
		panel = p.locator(".qp-docs .qp-library");
	const batch = ["Plan.txt", "Plan.txt", "Notes.txt"].map((name) => ({
		name,
		mimeType: "text/plain",
		buffer: Buffer.from("Review launch checklist"),
	}));
	await file.setInputFiles(batch);
	await panel.getByText("3 / 3 processed").waitFor();
	await panel.getByText("Retry failed files").waitFor();
	assert.equal(await panel.locator("[data-file]").count(), 2);
	const row = (name) =>
		panel.locator("details[data-file]").filter({ hasText: name });
	await row("Plan.txt").locator("summary").click();
	await click("Get info");
	await panel.getByText("23 bytes", { exact: true }).waitFor();
	const remove = async (name) => {
		await row(name)
			.getByRole("button", { name: "Remove", exact: true })
			.click();
		await click("Confirm remove");
		await row(name).waitFor({ state: "detached" });
	};
	await remove("Plan.txt");
	await click("Retry failed files");
	await panel.getByText("1 / 1 processed").waitFor();
	await row("Plan.txt").waitFor();
	assert.equal(await panel.locator("[data-file]").count(), 2);
	await click("Dismiss");
	await click("Context view options");
	await p.getByRole("menuitem",{name:"Documents",exact:true}).click();
	await row("Notes.txt").locator("summary").click();
	await remove("Notes.txt");
	await row("Plan.txt").locator("summary").click();
	await remove("Plan.txt");
	console.log("PASS batch upload, failed-file retry, info and filters");
});
