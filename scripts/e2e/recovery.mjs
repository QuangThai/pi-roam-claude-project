import assert from "node:assert/strict";
import { port, projectAction, run, suite } from "./browser.mjs";

// Unsaved work, focus and connection checks. Each case makes its own disposable project.
const tools = (p) => {
	const button = (name, root = p) =>
		root
			.getByRole("button", { name, exact: typeof name === "string" })
			.filter({ visible: true })
			.first();
	const click = (name, root) => button(name, root).click();
	const menu = (name) =>
		p.getByRole("menuitem", { name, exact: true }).first().click();
	const tab = (name) => p.getByRole("tab", { name, exact: true }).click();
	const ready = () => p.locator(".qp-toolbar").waitFor({ timeout: 30000 });
	const project = async (label) => {
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name", { exact: true })
			.fill(`${label} ${Date.now()}`);
		await click("Create project");
		await ready();
	};
	const again = async () => {
		await p.reload({ waitUntil: "commit" });
		await ready();
	};
	return { button, click, menu, tab, project, again };
};

async function drafts() {
	await run(async (p) => {
		const { click, menu, tab, project, again } = tools(p);
		await project("Draft lab");
		await tab("Context");
		await click("Add to project");
		await menu("New document");
		const name = p.getByLabel("Document name"),
			content = p.getByLabel("Document content");
		await name.fill("Plan");
		await content.fill("Important text");
		await tab("Threads");
		await tab("Context");
		assert.equal(await content.inputValue(), "Important text");
		await again();
		await tab("Context");
		assert.ok(await content.isVisible());
		assert.equal(await name.inputValue(), "Plan");
		assert.equal(await content.inputValue(), "Important text");
		console.log("PASS document draft after a tab change and a reload");
		await tab("Threads");
		await click("Start coordinator");
		await p.locator(".qp-main [role=textbox]").first().waitFor();
		await projectAction(p, "Project messages");
		const message = p.getByLabel("Project message");
		await message.fill("A long handoff message");
		await click("Workflows");
		await click("New workflow");
		const step = p.getByLabel("Assignment 1", { exact: true });
		await step.fill("Draft assignment");
		await click("Back to messages");
		assert.equal(await message.inputValue(), "A long handoff message");
		await click("Workflows");
		assert.equal(await step.inputValue(), "Draft assignment");
		await again();
		await projectAction(p, "Project messages");
		assert.equal(await message.inputValue(), "A long handoff message");
		await click("Workflows");
		assert.equal(await step.inputValue(), "Draft assignment");
		await click("Cancel");
		await again();
		await projectAction(p, "Project messages");
		await click("Workflows");
		await p.getByRole("button", { name: "New workflow" }).waitFor();
		console.log("PASS message and workflow drafts, and Cancel clears a draft");
	});
}

async function files() {
	await run(async (p) => {
		const { click, menu, tab, project, button } = tools(p);
		await project("File lab");
		await tab("Context");
		await click("Add to project");
		await menu("Upload files");
		await p.getByLabel("Upload files").setInputFiles(
			["one.md", "two.md"].map((name) => ({
				name,
				mimeType: "text/markdown",
				buffer: Buffer.from(`# ${name}`),
			})),
		);
		const rows = p.locator("details[data-file]");
		await rows.nth(1).waitFor();
		for (const i of [0, 1]) await rows.nth(i).locator("summary").click();
		const questions = p.getByLabel("Question about file");
		await questions.first().fill("about first");
		assert.deepEqual(
			await questions.evaluateAll((all) => all.map((e) => e.value)),
			["about first", ""],
		);
		await button("Remove").dblclick();
		// The first click turns the button into Keep and the second one keeps the file.
		await button("Remove").waitFor();
		await p.waitForTimeout(500);
		assert.equal(await rows.count(), 2);
		await click("Remove");
		await click("Confirm remove");
		await rows.nth(1).waitFor({ state: "detached" });
		assert.equal(await rows.count(), 1);
		console.log("PASS a double click never removes a file");
	});
}

