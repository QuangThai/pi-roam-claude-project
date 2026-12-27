import { run, port } from "./browser.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
assert.equal(port, "8917");
const url = readFileSync(".review/choices-project.txt", "utf8");
assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
const phase = process.argv[2] || "after",
	before = phase === "before";
await run(async (p, shot) => {
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	const click = (label) =>
		p
			.getByLabel(label, { exact: true })
			.filter({ visible: true })
			.first()
			.click();
	const press = (key) => p.keyboard.press(key);
	p.setDefaultTimeout(5500);
	try {
		for (const dark of [false, true]) {
			await p.emulateMedia({ colorScheme: dark ? "dark" : "light" });
			for (const [w, h] of [
				[1280, 800],
				[390, 844],
			]) {
				const capture = async (name) => {
					if (dark || phase === "stock")
						await shot("live/14-" + phase + "-" + name + "-" + w, w, h);
				};
				await p.setViewportSize({ width: w, height: h });
				await p.goto(url);
				await p
					.locator(".qp-main .qp-frame [role=textbox]")
					.first()
					.waitFor({ state: "attached", timeout: 18000 });
				await p.waitForTimeout(420);
				if (!before)
					assert.equal(
						await p.evaluate(
							() =>
								!!getComputedStyle(document.documentElement)
									.getPropertyValue("--th-canvas")
									.trim(),
						),
						phase !== "stock",
					);

				const view = p.locator('[aria-label="View options"]:visible').first();
				if (!(await view.isVisible()))
					await p.locator('[aria-label="Overview"]:visible').first().click();
				if (!before) {
					const threads = p.getByRole("tab", { name: "Threads", exact: true });
					await threads.focus();
					await press("ArrowRight");
					await p
						.locator('[role=tab][aria-selected=true][aria-label="Context"]')
						.waitFor();
					const add = p.getByRole("button", {
						name: "Add to project",
						exact: true,
					});
					await add.click();
					await p.getByRole("menuitem", { name: "New document" }).waitFor();
					const menu = p.locator(".qp-menu");
					assert.ok(
						await menu.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
					);
					await press("Escape");
					await menu.waitFor({ state: "hidden" });
					await p.getByRole("tab", { name: "Context", exact: true }).focus();
					await press("Home");
					await p
						.locator('[role=tab][aria-selected=true][aria-label="Threads"]')
						.waitFor();
					assert.equal(await p.locator(".qp-workspace select").count(), 0);
				}
				await view.click();
				if (!before) {
					await p.getByRole("menuitem", { name: "Group by" }).waitFor();
					await press("ArrowDown");
					await p.locator("[role=menuitem]:focus").waitFor();
				}
				if (!before) {
					const box = await p.locator(".qp-menu").boundingBox();
					assert.ok(box.x >= 0 && box.x + box.width <= w + 1);
					assert.ok(
						await p
							.locator(".qp-menu")
							.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
					);
				}
				await capture("view");
				await press("Escape");
				await p
					.locator('[aria-label="Project settings"]:visible')
					.first()
					.click();
				await p
					.getByText("Notifications", { exact: true })
					.filter({ visible: true })
					.first()
					.click();
				if (!before)
					await p
						.getByRole("switch", { name: "Notify me about this project" })
						.waitFor();
				await capture("settings");
				if (!before) {
					const dlg = p.locator("[role=dialog].qp-settings");
					await dlg
						.getByRole("button", { name: "Save settings" })
						.click({ trial: true });
					await dlg
						.getByRole("button", { name: "Close settings" })
						.click({ trial: true });
					assert.ok(
						await dlg.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
					);
					for (const name of ["General", "Environment", "Advanced"]) {
						await dlg.locator("nav").getByRole("button", { name }).click();
						assert.ok(
							await dlg
								.locator("form")
								.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
							name + " overscroll " + w,
						);
					}
				}

				await press("Escape");
				if (w === 390)
					await p
						.locator('aside [aria-label="Close overview"]:visible')
						.first()
						.click();
				await click("Project actions");
				if (!before) {
					await p
						.getByRole("menuitem", { name: "Open in new window" })
						.waitFor();
					await press("ArrowDown");
					await p.locator("[role=menuitem]:focus").waitFor();
				}
				await capture("actions");
				await press("Escape");
				console.log(
					"PASS",
					phase,
					w,
					dark ? "dark" : "light",
					await p
						.locator(".qp-workspace")
						.evaluate((e) =>
							getComputedStyle(e).getPropertyValue(
								"--semantic-color-background-canvas",
							),
						),
				);
			}
		}
		assert.deepEqual(errors, []);
	} catch (e) {
		await p.screenshot({ path: ".review/live/14-error.png" });
		throw e;
	}
});
