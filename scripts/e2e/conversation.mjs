import { port, run, suite } from "./browser.mjs";
import assert from "node:assert/strict";
import { atlas } from "./controls.mjs";

async function approval() {
	assert.equal(port, "8917");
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
				.getByLabel("Project name")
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
if (import.meta.main) await suite({ approval, drafts }, ["approval"]);
