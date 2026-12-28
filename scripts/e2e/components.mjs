import { pickOption, port, projectAction, run, suite } from "./browser.mjs";
import assert from "node:assert/strict";

let fixture;
function choicesProject() {
	fixture ??= choices();
	return fixture;
}
async function choices() {
	assert.equal(port, "8917");
	let url;
	await run(async (p, shot) => {
		const click = (name) =>
			p.getByRole("button", { name, exact: true }).first().click();
		const errors = [];
		p.on("pageerror", (e) => errors.push(e.message));
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name", { exact: true })
			.fill("Cedar · Release review");
		await click("Create project");
		await click("Start coordinator");
		await p.locator(".qp-main .qp-frame [role=textbox]").first().waitFor();
		url = p.url();
		await projectAction(p, "Project messages");
		const action = p.getByLabel("Project action", { exact: true });
		const destination = p.getByLabel("Destination project");
		await action.waitFor();
		const prefix = "live/menu-";
		for (const [w, h] of [
			[1280, 800],
			[390, 844],
		]) {
			await p.setViewportSize({ width: w, height: h });
			const close = p.locator('aside button[aria-label="Close overview"]');
			if (w === 390 && (await close.isVisible())) await close.click();
			await action.waitFor();
			await shot(prefix + w, w, h);

			await action.click();
			await p.getByRole("option", { name: "Message", exact: true }).waitFor();
			await shot(`live/menu-open${w}`, w, h);
			await p.keyboard.press("ArrowDown");
			await p.keyboard.press("Enter");
			await p.getByRole("listbox").waitFor({ state: "hidden", timeout: 3500 });
			assert.equal(await action.innerText(), "Hand off");
			await action.click();
			await p.locator('[role="option"]:focus').waitFor({ timeout: 2500 });
			await p.keyboard.press("Escape");
			await p.getByRole("listbox").waitFor({ state: "hidden", timeout: 3500 });
			assert.equal(await action.innerText(), "Hand off");
			await pickOption(action, "Message");
			await destination.click();
			const list = p.getByRole("listbox");
			await list.waitFor();
			const box = await list.boundingBox();
			assert.ok(
				box.x >= 0 &&
					box.x + box.width <= w + 1 &&
					box.y >= 0 &&
					box.y + box.height <= h + 1,
				JSON.stringify(box),
			);
			await p.locator('[role="option"]:focus').waitFor({ timeout: 2500 });
			await p.keyboard.press("Escape");
			await list.waitFor({ state: "hidden" });
			console.log("PASS", w, "select, cancel, long list bounds");
		}

		await p.setViewportSize({ width: 1280, height: 800 });
		await click("Project settings");
		await click("Notifications");
		const dialog = p.locator(".qp-settings");
		await dialog
			.getByRole("switch", { name: "Notify me about this project" })
			.check();
		const threads = dialog.getByRole("combobox", { name: "Threads" });
		await threads.click();
		await p.getByRole("option", { name: "Off", exact: true }).waitFor();
		await shot("live/menu-dialog", 1280, 800);
		await p.locator('[role="option"]:focus').waitFor({ timeout: 2500 });
		await p.keyboard.press("Escape");
		await p.getByRole("listbox").waitFor({ state: "hidden" });
		assert.ok(await dialog.isVisible(), "Escape must close only the menu");
		assert.deepEqual(errors, []);
		console.log("PASS settings portal and Escape");
	});

	return url;
}
async function menus() {
	assert.equal(port, "8917");
	const url = await choicesProject();
	assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
	const phase = process.argv.includes("--stock") ? "stock" : "ink";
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
		await p.goto(url, { waitUntil: "commit" });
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
							await shot(`live/components-${phase}-${name}-${w}`, w, h);
					};
					await p.setViewportSize({ width: w, height: h });
					await p
						.locator(".qp-main .qp-frame [role=textbox]")
						.first()
						.waitFor({ state: "attached", timeout: 18000 });
					await p.evaluate(() => document.fonts.ready.then(() => true));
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
						await p.locator(".qp-top-toggle:visible").click();
					{
						const threads = p.getByRole("tab", {
							name: "Threads",
							exact: true,
						});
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
					await p.getByRole("menuitem", { name: "Group by" }).waitFor();
					await press("ArrowDown");
					await p.locator("[role=menuitem]:focus").waitFor();
					{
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
					await p
						.getByRole("switch", { name: "Notify me about this project" })
						.waitFor();
					await capture("settings");
					{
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
								`${name} overscroll ${w}`,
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
					await p
						.getByRole("menuitem", { name: "Open in new window" })
						.waitFor();
					await press("ArrowDown");
					await p.locator("[role=menuitem]:focus").waitFor();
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
			await p.screenshot({ path: ".review/live/components-error.png" });
			throw e;
		}
	});
}
async function tabs() {
	assert.equal(port, "8917");
	const url = await choicesProject();
	assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
	const phase = process.argv.includes("--stock") ? "stock" : "ink";
	await run(async (p) => {
		const errors = [];
		p.on("pageerror", (e) => errors.push(e.message));
		const bar = p.locator(".qp-tabs"),
			list = bar.getByRole("tablist");
		for (const colorScheme of ["dark", "light"]) {
			await p.emulateMedia({ colorScheme });
			for (const [width, height] of [
				[1280, 800],
				[390, 844],
			]) {
				await p.setViewportSize({ width, height });
				await p.goto(url);
				await p.locator(".qp-main").waitFor({ state: "attached" });
				await p.locator(".qp-toolbar").waitFor({ state: "attached" });
				if (!(await bar.isVisible()))
					await p.locator(".qp-top-toggle:visible").click();
				await list.waitFor();
				const themed = await p.evaluate(
					() =>
						!!getComputedStyle(document.documentElement)
							.getPropertyValue("--th-canvas")
							.trim(),
				);
				assert.equal(themed, phase !== "stock");
				const active = bar.locator("[role=tab][aria-selected=true]");
				for (const name of ["Threads", "Context"]) {
					await bar.getByRole("tab", { name, exact: true }).click();
					await p.mouse.move(1, 1);
					await p.waitForTimeout(220);
					assert.equal(await active.getAttribute("aria-label"), name);
					const line = await list.evaluate(
						(el) => getComputedStyle(el).borderBottomWidth,
					);
					assert.equal(line, "0px");
					assert.ok(
						await bar.evaluate(
							(el) =>
								parseFloat(getComputedStyle(el).borderBottomWidth) > 0 &&
								el.scrollWidth <= el.clientWidth + 1,
						),
					);
					await bar.screenshot({
						path:
							".review/live/tabs-" +
							phase +
							"-" +
							colorScheme +
							"-" +
							width +
							"-" +
							name +
							".png",
					});
				}
				await p.keyboard.press("ArrowLeft");
				await bar
					.locator('[aria-label="Threads"][aria-selected=true]:focus-visible')
					.waitFor();
				assert.ok(
					await active.evaluate((el) => {
						const s = getComputedStyle(el);
						return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
					}),
				);
				console.log(
					phase,
					colorScheme,
					width,
					await list.evaluate((el) => getComputedStyle(el).borderBottomWidth),
					await active.evaluate((el) => getComputedStyle(el).outline),
				);
			}
		}
		assert.deepEqual(errors, []);
	});
}
if (import.meta.main)
	await suite({ choices: choicesProject, menus, tabs }, ["menus", "tabs"]);
