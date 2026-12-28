import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { port, run, suite } from "./browser.mjs";

async function delegation() {
	assert.equal(port, "8917", "Secondary lab only");
	await run(async (p) => {
		const errors = [];
		const browser = p.context();
		const attach = () => {
			p.setDefaultTimeout(12000);
			p.on("pageerror", (e) => errors.push(e.message));
		};
		attach();
		const button = (label) =>
			p.getByRole("button", { name: label, exact: true }).first();
		const click = (label) => button(label).click();
		const main = () => p.locator(".qp-main .qp-frame");
		const panel = () => p.locator(".qp-columns > aside");
		async function ask(text) {
			const box = main().locator("[role=textbox]").first();
			await box.fill(text);
			await box.press("Enter");
		}
		async function advanced() {
			await click("Project settings");
			await click("Advanced");
			const panel = p.locator(".qp-automation");
			if (!(await panel.evaluate((e) => e.open)))
				await panel.locator("summary").click();
		}
		try {
			await click("New Coordinator project");
			await click("New project");
			await p
				.getByLabel("Project name", { exact: true })
				.fill(`Harbor lab ${Date.now()}`);
			await click("Create project");
			await click("Start coordinator");
			await main().locator("[role=textbox]").first().waitFor();
			await advanced();
			const automatic = p.getByRole("switch", {
				name: "Start new threads automatically",
			});
			assert.equal(await automatic.isChecked(), false);
			await click("Save settings");
			await p.locator(".qp-settings").waitFor({ state: "hidden" });
			await ask("Review only Harbor");
			await button("Approve and start").waitFor();
			assert.equal(await panel().locator(".qp-item").count(), 0);
			await click("Dismiss");
			console.log("PASS default approval gate");
			await advanced();
			await automatic.check();
			await click("Save settings");
			await p.locator(".qp-settings").waitFor({ state: "hidden" });
			await ask("Start Harbor checks");
			await panel()
				.locator(".qp-batches")
				.getByText(/Running/)
				.first()
				.waitFor();
			const url = p.url();
			await panel().locator(".qp-item").first().waitFor();
			await p.close();
			assert.equal(browser.pages().length, 0);
			if (process.env.PROJECT_RESTART === "1") {
				for (const action of ["stop", "start"]) {
					const result = spawnSync(
						process.execPath,
						["scripts/e2e/lab.mjs", action],
						{ timeout: 60000 },
					);
					assert.equal(result.status, 0, action);
				}
				console.log("PASS lab restart while closed");
			}
			const closed = Date.now();
			await new Promise((r) => setTimeout(r, 17000));
			p = await browser.newPage();
			attach();
			await p.goto(url);
			await main()
				.getByText(/Consolidated Harbor evidence/)
				.first()
				.waitFor({ timeout: 10000 });
			await panel().locator(".qp-item").nth(2).waitFor();
			assert.equal(await panel().locator(".qp-item").count(), 3);
			console.log(
				"PASS background batch with 3 unique threads and summary",
				closed,
				Date.now(),
			);
			await p.getByRole("tab", { name: "Context", exact: true }).click();
			await panel()
				.getByText("Summarize Harbor", { exact: true })
				.last()
				.click();
			await panel()
				.getByText("Both inputs verified.", { exact: true })
				.waitFor();
			console.log("PASS downstream worker received both reports");
			await p.getByRole("tab", { name: "Threads", exact: true }).click();
			await ask("Follow up on Check Harbor dependencies");
			await main()
				.getByText(/Consolidated Harbor evidence/)
				.nth(1)
				.waitFor({ timeout: 20000 });
			assert.equal(await panel().locator(".qp-item").count(), 3);
			console.log("PASS existing thread reused");
			await ask("We decided on a release color");
			await panel()
				.getByText(/Review memory/)
				.click();
			await panel().getByText("Accept note").click();
			await panel().getByText("Accept note").waitFor({ state: "hidden" });
			await panel()
				.locator(".qp-library > article")
				.getByText("Release color is blue.", { exact: true })
				.waitFor();
			await p.getByRole("tab", { name: "Threads", exact: true }).click();
			await ask("Schedule every Monday at nine");
			await panel()
				.getByText(/Review schedule/)
				.click();
			await click("Review schedule");
			assert.equal(
				await panel().getByLabel("Repeat").getAttribute("data-choice"),
				"Weekly",
			);
			await click("Approve schedule");
			await panel()
				.getByText(/Weekly · Scheduled/)
				.waitFor();
			await click("Delete");
			await click("Confirm delete");
			console.log("PASS reviewable memory and schedule proposal with cleanup");
			await p.getByRole("tab", { name: "Threads", exact: true }).click();
			await ask("Start an interruptible example");
			await panel()
				.locator('.qp-item [aria-label="Working"]')
				.first()
				.waitFor();
			await ask("Stop all workers");
			await button("Confirm stop").waitFor();
			assert.equal(
				await panel()
					.getByText(/Stopped by you/)
					.count(),
				0,
			);
			await click("Confirm stop");
			await panel().getByText("Stopped by you.", { exact: true }).waitFor();
			console.log("PASS scoped stop only after confirmation");
			assert.deepEqual(errors, []);
		} catch (e) {
			if (!p.isClosed()) {
				console.log((await p.locator("body").innerText()).slice(-1350));
				await p.screenshot({ path: ".review/live/coordinator-error.png" });
			}
			throw e;
		}
	});
}
async function recovery() {
	assert.equal(port, "8918");
	const name = `Recovery ${Date.now().toString().slice(-7)}`;
	const click = (p, name) =>
		p.getByRole("button", { name, exact: true }).first().click();
	const thread = (p, title) =>
		p.locator(".qp-item").filter({ hasText: title }).click();
	await run(async (p, shot) => {
		await click(p, "New Coordinator project");
		await click(p, "New project");
		await p.getByLabel("Project name", { exact: true }).fill(name);
		await click(p, "Create project");
		await click(p, "Project settings");
		await p.locator(".qp-prefs input[type=number]").fill("1");
		await p.locator(".qp-prefs textarea").first().fill("Use revision A");
		await click(p, "Save settings");
		await p.getByRole("tab", { name: "Context", exact: true }).click();
		await p.getByText("Use revision A", { exact: true }).waitFor();
		await p.getByRole("tab", { name: "Threads", exact: true }).click();
		await click(p, "+ New thread");
		await p
			.getByLabel("Assignments", { exact: true })
			.fill("Review layout\nReview navigation");
		await click(p, "Start 2 threads");
		await p.locator(".qp-item").nth(1).waitFor();
		await p
			.locator(".qp-columns aside")
			.getByText(/Queued · 1/)
			.waitFor();
		await shot("after/recovery-queued");
		await click(p, "Project settings");
		await p.locator(".qp-prefs textarea").first().fill("Use revision B");
		await click(p, "Save settings");
		await p.getByRole("tab", { name: "Context", exact: true }).click();
		await p.getByText("Use revision B", { exact: true }).waitFor();
	});
	for (const action of ["stop", "start"])
		execFileSync(process.execPath, ["scripts/e2e/lab.mjs", action], {
			timeout: 45000,
		});
	await run(async (p, shot) => {
		await click(p, "New Coordinator project");
		await click(p, name);
		await thread(p, "Review layout");
		const side = p.locator(".qp-columns aside");
		const box = side.locator(".qp-frame [role=textbox]").first();
		await box.fill("Review on a phone.");
		await box.press("Enter");
		await side.getByText(/Checked the requested viewport/).waitFor();
		await click(p, "Thread controls");
		await p
			.getByRole("menuitem", { name: "Thread details", exact: true })
			.click();
		await side.getByText("Review worker report").click();
		await click(p, "Load latest answer");
		await p.waitForFunction(() =>
			document.querySelector("[aria-label=Report]")?.value.includes("Checked"),
		);
		await click(p, "Save report");
		await side.getByText(/Saved report/).waitFor();
		await click(p, "‹ Threads");
		await thread(p, "Review navigation");
		await side.getByText(/Please confirm which viewport/).waitFor();
		assert.equal(await side.getByText(/Use revision A/).count(), 1);
		assert.equal(await side.getByText(/Use revision B/).count(), 0);
		await shot("after/resumed-queue");
		await p.reload();
		await thread(p, "Review navigation");
		await side.getByText(/Please confirm which viewport/).waitFor();
		assert.equal(
			await side.getByText(/Please confirm which viewport/).count(),
			1,
		);
		console.log(
			"PASS approved queue survived server restart, pinned context version, single delivery",
		);
	});
}

