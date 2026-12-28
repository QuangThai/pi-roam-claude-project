import { port, run, suite } from "./browser.mjs";
import assert from "node:assert/strict";
import { atlas } from "./controls.mjs";

async function approval() {
	assert.ok(["8917", "8918"].includes(port));
	await run(async (p) => {
		const errors = [];
		p.on("pageerror", (e) => errors.push(e.message));
		const click = (name) =>
			p.getByRole("button", { name, exact: true }).first().click();
		const main = p.locator(".qp-main"),
			rows = p.locator(".qp-item");
		const ask = async (text) => {
			const b = main.locator("[role=textbox]").first();
			await b.fill(text);
			await b.press("Enter");
		};
		const capture = async (name) => {
			await p.waitForTimeout(500);
			await p.screenshot({ path: `.review/e2e/${name}.png` });
		};
		try {
			await p.emulateMedia({ colorScheme: "dark" });
			await p.setViewportSize({ width: 1280, height: 800 });
			await click("New Coordinator project");
			await click("New project");
			await p
				.getByLabel("Project name", { exact: true })
				.fill(`Cedar checks ${Date.now().toString().slice(-5)}`);
			await click("Create project");
			await click("Start coordinator");

			await ask("Delegate two Cedar checks in parallel.");
			await main
				.getByText("Approve and start", { exact: true })
				.waitFor({ timeout: 22000 });
			await capture("approve");
			assert.equal(await rows.count(), 0);
			assert.equal(
				await p.getByRole("button", { name: "Approve and start" }).count(),
				1,
			);
			await click("Approve and start");
			await rows.nth(1).waitFor();
			await main
				.getByText("Consolidated Harbor evidence received.", { exact: true })
				.first()
				.waitFor({ timeout: 40000 });
			console.log(
				"PASS approved natural list, exactly two workers and summary",
			);
			const receipt = main.locator(".qp-receipt").first();
			await receipt.getByText("2 thread reports").waitFor();
			const queries = await main
				.locator(".qp-frame")
				.first()
				.evaluate(async (frame) => {
					const row = document.createElement("div");
					row.dataset.rowKey = "test-non-user";
					const original = frame.querySelector;
					let scans = 0;
					frame.querySelector = function (selector) {
						if (selector.includes("data-row-key")) scans++;
						return original.call(this, selector);
					};
					try {
						frame.append(row);
						await Promise.resolve();
						row.remove();
						await Promise.resolve();
						return scans;
					} finally {
						delete frame.querySelector;
						row.remove();
					}
				});
			assert.equal(queries, 0, "Unrelated rows must not rescan reports");
			await receipt.getByText("Show original").click();
			await main
				.getByText(/^\[Batch results\]/)
				.first()
				.waitFor();
			await receipt.getByText("Show summary").click();
			await receipt
				.getByRole("button", { name: "Inspect Cedar colors" })
				.click();
			await p
				.locator(".qp-worker-head")
				.getByText("Inspect Cedar colors")
				.waitFor();
			const worker = p.locator(".qp-worker-pane");
			const draft = worker.locator("[role=textbox]").first();
			await draft.fill("Cedar unsent draft");
			const original = await draft.elementHandle();
			const viewport = p.viewportSize();
			await click("Thread controls");
			await p
				.getByRole("menuitem", { name: "Thread details", exact: true })
				.click();
			await worker.locator(".qp-todos").waitFor();
			for (const height of [320, 350, 390, 420, 450]) {
				await p.setViewportSize({ width: 844, height });
				await worker.locator(".qp-todos").waitFor({ state: "hidden" });
				await draft.focus();
				await p.waitForFunction(() => {
					const el = document.activeElement;
					const bounds = el.getBoundingClientRect();
					if (
						!el.closest(".qp-worker-pane") ||
						bounds.bottom > innerHeight ||
						bounds.top < 0
					)
						return false;
					for (
						let parent = el.parentElement;
						parent;
						parent = parent.parentElement
					) {
						if (getComputedStyle(parent).overflowY === "visible") continue;
						const r = parent.getBoundingClientRect();
						if (bounds.bottom > r.bottom + 1 || bounds.top < r.top - 1)
							return false;
					}
					return true;
				});
				assert.equal((await draft.innerText()).trim(), "Cedar unsent draft");
			}
			await p.setViewportSize(viewport);
			await worker.locator(".qp-todos").waitFor();
			await click("Thread controls");
			await p
				.getByRole("menuitem", { name: "Hide thread details", exact: true })
				.click();
			console.log(
				"PASS short worker pane, restored details and unchanged unsent draft",
			);
			for (const name of ["Context", "Threads"]) {
				await p.getByRole("tab", { name, exact: true }).click();
				assert.ok(await original.evaluate((node) => node.isConnected));
				assert.equal((await draft.innerText()).trim(), "Cedar unsent draft");
			}
			await draft.fill("");
			await p.locator(".qp-worker-head button").first().click();
			assert.equal(
				await receipt
					.getByRole("button", { name: "Inspect Cedar colors" })
					.evaluate((button) => button === document.activeElement),
				true,
			);
			await ask("Repeat the colors check, please.");
			await main
				.getByText("Send follow-up", { exact: true })
				.waitFor({ timeout: 20000 });
			await main
				.getByText("Reply to Inspect Cedar colors", { exact: true })
				.waitFor();
			await capture("followup");
			await p.setViewportSize({ width: 390, height: 844 });
			const close = p.getByRole("button", { name: "Close overview" });
			if (await close.isVisible()) await close.click();
			await capture("followup-phone");
			await p.setViewportSize({ width: 1280, height: 800 });
			await click("Send follow-up");
			await main
				.getByText("Consolidated Harbor evidence received.", { exact: true })
				.nth(1)
				.waitFor({ timeout: 40000 });
			await p.reload();
			await rows.nth(1).waitFor();
			assert.equal(await rows.count(), 2);
			await rows.filter({ hasText: "Inspect Cedar colors" }).click();
			await p
				.locator(".qp-worker-pane")
				.getByText(/Verify the colors again/)
				.first()
				.waitFor();
			assert.deepEqual(errors, []);
			console.log(
				"PASS partial destination, approval, existing session, delivery, reload",
			);
		} catch (e) {
			console.log((await p.locator(".qp-workspace").innerText()).slice(-850));
			await capture("failure");
			throw e;
		}
	});
}
async function drafts() {
	assert.equal(port, "8917");
	const url = await atlas();
	await run(async (p) => {
		assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
		await p.goto(url);
		const box = p.locator(".qp-frame [role=textbox]:visible").first(),
			rows = p.locator(".qp-item");
		const back = () => p.locator(".qp-worker-head button").first().click();
		const inspect = async (text) => {
			await box.waitFor();
			await p.waitForTimeout(500);
			assert.equal((await box.innerText()).trim(), text);
		};
		await inspect("");
		await box.fill("Coordinator draft");
		await rows.first().click();
		await inspect("");
		await box.fill("First draft");
		await rows.nth(1).click();
		await inspect("");
		await box.fill("Second draft");
		await rows.first().click();
		await inspect("First draft");
		await box.fill("");
		await back();
		await inspect("Coordinator draft");
		await box.fill("");
		await rows.nth(1).click();
		await inspect("Second draft");
		await box.fill("");
		await back();
		await inspect("");
		console.log("PASS coordinator and two worker drafts, no sends");
	});
}
async function history() {
	assert.equal(port, "8918", "Use the disposable lab");
	await run(async (p) => {
		const click = (name) =>
			p.getByRole("button", { name, exact: true }).first().click();
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name", { exact: true })
			.fill(`Cedar history ${Date.now()}`);
		await click("Create project");
		await click("Start coordinator");
		const main = p.locator(".qp-main"),
			box = main.locator("[role=textbox]").first();
		await box.waitFor();
		await click("Project settings");
		await click("Environment");
		await p
			.getByRole("switch", { name: /Allow other projects to manage threads/ })
			.check();
		await click("Save settings");
		const ask = async (text) => {
			await box.fill(text);
			await box.press("Enter");
		};
		await ask("Delegate two Cedar checks in parallel.");
		await p
			.getByRole("button", { name: "Approve and start", exact: true })
			.first()
			.click({ timeout: 40000 });
		const link = main
			.locator(".qp-receipt")
			.getByRole("button", { name: "Inspect Cedar colors" });
		await link.waitFor({ timeout: 60000 });
		await main
			.getByText("Consolidated Harbor evidence received.", { exact: true })
			.first()
			.waitFor();
		await link.click();
		await click("Thread controls");
		await p.getByRole("menuitem", { name: "Rename", exact: true }).click();
		await p
			.getByRole("textbox", { name: "Rename thread" })
			.fill("Review Cedar palette");
		await click("Save name");
		const head = p.locator(".qp-worker-head");
		await head.getByText("Review Cedar palette", { exact: true }).waitFor();
		await head.locator("button").first().click();
		const replies = main.locator("[data-transcript-answer=final]");
		for (let i = 1; i <= 11; i++) {
			const count = await replies.count();
			await ask(`Cedar sample note ${i}. Just acknowledge.`);
			await replies.nth(count).waitFor({ timeout: 30000 });
		}
		await p.reload();
		await link.click({ timeout: 30000 });
		await head.getByText("Review Cedar palette", { exact: true }).waitFor();
		console.log(
			"PASS old report opens the renamed worker after eleven turns and reload",
		);
	});
}
async function instructions() {
	assert.equal(port, "8918");
	await run(async (p) => {
		const click = (name) =>
			p.getByRole("button", { name, exact: true }).first().click();
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name", { exact: true })
			.fill(`Cedar guide ${Date.now()}`);
		await click("Create project");
		const save = async (text) => {
			await click("Project settings");
			await p.getByLabel(/Project instructions/).fill(text);
			await click("Save settings");
			await p.locator(".qp-settings").waitFor({ state: "hidden" });
		};
		await save("CEDAR-ONE");
		await click("Start coordinator");
		const check = async (expected) => {
			const answers = p.locator(".qp-main [data-transcript-answer=final]");
			const count = await answers.count();
			const box = p.locator(".qp-main [role=textbox]").first();
			await box.fill("Check Cedar instruction markers");
			await box.press("Enter");
			const answer = answers.nth(count);
			await answer.waitFor({ timeout: 30000 });
			assert.match(await answer.innerText(), expected);
		};
		await check(/Markers CEDAR-ONE\./);
		await save("CEDAR-TWO");
		await check(/Markers CEDAR-TWO\./);
		await save("");
		await check(/Markers \./);
		console.log(
			"PASS coordinator instructions at creation, replacement and removal",
		);
	});
}
if (import.meta.main)
	await suite({ approval, drafts, history, instructions }, ["approval"]);
