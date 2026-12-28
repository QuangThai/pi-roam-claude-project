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
	assert.deepEqual(errors, []);
});
