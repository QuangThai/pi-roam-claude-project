import assert from "node:assert/strict";
import { port, run } from "./browser.mjs";

assert.equal(port, "8918", "Use the disposable lab");
const widths = [320, 360, 375, 390, 412, 430, 480, 600, 768, 844, 1024, 1440];
await run(async (p) => {
	p.setDefaultTimeout(45000);
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	const button = (name, root = p) =>
		root
			.getByRole("button", { name, exact: true })
			.filter({ visible: true })
			.first();
	const click = async (name, root) => button(name, root).click();
	const settle = () =>
		p.evaluate(
			() =>
				new Promise((resolve) =>
					requestAnimationFrame(() =>
						requestAnimationFrame(() => resolve(true)),
					),
				),
		);
	const size = async (width) => {
		await p.setViewportSize({ width, height: width === 844 ? 390 : 900 });
		await settle();
	};
	const rect = async (el) => {
		const box = await el.boundingBox();
		assert.ok(box, "Missing control");
		return box;
	};
	const same = (a, b, label) =>
		assert.ok(
			Math.abs(a - b) < 1,
			`${label} at ${p.viewportSize().width}px ${a} vs ${b}`,
		);
	const aligned = async (left, right, label, edges = true) => {
		const a = await rect(left),
			b = await rect(right);
		same(a.y + a.height / 2, b.y + b.height / 2, label);
		if (edges) {
			same(a.y, b.y, label);
			same(a.height, b.height, label);
		}
	};
	const picker = p.locator(".qp-sheet");
	await click("New Coordinator project");
	const more = picker.locator(".qp-card-menu button").first();
	await more.waitFor();
	for (const w of widths) {
		await size(w);
		await aligned(
			button("Search projects", picker),
			button("Close", picker),
			"Picker close",
		);
		await more.hover();
		await settle();
		const a = await rect(more),
			b = await rect(more.locator("svg"));
		same(a.x + a.width / 2, b.x + b.width / 2, "Menu icon x");
		same(a.y + a.height / 2, b.y + b.height / 2, "Menu icon y");
	}
	console.log("PASS picker header and hover");
	await click("Search projects", picker);
	const search = picker.locator(".qp-project-search input").first();
	await search.fill("Cedar");
	for (const w of [
		320, 367, 368, 375, 409, 410, 412, 430, 540, 541, 600, 601, 768, 844, 900,
		901, 1440,
	]) {
		await size(w);
		await aligned(
			button("Sort projects", picker),
			button("Close", picker),
			"Search toolbar",
			false,
		);
		const field = await rect(search);
		assert.ok(field.width >= 135, `Search input too narrow at ${w}`);
		assert.ok(await picker.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
	}
	await size(430);
	await search.focus();
	await p.keyboard.press("Tab");
	assert.ok(
		await button("Clear search", picker).evaluate(
			(e) => e === document.activeElement,
		),
	);
	await p.keyboard.press("Shift+Tab");
	assert.ok(await search.evaluate((e) => e === document.activeElement));
	await p.keyboard.press("Escape");
	await p.keyboard.press("Escape");
	console.log("PASS responsive search, focus and toolbar");
	await click("New project", picker);
	const name = picker.getByLabel("Project name", { exact: true });
	await click("Create project", picker);
	await picker.locator("#qp-name-error").waitFor();
	for (const w of widths) {
		await size(w);
		await aligned(button("Change project icon", picker), name, "Project name");
		same(
			(await rect(name)).x,
			(await rect(picker.locator("#qp-name-error"))).x,
			"Validation inset",
		);
		await aligned(
			button("Cancel", picker),
			button("Create project", picker),
			"Creation actions",
		);
	}
	console.log("PASS creation field, error and actions");
	const title = `Cedar geometry ${Date.now()} long project name for narrow settings`;
	await name.fill(title);
	await click("Create project", picker);
	await click("Start coordinator");
	await p.locator(".qp-main [role=textbox]").first().waitFor();
	await click("Project settings");
	const settings = p.locator(".qp-settings");
	await settings.waitFor();
	assert.equal(
		await button("Manage name", settings).getAttribute("title"),
		title,
	);
	for (const w of widths) {
		await size(w);
		await aligned(
			button("Change icon", settings),
			button("Manage name", settings),
			"Settings profile",
		);
	}
	const limit = settings.locator('input[type="number"]').first();
	await limit.fill("99");
	await click("Memory", settings.locator("nav"));
	await click("Save settings", settings);
	await settings.locator("#qp-limit-error:visible").waitFor();
	await settings.locator('input[type="number"]:focus').waitFor();
	assert.ok(await limit.evaluate((e) => e.validity.rangeOverflow));
	await limit.fill("2");
	await settings.locator("#qp-limit-error").waitFor({ state: "hidden" });
	await click("Close settings", settings);
	if (await button("Discard changes").isVisible())
		await click("Discard changes");
	await settings.waitFor({ state: "hidden" });
	await click("Project settings");
	await click("Memory", settings.locator("nav"));
	const action = button("Open project memory", settings);
	const area = settings.locator(".qp-memory-settings textarea").first();
	const before = await rect(area),
		after = await rect(action);
	same(after.y - before.y - before.height, 12, "Memory spacing");
	await action.click();
	const note = p.getByLabel("New memory", { exact: true });
	await note.waitFor();
	for (const w of widths) {
		await size(w);
		if (!(await note.isVisible()))
			await p.locator(".qp-top-toggle:visible").first().click();
		const tab = p.getByRole("tab", { name: "Memory", exact: true });
		await aligned(tab, button("Close tab"), "Tab close");
		await aligned(tab, button("New tab"), "Tab add");
		const clear = button("Clear draft"),
			save = button("Save memory");
		// Start after the browser has scrolled the editor into view on short screens.
		await note.focus();
		await p.locator(".qp-memory-compose").scrollIntoViewIfNeeded();
		await settle();
		const first = await rect(note),
			initial = await rect(save);
		await note.fill("A draft");
		await settle();
		assert.ok((await clear.isEnabled()) && (await save.isEnabled()));
		await aligned(clear, save, "Note actions");
		same((await rect(note)).y, first.y, "Note position");
		same((await rect(save)).y, initial.y, "Save position");
		await clear.click();
		await settle();
		assert.ok((await clear.isDisabled()) && (await save.isDisabled()));
		same((await rect(note)).y, first.y, "Clear position");
		assert.ok(
			await p.evaluate(
				() => document.documentElement.scrollWidth <= innerWidth,
			),
		);
		console.log("PASS note and tabs", w);
	}
	await size(320);
	await note.fill("Review this draft while rotating. ".repeat(8));
	await note.press("Control+End");
	for (const h of [320, 350, 390, 420, 450]) {
		await p.setViewportSize({ width: 844, height: h });
		await settle();
		await settle();
		const r = await rect(note);
		assert.ok(r.y >= 0 && r.y + r.height <= h, `Hidden editor at ${h}`);
		assert.ok(await note.evaluate((e) => e === document.activeElement));
	}
	await click("Clear draft");
	await size(1440);
	await click("New tab");
	await p
		.getByRole("menuitem", { name: "Scheduled tasks", exact: true })
		.click();
	const strip = p.locator(".qp-tab-list");
	for (const w of [
		367, 368, 375, 390, 409, 410, 412, 430, 540, 541, 600, 601, 900, 901,
	]) {
		await size(w);
		if (!(await strip.isVisible()))
			await p.locator(".qp-top-toggle:visible").first().click();
		assert.ok(
			await strip.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
			`Clipped tabs at ${w}`,
		);
	}
	console.log(
		"PASS cross-section validation, editor rotation and complete tabs",
	);
	assert.deepEqual(errors, []);
});
