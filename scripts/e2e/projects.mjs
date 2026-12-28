import { pickOption, port, projectAction, run } from "./browser.mjs";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, sep } from "node:path";
import assert from "node:assert/strict";

assert.equal(port, "8917", "Use the isolated package lab only");
await run(async (p, shot) => {
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	p.setDefaultTimeout(9500);
	const button = (name) => p.getByRole("button", { name, exact: true }).first();
	const click = (name) => button(name).click();
	const side = p.locator(".qp-columns aside");
	const workspace = p.locator(".qp-workspace");
	const rail = p.locator(".qt-rail>button").first();
	const thread = (name) =>
		side.locator(".qp-item").filter({ hasText: name }).first().click();
	const take = (name) => shot(`after/${name}`);
	const expect = async (text) =>
		p.getByText(text, { exact: true }).first().waitFor();
	const wait = (ms) => p.waitForTimeout(ms);
	const step = (n) => console.log("PASS", n);
	await rail.waitFor();
	assert.equal(await p.locator(".qt-rail").count(), 1);
	assert.equal(
		await p.locator("html").getAttribute("data-quangthai-light"),
		"nightowl",
	);
	if (!(await p.getByText(/Release planning [0-9]+/).count()))
		await take("light-1440");
	await p.emulateMedia({ colorScheme: "dark" });
	if (!(await p.getByText(/Release planning [0-9]+/).count()))
		await take("ink-1440");
	step("sidebar and theme");
	await click("New Coordinator project");
	await click("New project");
	const name = `Release planning ${Date.now().toString().slice(-5)}`;
	await p.getByLabel("Project name", { exact: true }).fill(name);
	await take("create-project");
	await click("Create project");
	await expect("Start coordinator");
	await take("empty");
	const shared = process.env.PROJECT_FOLDER_E2E === "1";
	if (shared) {
		const folder = mkdtempSync(join(tmpdir(), "roam-e2e-"));
		writeFileSync(
			join(folder, "example.ts"),
			"export const fixtureCode = 428;",
		);
		writeFileSync(join(folder, ".env"), "blocked=true");
		await click("Link repository or folder");
		await p
			.getByRole("combobox")
			.filter({ visible: true })
			.first()
			.fill(folder + sep);
		await p
			.getByRole("option")
			.filter({ hasText: basename(folder) })
			.first()
			.click();
		await expect("Unlink folder");
		await p.reload();
		await expect("Unlink folder");
		assert.ok(
			(await p.locator(".qp-repository").first().innerText()).includes(
				basename(folder),
			),
		);
		step("working folder survives reload");
	}
	await click("Project settings");
	await p
		.locator(".qp-prefs textarea")
		.first()
		.fill("Use the existing visual design.");
	await click("Memory");
	await p
		.locator(".qp-prefs textarea")
		.last()
		.fill("Review the phone layout first.");
	await click("General");
	if (shared)
		assert.equal(
			await p.locator(".qp-prefs input[type=number]").isDisabled(),
			true,
		);
	else await p.locator(".qp-prefs input[type=number]").fill("1");
	await take("project-settings");
	await click("Save settings");
	await p.getByRole("tab", { name: "Context", exact: true }).click();
	await expect("Review the phone layout first.");
	await click("Add to project");
	await p.getByRole("menuitem", { name: "New document", exact: true }).click();
	await p.getByLabel("Document name").fill(`Release plan ${name.slice(-5)}`);
	await p.getByLabel("Document content").fill("Check the reading order.");
	await click("Create document");
	await click("Pin");
	await expect("Unpin");
	await take("pinned");
	step("context");
	await p.getByRole("tab", { name: "Threads", exact: true }).click();
	await click("Start coordinator");
	const inputPlan = p.locator(".qp-main .qp-frame [role=textbox]").first();
	assert.equal(
		await p.getByRole("button", { name: "Review proposals" }).count(),
		0,
	);
	assert.equal(await p.locator(".qp-tools").count(), 0);
	await inputPlan.fill(
		"Plan the work below for the next release. Check release notes and review onboarding.",
	);
	await inputPlan.press("Enter");
	await p.locator(".qp-review-answer").waitFor();
	await take("suggestion");
	await click("Show original");
	await p
		.locator(".qp-main")
		.getByText(/TASK: Review onboarding/)
		.first()
		.waitFor();
	await click("Show summary");
	await p.locator(".qp-suggestion li").nth(1).waitFor();
	await click("Review proposals");
	await p.locator(".qp-proposals li").nth(1).waitFor();
	await click("Edit tasks");
	const tasks = p.getByLabel("Assignments", { exact: true });
	assert.equal(
		await tasks.inputValue(),
		"Check release notes\nReview onboarding",
	);
	const fills = await side
		.locator(".qp-submit button:enabled")
		.evaluateAll((buttons) =>
			buttons.map((b) => getComputedStyle(b).backgroundColor),
		);
	assert.equal(fills.length, 2);
	assert.notEqual(fills[0], fills[1]);
	await take("proposals");
	await click("Save draft");
	await side.locator(".qp-item").nth(1).waitFor();
	step("real coordinator plan");
	await side.getByLabel("Search threads").fill("notes");
	assert.equal(await side.locator(".qp-item:visible").count(), 1);
	await take("search");
	await side.getByLabel("Search threads").fill("");
	await side.locator(".qp-group summary").first().click();
	assert.equal(await side.locator(".qp-item:visible").count(), 0);
	await side.locator(".qp-group summary").first().click();
	await thread("Check release notes");
	await click("Create worker session");
	await click("Thread controls");
	await p
		.getByRole("menuitem", { name: "Thread details", exact: true })
		.click();
	await click("Queue assignment");
	await click("Send assignment");
	await side
		.getByText(/Please confirm which viewport/)
		.first()
		.waitFor();
	await pickOption(side.getByLabel("Review status"), "Waiting on you");
	await take("worker-question");
	await click("‹ Threads");
	await thread("Review onboarding");
	await click("Create worker session");
	await click("Thread controls");
	await p
		.getByRole("menuitem", { name: "Thread details", exact: true })
		.click();
	await click("Queue assignment");
	await expect("Attempt 1 · Queued");
	await take("queued");
	step("second worker waits");
	await click("‹ Threads");
	await thread("Check release notes");
	const box = side.locator(".qp-frame [role=textbox]").first();
	await box.fill("Check 390 pixels only.");
	await box.press("Enter");
	await side
		.getByText(/Checked the requested viewport/)
		.first()
		.waitFor();
	assert.equal(
		await p.locator(".qp-main").getByText("Check 390 pixels only.").count(),
		0,
	);
	await take("conversation");
	await click("‹ Threads");
	await inputPlan.fill("Follow up on release notes");
	await inputPlan.press("Enter");
	await p.locator(".qp-review-answer").waitFor();
	await click("Review proposals");
	assert.equal(
		await p.getByLabel("Follow-up", { exact: true }).inputValue(),
		"Check keyboard focus.",
	);
	assert.ok(
		await p.getByLabel("Worker destination").getAttribute("data-choice"),
	);
	await take("route");
	await click("Send to worker");
	await side.getByText("Check keyboard focus.", { exact: true }).waitFor();
	await side
		.getByText(/Checked the requested viewport/)
		.nth(1)
		.waitFor();
	await take("routed");
	await click("Thread controls");
	await p
		.getByRole("menuitem", { name: "Thread details", exact: true })
		.click();
	assert.equal(await side.locator(".qp-run").count(), 1);
	await side.locator(".qp-run summary").first().click();
	await click("Load latest answer");
	await p.waitForFunction(() =>
		document
			.querySelector("[aria-label=Report]")
			?.value.includes("Checked the requested viewport"),
	);
	await side.getByLabel("Files and evidence").fill("Worker transcript");
	await side
		.getByLabel("Risks and next steps")
		.fill("Review on a physical phone");
	await take("result");
	await click("Save report");
	await side
		.getByText(/Saved report/)
		.first()
		.click();
	await click("Send to coordinator");
	await click("‹ Threads");
	await p
		.locator(".qp-main")
		.getByText(/Worker report for Check release notes/)
		.first()
		.waitFor();
	await p
		.locator(".qp-main")
		.getByText(/Checked the requested viewport/)
		.first()
		.waitFor();
	await p
		.locator(".qp-main")
		.getByText(/Report received by the coordinator/)
		.first()
		.waitFor();
	await p
		.locator(".qp-main")
		.getByText(/Review on a physical phone/)
		.first()
		.waitFor();
	await take("relay-confirmed");
	await thread("Check release notes");
	await click("Thread controls");
	await p
		.getByRole("menuitem", { name: "Thread details", exact: true })
		.click();
	await pickOption(side.getByLabel("Review status"), "Resolved");
	await click("‹ Threads");
	await expect("Resolved · 1");
	await take("resolved");
	await thread("Check release notes");
	await click("Reopen");
	await click("‹ Threads");
	await thread("Review onboarding");
	await click("Thread controls");
	await p
		.getByRole("menuitem", { name: "Thread details", exact: true })
		.click();
	await expect("Attempt 1 · Reserved");
	await click("Cancel attempt");
	await click("New attempt");
	await expect("Attempt 2 · Reserved");
	step("review, reopen, queue release, cancel, retry");
	await p.reload();
	await workspace.first().waitFor();
	await p.getByRole("tab", { name: "Context", exact: true }).click();
	await expect("Unpin");
	await expect("Use the existing visual design.");
	await p.getByRole("tab", { name: "Threads", exact: true }).click();
	await side.getByLabel("View options").click();
	await p.getByRole("menuitem", { name: "Filter status", exact: true }).click();
	await p.getByRole("menuitem", { name: "Resolved", exact: true }).click();
	await expect("No matching threads.");
	await p.getByRole("menuitem", { name: "Filter status", exact: true }).click();
	await p.getByRole("menuitem", { name: "All states", exact: true }).click();
	await p.keyboard.press("Escape");
	await side.locator('[aria-label="View options"]:focus').waitFor();
	await side.getByLabel("Search threads").focus();
	await p.keyboard.press("Tab");
	assert.equal(
		await p.evaluate(() => document.activeElement.getAttribute("aria-label")),
		"+ New thread",
	);
	await p.keyboard.press("Tab");
	assert.equal(
		await p.evaluate(() => document.activeElement.getAttribute("aria-label")),
		"View options",
	);
	await wait(300);
	assert.deepEqual(errors, []);
	step("reload, filter and keyboard");
	const destination = p.url();
	const source = `Web ${Date.now()}`;
	await click("New Coordinator project");
	await click("New project");
	await p.getByLabel("Project name", { exact: true }).fill(source);
	await click("Create project");
	await click("Start coordinator");
	const sender = p.url();
	const panel = p.locator(".qp-mail-panel");
	const compose = async (target) => {
		await projectAction(p, "Project messages");
		await pickOption(panel.getByLabel("Destination project"), target);
		await panel
			.getByLabel("Project message", { exact: true })
			.fill("What changed?");
	};
	await compose(name);
	assert.equal(await p.locator(".qp-main [data-composer]:visible").count(), 0);
	await click("Deny");
	await panel.getByText(/Message · Denied/).waitFor();
	await pickOption(panel.getByLabel("Project action"), "Read context");
	await panel.getByText(/Enable access/).waitFor();
	await pickOption(panel.getByLabel("Project action"), "Message");
	await panel
		.getByLabel("Project message", { exact: true })
		.fill("Check the latest plan");
	await click("Allow once");
	await panel.getByText(/Message · Delivered/).waitFor({ timeout: 20000 });
	await panel
		.getByLabel("Project message", { exact: true })
		.fill("Confirm the plan");
	await click("Always allow");
	await panel
		.getByText(/Message · Delivered/)
		.nth(1)
		.waitFor({ timeout: 20000 });
	await p.goto(destination);
	await compose(source);
	await button("Send message").waitFor();
	await click("Project settings");
	await click("Environment");
	await p
		.getByRole("switch", { name: /Let this project and other projects/ })
		.uncheck();
	if (shared)
		await p
			.getByRole("switch", {
				name: /Allow other projects to read repository files/,
			})
			.check();
	await p
		.getByRole("switch", { name: /Allow other projects to manage threads/ })
		.check();
	await click("Save settings");
	await p.getByRole("tab", { name: "Context", exact: true }).click();
	await side.getByText(/Working folder/).waitFor();
	await p.goto(sender);
	await projectAction(p, "Project messages");
	await pickOption(panel.getByLabel("Destination project"), name);
	await panel.getByText(/Messaging is off/).waitFor();
	assert.deepEqual(errors, []);
	step(
		"project messaging, denial, context isolation, replies, bidirectional grant and revocation",
	);
	const action = panel.getByLabel("Project action");
	if (shared) {
		await pickOption(action, "Repository");
		await button("example.ts").waitFor();
		assert.equal(await button(".env").count(), 0);
		await panel.getByLabel("Find files").fill("fixtureCode");
		await click("Search all text");
		await panel.getByText(/Complete .*1 files searched/).waitFor();
		await panel.locator(".qp-entry").first().click();
		await panel
			.locator("pre")
			.filter({ hasText: "fixtureCode = 428" })
			.waitFor();
		await panel.getByLabel("Repository path").fill("../outside");
		await panel.getByRole("button", { name: "Open", exact: true }).click();
		await panel.getByText(/safe relative path/).waitFor();
		step("repository search, preview and path boundary");
	}
	await pickOption(action, "Manage threads");
	const remote = panel.getByLabel("Remote thread");
	await pickOption(remote, /Check release notes/);
	await click("Rename thread");
	await panel.getByLabel("New thread name").fill("Reviewed release notes");
	await click("Confirm rename");
	await expect("Thread renamed.");
	await click("Archive thread");
	await click("Confirm archive");
	await expect("Thread archived.");
	await click("Restore thread");
	await click("Confirm restore");
	await expect("Thread restored.");
	await p.goto(destination);
	await side
		.locator(".qp-item")
		.filter({ hasText: "Reviewed release notes" })
		.waitFor();
	assert.deepEqual(errors, []);
	step("remote worker rename, archive and restore");
});