async function reconnect() {
	assert.equal(port, "8918", "Restart only the disposable lab");
	await run(async (p) => {
		const click = (name) =>
			p.getByRole("button", { name, exact: true }).first().click();
		const rows = p.locator(".qp-item");
		const approve = p.getByRole("button", {
			name: "Approve and start",
			exact: true,
		});
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name", { exact: true })
			.fill(`Reconnect ${Date.now()}`);
		await click("Create project");
		await click("Start coordinator");
		const box = p.locator(".qp-main [role=textbox]").first();
		await box.fill("Delegate two Cedar checks in parallel.");
		await box.press("Enter");
		await approve.waitFor({ timeout: 30000 });
		const url = p.url();
		const restart = (action) =>
			execFileSync(process.execPath, ["scripts/e2e/lab.mjs", action], {
				timeout: 60000,
			});
		restart("stop");
		try {
			await p.waitForTimeout(4000);
		} finally {
			restart("start");
		}
		await approve.waitFor({ timeout: 45000 });
		assert.equal(p.url(), url);
		assert.equal(await rows.count(), 0);
		await approve.click({ timeout: 45000 });
		await p
			.locator(".qp-main")
			.getByText("Consolidated Harbor evidence received.", { exact: true })
			.first()
			.waitFor({ timeout: 60000 });
		assert.equal(await rows.count(), 2);
		await p.reload();
		await rows.nth(1).waitFor();
		assert.equal(await rows.count(), 2);
		assert.equal(await approve.count(), 0);
		console.log(
			"PASS open tab reconnected, preserved approval and dispatched exactly two threads",
		);
	});
}
if (import.meta.main)
	await suite({ delegation, recovery, reconnect }, ["delegation"]);
