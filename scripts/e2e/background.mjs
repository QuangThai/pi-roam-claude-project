import { port, projectAction, run, suite } from "./browser.mjs";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, sep } from "node:path";

async function closedTabs() {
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
		const dest = await create(name);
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
		await p.getByText("Unlink folder", { exact: true }).first().waitFor();
		await click("Project settings");
		await click("Environment");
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
		await p.getByText("Repositories", { exact: true }).waitFor();
		await p.getByText("Working folder settings", { exact: true }).click();
		await p.getByText("Browse repository files", { exact: true }).click();
		const own = p.locator(".qp-columns aside .qp-remote");
		await own.getByLabel("Repository path").fill("example.ts");
		await own.getByRole("button", { name: "Open", exact: true }).click();
		await own.locator("pre").filter({ hasText: "fixtureCode = 428" }).waitFor();
		console.log("PASS current project reads its own linked folder");
		await p.getByRole("tab", { name: "Threads", exact: true }).click();
		await click("+ New thread");
		await p.getByLabel("Assignments", { exact: true }).fill("Original title");
		await click("Save draft");
		await p.locator(".qp-item").filter({ hasText: "Original title" }).waitFor();
		await create(`Source ${Date.now()}`);
		await click("Start coordinator");

		const url = p.url();
		const main = p.locator(".qp-main");
		await projectAction(p, "Project messages");
		await p
			.getByRole("button", { name: "Pause background actions" })
			.waitFor({ timeout: 7000 })
			.catch(async (e) => {
				console.log((await main.innerText()).slice(0, 400));
				throw e;
			});
		await p.getByRole("button", { name: "Close project panel" }).click();
		const box = main.locator(".qp-frame [role=textbox]").first();
		await box.fill(`Background delay. Read file example.ts in project ${name}`);
		await box.press("Enter");
		await main
			.getByText(/Background delay/)
			.first()
			.waitFor();
		await p.waitForTimeout(350);
		assert.equal(await main.getByText(/Project observation/).count(), 0);
		const closed = Date.now();
		const browser = p.context();
		await p.close();
		assert.equal(browser.pages().length, 0);
		await new Promise((r) => setTimeout(r, 11500));
		const opened = Date.now();
		const check = await browser.newPage();
		await check.goto(url);
		await check.locator(".qp-main .qp-frame").waitFor();
		await projectAction(check, "Project messages");
		const delivery = check.locator(".qp-mail-panel time");
		await delivery.waitFor({ timeout: 4500 }).catch(async (e) => {
			console.log((await check.locator(".qp-main").innerText()).slice(-560));
			throw e;
		});
		const at = Date.parse(await delivery.getAttribute("datetime"));
		assert.ok(
			at > closed && at < opened,
			"Delivery must happen while the only page is closed",
		);
		assert.equal(
			await check
				.getByText("Found the fixture value 428.", { exact: true })
				.count(),
			1,
		);
		console.log("PASS read and follow-up with zero open tabs", {
			closed,
			at,
			opened,
		});
		await check
			.getByRole("button", { name: "Pause background actions" })
			.click();
		await check
			.getByRole("button", { name: "Resume background actions" })
			.waitFor();
		await check.reload();
		await projectAction(check, "Project messages");
		await check
			.getByRole("button", { name: "Resume background actions" })
			.click();
		await check
			.getByRole("button", { name: "Pause background actions" })
			.waitFor();
		console.log("PASS pause, reload and resume");

		await check.getByRole("button", { name: "Close project panel" }).click();
		const draft = check.locator(".qp-main .qp-frame [role=textbox]").first();
		await draft.fill(
			"Background delay. Rename thread Original title to Updated title in project " +
				name,
		);
		await draft.press("Enter");
		await check
			.getByText(/Background delay. Rename/)
			.first()
			.waitFor();
		await check.waitForTimeout(450);
		await check.close();
		assert.equal(browser.pages().length, 0);
		await new Promise((r) => setTimeout(r, 8000));
		const confirm = await browser.newPage();
		await confirm.goto(dest);
		await confirm
			.locator(".qp-item")
			.filter({ hasText: "Original title" })
			.waitFor();
		assert.equal(
			await confirm
				.locator(".qp-item")
				.filter({ hasText: "Updated title" })
				.count(),
			0,
		);
		await confirm.goto(url);
		await confirm
			.locator(".qp-confirm")
			.filter({ hasText: "Confirm rename" })
			.waitFor({ timeout: 8000 });
		console.log("PASS no state change without explicit consent while closed");
		const reply = confirm.locator(".qp-main .qp-frame [role=textbox]").first();
		await reply.fill("Xác nhận đổi tên");
		await reply.press("Enter");
		await confirm
			.getByText("Xác nhận đổi tên", { exact: true })
			.first()
			.waitFor();
		await confirm.waitForTimeout(350);
		await confirm.close();
		assert.equal(browser.pages().length, 0);
		await new Promise((r) => setTimeout(r, 6800));
		const result = await browser.newPage();
		await result.goto(dest);
		await result
			.locator(".qp-item")
			.filter({ hasText: "Updated title" })
			.waitFor({ timeout: 8000 });
		console.log(
			"PASS explicitly confirmed action finished while source was closed",
		);
		assert.deepEqual(errors, []);
	});
}
async function messages() {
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
		const dest = await create(name);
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
		await p.getByText("Unlink folder", { exact: true }).first().waitFor();
		await click("Project settings");
		await click("Environment");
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
		await p.getByText("Repositories", { exact: true }).waitFor();
		await p.getByRole("tab", { name: "Threads", exact: true }).click();
		await click("+ New thread");
		await p.getByLabel("Assignments", { exact: true }).fill("Original title");
		await click("Save draft");
		await p.locator(".qp-item").filter({ hasText: "Original title" }).waitFor();
		await create(`Source ${Date.now()}`);
		await click("Start coordinator");
		const main = p.locator(".qp-main");
		const send = async (message) => {
			const box = main.locator(".qp-frame [role=textbox]").first();
			await box.fill(message);
			await box.press("Enter");
		};
		await send(`Read file example.ts in project ${name}`);
		await main
			.getByText("Found the fixture value 428.", { exact: true })
			.waitFor({ timeout: 20000 });
		console.log("PASS chat file read and agent reply");
		const rename = `Rename thread Original title to Updated title in project ${name}`;
		await send(rename);
		await main.locator(".qp-confirm").waitFor();
		await send("Cancel this request");
		await main.getByText(/Previous request cancelled/).waitFor();
		await send(rename);
		await main.locator(".qp-confirm").waitFor();
		await send("Xác nhận đổi tên");
		await main
			.locator(".qp-action-note")
			.filter({ hasText: "Completed" })
			.waitFor();
		await p.goto(dest);
		await p.locator(".qp-item").filter({ hasText: "Updated title" }).waitFor();
		assert.deepEqual(errors, []);
		console.log(
			"PASS chat cancellation, Vietnamese confirmation and persisted rename",
		);
	});
}
if (import.meta.main)
	await suite({ closedTabs, messages }, ["closedTabs", "messages"]);