async function focus() {
	await run(async (p) => {
		const { button, click, menu, project, tab } = tools(p);
		await project("Focus lab");
		await click("Project settings");
		await click("Archive project", p.locator(".qp-settings"));
		await click("Confirm archive");
		await button(/Restore/).click();
		await p.locator(".qp-toolbar").waitFor();
		await p.waitForTimeout(500);
		assert.equal(await p.locator(".qp-settings").count(), 0);
		console.log("PASS a restored project opens on its board");
		await p.getByLabel("New tab", { exact: true }).click();
		await menu("Memory");
		for (const text of ["First note", "Second item"]) {
			await p.getByLabel("New memory").fill(text);
			await click("Save memory");
			await p
				.locator(".qp-memory article")
				.getByText(text, { exact: true })
				.waitFor();
		}
		const first = p
			.locator(".qp-memory article")
			.filter({ hasText: "First note" });
		const edit = first.getByRole("button", { name: /^Edit/ });
		await edit.click();
		const editor = p.getByLabel("Edit memory");
		const focused = (target) =>
			target.evaluate((e) => e === document.activeElement);
		assert.ok(await focused(editor));
		await editor.fill("Changed note");
		await p.getByLabel("Search memory").fill("Second");
		assert.equal(await editor.inputValue(), "Changed note");
		await p.getByLabel("Search memory").fill("");
		await click("Cancel", p.locator(".qp-memory article"));
		assert.ok(await focused(edit));
		console.log("PASS search keeps an edited note and focus returns to Edit");
		await tab("Threads");
		await click("Project settings");
		const settings = p.locator(".qp-settings");
		await click("Environment", settings);
		await settings.getByRole("switch", { name: /manage threads/ }).click();
		await click("Save settings", settings);
		await settings.waitFor({ state: "hidden" });
		await click("+ New thread");
		await p.getByLabel("Assignments", { exact: true }).fill("Audit worker");
		await click("Start thread");
		await p.locator(".qp-item").first().click();
		await p.locator(".qp-worker-pane [role=textbox]").first().waitFor();
		assert.match(await p.locator(".qp-path").innerText(), /Focus lab/);
		await click("Thread controls");
		await menu("Thread details");
		assert.equal(
			await p.locator("[data-coding-session-header]:visible").count(),
			0,
		);
		const full = p.context().waitForEvent("page");
		await click("Thread controls");
		await menu("Open full session");
		const session = await full;
		await session.getByRole("textbox").first().waitFor();
		assert.equal(await session.locator(".qp-workspace").count(), 0);
		await session.close();
		console.log("PASS one thread heading, with the full session a click away");
		const add = button("Add task");
		await add.click();
		await p.keyboard.press("Escape");
		assert.equal(
			await p.locator(".qp-worker-pane").getAttribute("data-options"),
			"true",
		);
		assert.ok(await focused(add));
		console.log("PASS Escape closes only the task editor");
		await click("Thread controls");
		await menu("Rename");
		const dialog = p.locator(".qp-rename-dialog");
		// The rename waits for the worker of another project. A failure must be readable where it happened.
		const [cancel, save] = await Promise.all(
			["Cancel", "Save name"].map((label) =>
				button(label, dialog).boundingBox(),
			),
		);
		assert.ok(Math.abs(cancel.y - save.y) <= 1);
		assert.ok(Math.abs(cancel.height - save.height) <= 1);
		assert.ok(Math.abs(save.x - cancel.x - cancel.width - 8) <= 1);
		await dialog.getByLabel("Rename thread").fill("New name");
		await click("Save name", dialog);
		await dialog.getByRole("alert").waitFor();
		await click("Cancel", dialog);
		await dialog.waitFor({ state: "hidden" });
		assert.equal(await p.locator(".qp-workspace [role=alert]").count(), 0);
		console.log("PASS a rename error stays inside its dialog");
		const review = p.getByText("Review worker report", { exact: true });
		await review.click();
		await click("Load latest answer");
		const report = p.getByLabel("Report", { exact: true });
		await p.waitForFunction(
			(e) => e.value.length > 0,
			await report.elementHandle(),
		);
		await report.fill("My edited report");
		await click("‹ Threads");
		await p.locator(".qp-item").first().click();
		await click("Thread controls");
		await menu("Thread details");
		assert.equal(await report.inputValue(), "My edited report");
		console.log("PASS an edited worker report stays with its thread");
	});
}

async function connection() {
	assert.equal(port, "8918", "Use the disposable lab with large projects");
	await run(async (p) => {
		for (let i = 0; i < 10; i++) {
			const page = await p.context().newPage();
			const cdp = await p.context().newCDPSession(page);
			await cdp.send("Network.enable");
			let opened = 0,
				closed = 0,
				largest = 0,
				content = 0;
			cdp.on("Network.webSocketCreated", () => opened++);
			cdp.on("Network.webSocketClosed", () => closed++);
			cdp.on("Network.webSocketFrameReceived", ({ response }) => {
				const data = Buffer.from(
					response.payloadData,
					response.opcode === 2 ? "base64" : "utf8",
				);
				largest = Math.max(largest, data.length);
				if (data.includes("Chapter 31 sample text.")) content++;
			});
			await page.goto(
				`http://127.0.0.1:${port}/?app=quangthai.project.projects`,
				{ waitUntil: "commit" },
			);
			await page.locator(".qp-page .qp-grid > div").first().waitFor();
			await page
				.locator(".qp-page .qp-loading")
				.waitFor({ state: "detached", timeout: 30000 });
			await page.waitForTimeout(1500);
			assert.deepEqual(
				{ opened, closed, content },
				{
					opened: 1,
					closed: 0,
					content: 0,
				},
			);
			assert.ok(largest < 1_000_000, `Largest frame: ${largest}`);
			if (!i) console.log("Largest frame", largest);
			await page.close();
		}
		console.log("PASS 10 loads, one connection each and no file contents");
	});
}

await suite({ drafts, files, focus, connection }, ["drafts", "files", "focus"]);
