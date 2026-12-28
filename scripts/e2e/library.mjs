import { pickOption, port, run, suite } from "./browser.mjs";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, sep } from "node:path";

async function schedule() {
	assert.equal(port, "8917", "Use only the secondary lab");
	const name = `LabTarget${Date.now()}`;
	const folder = mkdtempSync(join(tmpdir(), "roam-chat-"));
	writeFileSync(join(folder, "example.ts"), "export const fixtureCode = 428");
	await run(async (p) => {
		const errors = [];
		p.on("pageerror", (e) => errors.push(e.message));
		const click = (label) =>
			p.getByRole("button", { name: label, exact: true }).first().click();
		const create = async (label) => {
			await click("New Coordinator project");
			await click("New project");
			await p.getByLabel("Project name", { exact: true }).fill(label);
			await click("Create project");
			await p.getByRole("button", { name: "Start coordinator" }).waitFor();
			return p.url();
		};
		try {
			await create(name);
			await click("Start coordinator");
			const panel = p.locator(".qp-columns > aside");
			const main = p.locator(".qp-main .qp-frame [role=textbox]").first();
			await main.waitFor();
			await p.getByLabel("New tab", { exact: true }).click();
			await p.getByRole("menuitem", { name: "Memory" }).click();
			const note = panel.getByLabel("New memory");
			await note.fill("Use blue labels.");
			await click("Save memory");
			await panel
				.getByRole("article")
				.getByText("Use blue labels.", { exact: true })
				.waitFor();
			await note.and(p.locator(":placeholder-shown")).waitFor();
			await main.fill("Remember that the sample code is Harbor.");
			await main.press("Enter");
			await panel
				.getByText("the sample code is Harbor.", { exact: true })
				.waitFor();
			console.log("PASS coordinator capture and manual memory");
			await p.getByRole("tab", { name: "Context", exact: true }).click();
			await click("Add to project");
			await p
				.getByRole("menuitem", { name: "Upload files", exact: true })
				.click();
			await panel.getByLabel("Destination folder").fill("Design");
			await panel
				.getByLabel("Upload files")
				.setInputFiles(join(folder, "example.ts"));
			await panel.getByText("Design/example.ts").click();
			await panel.getByText(/export const fixtureCode/).waitFor();
			await panel
				.locator(".qp-library")
				.getByRole("button", { name: "Pin", exact: true })
				.click();
			await panel.getByText(/Pinned · Design/).waitFor();
			await click("Search Context");
			await panel.getByLabel("Search documents").fill("absent");
			assert.equal(await panel.getByText(/Pinned · Design/).count(), 0);
			await panel.getByLabel("Search documents").clear();
			await panel.getByText(/Pinned · Design/).click();
			await panel
				.getByLabel("Question about file")
				.fill("What is the sample code?");
			await click("Ask coordinator");
			await panel
				.locator(".qp-library")
				.getByText("Sent", { exact: true })
				.waitFor();
			console.log("PASS upload, nested path, preview, search, pin and send");
			await p.getByLabel("New tab", { exact: true }).click();
			await p
				.getByRole("menuitem", { name: "Scheduled tasks", exact: true })
				.click();
			await click("New schedule");
			const form = panel.locator(".qp-library form");
			await form.getByLabel("Name", { exact: true }).fill("Harbor checklist");
			await form
				.getByLabel("Task instructions")
				.fill("List three visual checks. No tools.");
			await pickOption(form.getByLabel("Repeat"), "Daily");
			await click("Approve schedule");
			await click("Pause");
			await click("Resume");
			await click("Edit");
			await pickOption(form.getByLabel("Repeat"), "Once");
			const due = Math.ceil((Date.now() + 8000) / 60000) * 60000;
			const local = new Date(due - new Date(due).getTimezoneOffset() * 60000)
				.toISOString()
				.slice(0, 16);
			await form.getByLabel("First run").fill(local);
			await click("Approve schedule");
			await panel.getByText(/Once · Scheduled/).waitFor();
			const url = p.url(),
				browser = p.context();
			assert.ok(
				await panel
					.getByRole("button", { name: "Run now", exact: true })
					.isVisible(),
			);
			await p.waitForTimeout(300);
			const closed = Date.now();
			await p.close();
			assert.equal(browser.pages().length, 0);
			await new Promise((r) => setTimeout(r, due - Date.now() + 15000));
			const opened = Date.now(),
				back = await browser.newPage();
			await back.goto(url);
			await back.getByLabel("New tab", { exact: true }).click();
			await back
				.getByRole("menuitem", { name: "Scheduled tasks", exact: true })
				.first()
				.click();
			const task = back.locator(".qp-columns aside .qp-library");
			console.log((await task.innerText()).slice(0, 400));
			const at = Date.parse(
				await task.locator("time").getAttribute("datetime", { timeout: 5000 }),
			);
			assert.ok(closed < due && at >= due && at < opened);
			await task.getByText(/Once · Completed/).waitFor();
			console.log("PASS once-only delivery without tabs", {
				closed,
				due,
				at,
				opened,
			});
			await back
				.getByRole("tab", { name: "Context", exact: true })
				.first()
				.click();
			await back.getByText(/Pinned · Design/).waitFor();
			assert.equal(
				await back.locator(".qp-library a[download='report.md']").count(),
				0,
			);
			await back
				.locator(".qp-library summary")
				.filter({ hasText: "Harbor checklist" })
				.click();
			await back
				.locator(".qp-library pre")
				.filter({ hasText: /viewport/ })
				.waitFor();
			await back
				.getByRole("tab", { name: "Threads", exact: true })
				.first()
				.click();
			assert.equal(
				await back
					.locator(".qp-item")
					.filter({ hasText: "Harbor checklist" })
					.count(),
				1,
			);
			assert.deepEqual(errors, []);
			console.log(
				"PASS persisted files, one thread, artifact and no page errors",
			);
		} catch (e) {
			if (!p.isClosed())
				console.log((await p.locator("body").innerText()).slice(-800));
			throw e;
		}
	});
}
async function preferences() {
	assert.ok(["8917", "8918"].includes(port));
	await run(async (p) => {
		p.setDefaultTimeout(10000);
		const click = (name, root = p) =>
			root.getByRole("button", { name, exact: true }).first().click();
		const errors = [];
		p.on("pageerror", (e) => errors.push(e.message));
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name", { exact: true })
			.fill(`Preference lab ${Date.now()}`);
		await click("Create project");
		await click("Start coordinator");
		await p.locator(".qp-main .qp-frame [role=textbox]").first().waitFor();
		const dialog = p.locator("[role=dialog].qp-settings");
		await click("Project settings");
		const instructions = dialog.getByLabel(/Project instructions/);
		const initial = await instructions.inputValue();
		for (const how of ["escape", "outside", "button"]) {
			await instructions.fill("Unsaved instructions");
			if (how === "escape") await p.keyboard.press("Escape");
			else if (how === "outside") await p.mouse.click(8, 8);
			else await click("Close settings", dialog);
			await click("Keep editing");
			assert.equal(await instructions.inputValue(), "Unsaved instructions");
			await click("Close settings", dialog);
			await click("Discard changes");
			await dialog.waitFor({ state: "hidden" });
			await click("Project settings");
			assert.equal(await instructions.inputValue(), initial);
		}
		await instructions.fill("Change and revert");
		await instructions.fill(initial);
		await p.setViewportSize({ width: 320, height: 740 });
		const nav = dialog.locator("nav");
		await nav.getByRole("button", { name: "Notifications" }).focus();
		await p.keyboard.press("Tab");
		const focused = nav.locator("button:focus");
		assert.equal(await focused.innerText(), "Memory");
		assert.ok(
			await focused.evaluate(
				(e) =>
					e.getBoundingClientRect().right <=
					e.closest("nav").getBoundingClientRect().right + 1,
			),
		);
		await p.keyboard.press("Escape");
		await dialog.waitFor({ state: "hidden" });
		await p.locator('button[aria-label="Project settings"]:focus').waitFor();
		await p.setViewportSize({ width: 1440, height: 900 });
		await click("Project settings");
		console.log(
			"PASS keep, discard, revert, keyboard reveal and focus after resize",
		);
		const row = dialog.locator(".qp-model-row").last();
		await row.getByRole("combobox", { name: "Model", exact: true }).click();
		await p
			.getByRole("option")
			.filter({ hasText: "faux-thinking" })
			.first()
			.click();
		await p
			.getByRole("listbox", { name: "Models" })
			.waitFor({ state: "hidden" });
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
		const switchBack = async () => {
			await p.getByRole("tab", { name: "Threads", exact: true }).click();
			assert.equal(await memory.getByLabel("New memory").isVisible(), false);
			await click("New tab");
			await p.getByRole("menuitem", { name: "Memory", exact: true }).click();
			await memory.getByLabel("New memory").waitFor();
		};
		await switchBack();
		assert.equal(
			await memory.getByLabel("New memory").inputValue(),
			"Keep sample notes short",
		);
		await p.setViewportSize({ width: 320, height: 740 });
		assert.ok(
			await memory
				.getByLabel("New memory")
				.evaluate((e) => e.clientWidth >= 200),
		);
		await p.setViewportSize({ width: 1440, height: 900 });
		await click("Save memory", memory);
		await switchBack();
		console.log("PASS Memory draft and tab switching during save");
		await memory
			.locator("p")
			.getByText("Keep sample notes short", { exact: true })
			.waitFor();
		assert.equal(await memory.getByLabel("New memory").inputValue(), "");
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
		const timing = panel.locator(".qp-timing");
		const first = timing.locator('input[type="datetime-local"]');
		const repeat = timing.locator("button.qp-dropdown");
		const a = await first.boundingBox(),
			b = await repeat.boundingBox();
		assert.ok(
			Math.abs(a.y - b.y) < 1 &&
				Math.abs(a.height - b.height) < 1 &&
				Math.abs(a.y + a.height - b.y - b.height) < 1,
			"Schedule controls must align",
		);
		const nameBottom = await panel
			.getByLabel("Name", { exact: true })
			.evaluate((e) => e.getBoundingClientRect().bottom);
		const nextTop = await panel
			.getByLabel("Task instructions")
			.evaluate((e) => e.closest("label").getBoundingClientRect().top);
		assert.ok(nextTop - nameBottom >= 12);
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
		await p.reload();
		await panel.getByLabel("New tab", { exact: true }).click();
		await p.getByRole("menuitem", { name: "Scheduled tasks" }).click();
		const form = panel.locator(".qp-schedules form");
		await form.waitFor();
		assert.equal(
			await form.getByLabel("Name", { exact: true }).inputValue(),
			"Planning review",
		);
		await first.fill("");
		await click("Approve schedule", form);
		await form.locator('input[type="datetime-local"]:focus').waitFor();
		await first.fill("2020-01-01T09:00");
		await form.getByRole("button", { name: "Approve and run now" }).waitFor();
		await click("Cancel", form);
		await click("Keep editing");
		await click("Cancel", form);
		await click("Discard changes");
		await form.waitFor({ state: "hidden" });
		assert.deepEqual(errors, []);
		console.log("PASS schedule draft and close without dispatch");
	});
}
async function sources() {
	assert.ok(["8917", "8918"].includes(port));
	await run(async (p) => {
		p.setDefaultTimeout(12000);
		const click = (name) =>
			p.getByRole("button", { name, exact: true }).first().click();
		await p.emulateMedia({ colorScheme: "dark" });
		await p.locator(".qt-rail>button").first().click();
		await click("Sort projects");
		await p.getByRole("menuitem", { name: "A to Z" }).click();
		await click("New project");
		await p.getByLabel("Project name", { exact: true }).fill("Source audit");
		await click("Change project icon");
		assert.equal(
			await p
				.locator(".qp-icons section>div")
				.first()
				.locator("button")
				.count(),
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
		await p.getByLabel("Project name", { exact: true }).waitFor();
		assert.equal(
			await p.getByLabel("Project name", { exact: true }).inputValue(),
			"Source audit",
		);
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
		await p.getByRole("tab", { name: "Context", exact: true }).click();
		await click("Add to project");
		await p.getByRole("menuitem", { name: "New folder", exact: true }).click();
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
		await p
			.getByRole("menuitem", { name: "Upload files", exact: true })
			.click();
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
		await p.getByRole("menuitem", { name: "Documents", exact: true }).click();
		await row("Notes.txt").locator("summary").click();
		await remove("Notes.txt");
		await row("Plan.txt").locator("summary").click();
		await remove("Plan.txt");
		console.log("PASS batch upload, failed-file retry, info and filters");
	});
}
async function draft() {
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
		await p.setViewportSize({ width: 320, height: 740 });
		await click("Change project icon");
		for (const label of ["Green", "Pink", "Reset icon and color"]) {
			const rect = await dlg
				.getByRole("button", { name: label, exact: true })
				.boundingBox();
			assert.ok(rect.width >= 32 && rect.height >= 32);
		}
		await p.keyboard.press("Escape");
		await p.setViewportSize({ width: 1440, height: 900 });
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
		await click("Keep editing");
		assert.ok(await name.inputValue());
		await click("Cancel");
		await click("Discard changes");
		await click("New project");
		assert.equal(await name.inputValue(), "");
		assert.equal(await goal.inputValue(), "");
		assert.equal(await dlg.getByText("brief.txt", { exact: false }).count(), 0);
		console.log("PASS draft and attachment retention, cancel clears all");
	});
}
async function largeBatch() {
	assert.equal(port, "8918", "Use the disposable lab for large uploads");
	await run(async (p) => {
		const click = (name) =>
			p.getByRole("button", { name, exact: true }).first().click();
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name", { exact: true })
			.fill(`Large file batch ${Date.now()}`);
		await click("Add project context");
		const batch = Array.from({ length: 32 }, (_, i) => ({
			name: `chapter-${i}.txt`,
			mimeType: "text/plain",
			buffer: Buffer.from(`Chapter ${i} sample text. `.repeat(4200)),
		}));
		await p
			.locator(".qp-library input[type=file]")
			.first()
			.setInputFiles(batch);
		await p.getByText("chapter-31.txt", { exact: false }).first().waitFor();
		await click("Create project");
		await p.locator(".qp-toolbar").waitFor({ timeout: 90000 });
		const cdp = await p.context().newCDPSession(p);
		await cdp.send("Network.enable");
		let received = 0;
		cdp.on("Network.webSocketFrameReceived", ({ response }) => {
			received += response.payloadData.length;
		});
		await p.reload();
		await p.getByRole("tab", { name: "Context", exact: true }).click();
		const files = p.locator("details[data-file]");
		await files.nth(batch.length - 1).waitFor();
		assert.equal(await files.count(), batch.length);
		assert.equal(await files.locator("pre, img, a[download]").count(), 0);
		assert.ok(received < 1_500_000, `Received before opening: ${received}`);
		const file = files.filter({ hasText: "chapter-31.txt" });
		await file.locator("summary").click();
		await file.locator("pre").waitFor();
		assert.ok(
			(await file.locator("pre").innerText()).startsWith(
				"Chapter 31 sample text.",
			),
		);
		const [download] = await Promise.all([
			p.waitForEvent("download"),
			file.getByText("Download", { exact: true }).click(),
		]);
		const stream = await download.createReadStream();
		const chunks = [];
		for await (const chunk of stream) chunks.push(chunk);
		assert.deepEqual(Buffer.concat(chunks), batch[31].buffer);
		await file.locator("summary").click();
		await file.locator("pre").waitFor({ state: "detached" });
		assert.equal(await files.locator("a[download]").count(), 0);
		console.log(
			"PASS 32 attachments, reload, deferred preview, exact download and close",
		);
	});
}
async function pendingInput(instructions = "Cedar pending input") {
	assert.equal(port, "8918", "Use the disposable lab");
	await run(async (p) => {
		const click = (name) =>
			p.getByRole("button", { name, exact: true }).first().click();
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name", { exact: true })
			.fill(`Cedar schedule ${Date.now()}`);
		await click("Create project");
		await click("Start coordinator");
		await p.locator(".qp-main [role=textbox]").first().waitFor();
		const schedules = async () => {
			await p.getByLabel("New tab", { exact: true }).click();
			await p
				.getByRole("menuitem", { name: "Scheduled tasks", exact: true })
				.click();
		};
		await schedules();
		await click("New schedule");
		const panel = p.locator(".qp-schedule-pane");
		await panel.getByLabel("Name", { exact: true }).fill("Cedar input");
		await panel.getByLabel("Task instructions").fill(instructions);
		await click("Approve schedule");
		await click("Run now");
		await panel.getByText(/Waiting on you/).waitFor({ timeout: 45000 });
		assert.equal(await panel.getByText(/Completed/).count(), 0);
		await click("Open thread");
		const body = p.locator(".qp-worker-pane");
		await body
			.getByText(/Which viewport/)
			.first()
			.waitFor();
		const box = body.locator("[role=textbox]").first();
		await box.fill("Check a 390px screen.");
		await box.press("Enter");
		await body
			.getByText(/Checked the requested viewport/)
			.first()
			.waitFor({ timeout: 30000 });
		await body.locator(".qp-worker-head button").first().click();
		await p
			.getByRole("tab", { name: "Scheduled", exact: true })
			.or(p.getByRole("tab", { name: "Scheduled tasks", exact: true }))
			.first()
			.click();
		await panel.getByText(/Completed/).waitFor({ timeout: 30000 });
		await click("Delete");
		console.log("PASS scheduled worker waits for a reply before completing");
	});
}
async function navigation() {
	assert.ok(["8917", "8918"].includes(port));
	await run(async (p) => {
		p.setDefaultTimeout(25000);
		await p.emulateMedia({ colorScheme: "dark" });
		const errors = [];
		p.on("pageerror", (e) => errors.push(e.message));
		const rail = p.locator(".qt-rail").first();
		await rail.getByRole("button", { name: "New Coordinator project" }).click();
		const picker = p.locator(".qp-sheet[data-new=false]");
		const tiles = picker.locator(".qp-grid > div");
		await tiles.nth(2).waitFor();
		const recent = picker.locator('[data-group="Projects"]');
		const more = recent.locator(".qp-show-more");
		if (await more.count()) {
			const count = await recent.locator(".qp-grid > div").count();
			await more.press("Enter");
			await recent
				.locator(".qp-grid > div")
				.nth(count)
				.locator(":scope > button:focus")
				.waitFor();
		}
		const search = picker.getByLabel("Search projects", { exact: true });
		const body = picker.locator(".qp-project-scroll");
		for (const width of [1440, 390, 320]) {
			await p.setViewportSize({ width, height: 820 });
			await picker.locator(".qp-primary").focus();
			await p.keyboard.press("/");
			await picker.locator("input[type=search]:focus").waitFor();
			await search.fill("Cedar");
			await search.press("Escape");
			assert.equal(await search.inputValue(), "");
			await search.press("Escape");
			await picker
				.locator('button[aria-label="Search projects"]:focus')
				.waitFor();
			const before = await picker.locator(".qp-library-heading").boundingBox();
			await body.evaluate((el) => {
				el.scrollTop = el.scrollHeight;
			});
			assert.deepEqual(
				await picker.locator(".qp-library-heading").boundingBox(),
				before,
			);
			assert.ok(
				await body.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
			);
			await body.evaluate((el) => {
				el.scrollTop = 0;
			});
		}
		const pin = async () => {
			const card = picker
				.locator('[data-group="Projects"] .qp-grid > div')
				.first();
			const id = await card.getAttribute("data-project-id");
			await card.locator(".qp-card-menu button").press("Enter");
			await p
				.getByRole("menuitem", { name: "Pin", exact: true })
				.press("Enter");
			await picker
				.locator(
					`[data-group="Pinned"] [data-project-id="${id}"] .qp-card-menu button:focus`,
				)
				.waitFor();
		};
		await pin();
		await picker.locator('[data-group="Pinned"] h3 button').press("Enter");
		await pin();
		const sort = picker.getByRole("button", { name: "Sort projects" });
		await sort.click();
		await p.getByRole("menuitem", { name: "Compact list" }).click();
		await picker.locator('[data-compact="true"]').waitFor();
		await sort.click();
		await p.getByRole("menuitem", { name: "Recently opened" }).click();
		await picker.getByRole("heading", { name: /Recently opened/ }).waitFor();
		await picker.locator(".qp-dismiss").click();
		await p.setViewportSize({ width: 1280, height: 820 });
		await rail.waitFor();
		await rail.locator("button").first().click();
		const page = p.locator(".qp-page");
		await page.locator('[data-compact="true"] .qp-grid').first().waitFor();
		await page.getByRole("heading", { name: /Recently opened/ }).waitFor();
		await page.locator(".qp-primary").focus();
		await p.keyboard.press("/");
		const input = page.locator("input[type=search]:focus");
		await input.fill("Cedar");
		await input.press("ArrowDown");
		await page.locator(".qp-grid > div > button:focus").first().waitFor();
		assert.deepEqual(errors, []);
		console.log(
			"PASS fixed toolbar, keyboard search, focus after pin and saved compact and recently opened modes",
		);
	});
}
async function groups() {
	assert.ok(["8917", "8918"].includes(port));
	await run(async (p, shot) => {
		const errors = [];
		p.on("pageerror", (error) => errors.push(error.message));
		await p.emulateMedia({ colorScheme: "dark" });
		const rail = p.locator(".qt-rail").first();
		const toggle = rail.locator(".qp-rail-toggle");
		const projects = p.locator("[data-coding-places] .qp-rail-icon");
		const openRail = async () => {
			if (!(await rail.isVisible()))
				await p
					.getByRole("button", { name: "Projects and sessions" })
					.first()
					.click();
			await toggle.waitFor();
		};
		for (const width of [1280, 390]) {
			await p.setViewportSize({ width, height: 800 });
			await openRail();
			await projects.first().waitFor();
			const otherRows = p
				.locator("[data-coding-places] [data-coding-item]:visible")
				.filter({ hasNot: p.locator(".qp-rail-icon") });
			const others = await otherRows.count();
			await toggle.press("Enter");
			await projects.first().waitFor({ state: "hidden" });
			assert.equal(await projects.filter({ visible: true }).count(), 0);
			assert.equal(await otherRows.count(), others);
			assert.equal(await toggle.getAttribute("aria-expanded"), "false");
			await shot(`live/groups-rail-${width}`, width, 800);
			await p.reload();
			await p
				.locator(".qt-rail:visible, [data-coding-rail-open]:visible")
				.first()
				.waitFor();
			await openRail();
			await rail.locator('[aria-label="Expand projects"]').waitFor();
			await toggle.press("Space");
			await projects.first().waitFor();
		}
		await rail.getByRole("button", { name: "New Coordinator project" }).click();
		const picker = p.locator(".qp-sheet[data-new=false]");
		const firstCard = picker.locator(".qp-grid > div").first();
		await firstCard.waitFor();
		const sample = await firstCard.locator(".qp-card-title > span").innerText();
		for (const width of [1440, 390, 320]) {
			await p.setViewportSize({ width, height: 800 });
			for (const filtering of [false, true]) {
				if (filtering) {
					await picker
						.getByRole("button", { name: "Search projects", exact: true })
						.click();
					await picker
						.getByLabel("Search projects", { exact: true })
						.fill(sample);
				}
				await firstCard.locator(":scope > button").hover();
				const spacing = await picker.evaluate((el) => {
					const top = el
						.querySelector(".qp-library-top")
						.getBoundingClientRect();
					const list = el
						.querySelector(".qp-project-group")
						.getBoundingClientRect();
					return [list.top - top.bottom, el.scrollWidth - el.clientWidth];
				});
				assert.ok(
					spacing[0] >= 15 && spacing[1] <= 1,
					JSON.stringify({ width, filtering, spacing }),
				);
				if (filtering) {
					const input = picker.getByLabel("Search projects", { exact: true });
					await input.press("Escape");
					await input.press("Escape");
					await picker
						.getByRole("button", { name: "Search projects", exact: true })
						.waitFor();
				}
			}
		}
		await picker.locator(".qp-dismiss").click();
		await openRail();
		await rail.locator("button").first().click();
		const list = p.locator(".qp-page");
		const group = list
			.locator(".qp-project-group")
			.filter({ has: p.getByRole("heading", { name: /^Recent / }) });
		const heading = group.locator("h3 button");
		const card = group.locator(".qp-grid > div").first();
		const name = await card.locator(".qp-card-title > span").innerText();
		assert.ok(name);
		for (const width of [390, 320, 1280]) {
			await p.setViewportSize({ width, height: 800 });
			await card.locator(":scope > button").hover();
			const menu = card.locator(".qp-card-menu button");
			const rect = await menu.boundingBox();
			await menu.hover();
			const icon = await menu.locator("svg").boundingBox();
			assert.deepEqual(await menu.boundingBox(), rect);
			assert.ok(
				Math.abs(rect.x + rect.width / 2 - icon.x - icon.width / 2) < 1,
			);
			assert.ok(
				Math.abs(rect.y + rect.height / 2 - icon.y - icon.height / 2) < 1,
			);
			assert.equal(
				await list.evaluate((el) => el.scrollWidth - el.clientWidth),
				0,
			);
		}
		await heading.press("Enter");
		await group.locator(".qp-grid").waitFor({ state: "detached" });
		await shot("live/groups-closed", 1280, 800);
		await p.reload();
		await group.locator('button[aria-expanded="false"]').waitFor();
		await list
			.getByRole("button", { name: "Search projects", exact: true })
			.click();
		const search = list.getByLabel("Search projects", { exact: true });
		await search.fill(name);
		// The accessible name holds everything the card shows: its title, then its time.
		await list
			.getByRole("button", { name: new RegExp(`^${name} \\S`) })
			.first()
			.waitFor();
		await search.press("Escape");
		await group.locator('button[aria-expanded="false"]').waitFor();
		await heading.press("Space");
		await card.waitFor();
		assert.deepEqual(errors, []);
		console.log(
			"PASS project groups, search, persisted sidebar collapse and centered card menus",
		);
	});
}
if (import.meta.main)
	await suite(
		{
			navigation,
			groups,
			pendingInput,
			longPendingInput: () => pendingInput("Cedar long pending input"),
			schedule,
			preferences,
			sources,
			draft,
			largeBatch,
		},
		["preferences", "draft", "schedule"],
	);
