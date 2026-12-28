import { pickOption, port, projectAction, run } from "./browser.mjs";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

assert.equal(port, "8917", "Run only on the secondary lab");
await run(async (p) => {
	const errors = [],
		browser = p.context(),
		stamp = Date.now();
	const init = () => {
		p.setDefaultTimeout(18000);
		p.on("pageerror", (e) => errors.push(e.message));
	};
	init();
	const click = (name) =>
		p.getByRole("button", { name, exact: true }).first().click();
	const chat = () => p.locator(".qp-main .qp-frame");
	const box = () => chat().locator("[role=textbox]").first();
	const wf = () => p.locator(".qp-flow");
	const create = async (name) => {
		await click("New Coordinator project");
		await click("New project");
		await p.getByLabel("Project name", { exact: true }).fill(name);
		await click("Create project");
		await click("Start coordinator");
		await box().waitFor();
		return p.url();
	};
	const enable = async () => {
		await click("Project settings");
		await click("Environment");
		const input = p.getByRole("switch", { name: "Accept delegated work" });
		assert.equal(await input.isChecked(), false);
		await input.check();
		await click("Save settings");
		await p.locator(".qp-settings").waitFor({ state: "hidden" });
	};
	const open = async () => {
		await projectAction(p, "Project messages");
		await p.getByRole("button", { name: "Workflows", exact: true }).click();
	};
	try {
		const a = await create(`Orchid${stamp}`);
		await enable();
		const b = await create(`Delta${stamp}`);
		const s = await create(`Source${stamp}`);
		await open();
		await click("New workflow");
		await pickOption(p.getByLabel("Project for task 1"), `Delta${stamp}`);
		await p.getByLabel("Assignment 1").fill("Do not dispatch");
		await click("Review workflow");
		await wf()
			.getByText(/Enable messaging in both projects/)
			.waitFor({ timeout: 8000 });
		await p.goto(b);
		await box().waitFor();
		assert.equal(await p.locator(".qp-item").count(), 0);
		console.log("PASS opt-in required and no denied work");
		await enable();
		await p.goto(s);
		await box().waitFor();
		await box().fill(
			`Delegate these checks to Orchid${stamp} and Delta${stamp}`,
		);
		await box().press("Enter");
		await wf().getByText("Task 2").waitFor();
		assert.equal(
			await p.getByLabel("Assignment 2").inputValue(),
			"Verify upstream code",
		);
		assert.equal(
			await p.getByLabel("Dependency for task 2").getAttribute("data-choice"),
			"0",
		);
		await p.getByLabel("Workflow name").fill("Release check");
		await click("Back to messages");
		await click("Workflows");
		assert.equal(
			await p.getByLabel("Workflow name").inputValue(),
			"Release check",
		);
		await click("Review workflow");
		await wf().getByText("Approve workflow").waitFor();
		console.log("PASS chat proposal, explicit destinations and dependency");
		// The unfinished workflow from before the proposal is still there.
		await click("Continue draft");
		assert.equal(
			await p.getByLabel("Assignment 1").inputValue(),
			"Do not dispatch",
		);
		await wf().getByRole("button", { name: "Cancel", exact: true }).click();
		await p.getByRole("button", { name: "New workflow" }).waitFor();
		console.log("PASS a proposal keeps an unfinished workflow");
		await click("Approve workflow");
		await wf()
			.getByText(/Release check · Running/)
			.waitFor();
		const closed = Date.now();
		await p.close();
		assert.equal(browser.pages().length, 0);
		if (process.env.PROJECT_RESTART === "1") {
			for (const action of ["stop", "start"]) {
				const res = spawnSync(
					process.execPath,
					["scripts/e2e/lab.mjs", action],
					{ timeout: 60000 },
				);
				assert.equal(res.status, 0, action);
			}
			console.log("PASS secondary restart with workflow pending");
		}
		await new Promise((r) => setTimeout(r, 25000));
		const opened = Date.now();
		p = await browser.newPage();
		init();
		await p.goto(s);
		await box().waitFor();
		await open();
		console.log((await wf().innerText()).slice(-650));
		await chat()
			.getByText("Workflow verified end to end.", { exact: true })
			.first()
			.waitFor({ timeout: 18000 });
		assert.equal(
			await chat()
				.getByText("Workflow verified end to end.", { exact: true })
				.count(),
			1,
		);
		await wf()
			.getByText(/Release check · Delivered/)
			.waitFor();
		const at = Date.parse(
			await wf().locator("time").first().getAttribute("datetime"),
		);
		assert.ok(
			at > closed && at < opened,
			"Delivery must occur with zero open tabs",
		);
		await click("Save report to memory");
		await wf().getByText("Saved to memory").waitFor();
		console.log("PASS closed-browser delivery and explicit memory save", {
			closed,
			at,
			opened,
		});
		for (const dest of [a, b]) {
			await p.goto(dest);
			await box().waitFor();
			await p.locator(".qp-item").first().waitFor();
			assert.equal(await p.locator(".qp-item").count(), 1);
			assert.ok(
				await p.locator('.qp-item [aria-label="Reports received"]').count(),
			);
		}
		assert.deepEqual(errors, []);
		console.log(
			"PASS one worker in each destination, no duplicate, no page errors",
		);
		await p.goto(s);
		await box().waitFor();
		await open();
		await click("New workflow");
		await pickOption(p.getByLabel("Project for task 1"), `Delta${stamp}`);
		await p.getByLabel("Assignment 1").fill("Must not run after revocation");
		await click("Review workflow");
		await wf().getByText("Approve workflow").waitFor();
		await p.goto(b);
		await box().waitFor();
		await click("Project settings");
		await click("Environment");
		await p.getByRole("switch", { name: "Accept delegated work" }).uncheck();
		await click("Save settings");
		await p.locator(".qp-settings").waitFor({ state: "hidden" });
		await p.goto(s);
		await box().waitFor();
		await open();
		await click("Approve workflow");
		await wf()
			.getByText(/Enable messaging in both projects/)
			.waitFor();
		await click("Discard");
		await wf()
			.getByText(/Must not run after revocation · Cancelled/)
			.waitFor();
		await p.goto(b);
		await box().waitFor();
		await p.locator(".qp-item").first().waitFor();
		assert.equal(await p.locator(".qp-item").count(), 1);
		assert.deepEqual(errors, []);
		console.log(
			"PASS revocation between review and approval, discard without dispatch",
		);
	} catch (e) {
		if (!p.isClosed()) {
			console.log((await p.locator("body").innerText()).slice(-1150));
			await p.screenshot({ path: ".review/live/workflow-error.png" });
		}
		throw e;
	}
});
