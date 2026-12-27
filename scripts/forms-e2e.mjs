import { run, port, pickOption, projectAction } from "./browser.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { resolve, sep } from "node:path";
assert.equal(port, "8917");
const phase = process.argv[2] || "after",
	before = phase.startsWith("before");
await run(async (p) => {
	p.setDefaultTimeout(11500);
	await p.emulateMedia({ colorScheme: "dark" });
	const click = (name) =>
		p.getByRole("button", { name, exact: true }).first().click();
	const widths = [1280, 390, 320];
	const size = (width) => p.setViewportSize({ width, height: 844 });
	const shot = async (n, w) => {
		await p.waitForTimeout(300);
		await p.screenshot({
			path: ".review/live/forms-" + phase + "-" + n + "-" + w + ".png",
		});
	};
	const path = ".review/forms141.json";
	if (process.argv.includes("--seed")) {
		const name = "Cedar Source " + Date.now();
		const folder = resolve(".review/cedar-demo");
		await click("New Coordinator project");
		await click("New project");
		await p.getByLabel("Project name").fill(name);
		await click("Create project");
		await click("Link repository or folder");
		await p
			.getByRole("combobox")
			.filter({ visible: true })
			.first()
			.fill(folder + sep);
		await p
			.getByRole("option")
			.filter({ hasText: "cedar-demo" })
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
		await click("Save settings");
		await p.locator(".qp-settings").waitFor({ state: "hidden" });
		writeFileSync(path, JSON.stringify({ name, url: p.url() }));
	}
	const { name, url } = JSON.parse(readFileSync(path));
	assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
	await p.goto(url);
	await p.locator(".qp-toolbar").waitFor();
	await click("New Coordinator project");
	await click("New project");
	const row = p.locator(".qp-sources > .qp-source-row").first();
	await row.waitFor();
	for (const w of widths) {
		await size(w);
		await p.mouse.move(0, 0);
		await row.evaluate((e) => e.blur());
		await row.scrollIntoViewIfNeeded();
		await shot("row", w);
		await row.hover();
		await shot("hover", w);
		await p.mouse.move(0, 0);
		await p.keyboard.press("Tab");
		await row.focus();
		await shot("focus", w);
		const m = await row.evaluate((b) => {
			const a = b.getBoundingClientRect(),
				i = b.firstElementChild.getBoundingClientRect(),
				j = b.lastElementChild.getBoundingClientRect();
			return [
				i.left - a.left,
				a.right - j.right,
				a.height,
				getComputedStyle(b).borderRadius,
				b.scrollWidth - b.clientWidth,
			];
		});
		console.log("row", w, m);
		if (!before)
			assert.ok(m[0] >= 12 && m[0] === m[1] && m[3] === "8px" && m[4] < 2);
	}
	await size(1280);
	await click("Cancel");
	await p.locator(".qp-library .qp-dismiss").first().click();
	for (const loc of ["context", "mail"]) {
		await size(1280);
		if (loc === "context")
			await p.getByRole("tab", { name: "Context", exact: true }).click();
		else {
			const atlas = readFileSync(".review/atlas.url", "utf8").trim();
			assert.equal(new URL(atlas).origin, "http://127.0.0.1:8917");
			await p.goto(atlas);
			await projectAction(p, "Project messages");
			await pickOption(p.getByLabel("Destination project"), name);
			await pickOption(
				p.getByLabel("Project action", { exact: true }),
				"Repository",
			);
		}
		if (loc === "context")
			await p.getByText("Browse repository files", { exact: true }).click();
		const panel = p
			.locator(
				loc === "context"
					? ".qp-context .qp-remote"
					: ".qp-mail-panel .qp-remote",
			)
			.first();
		await panel.getByText("example.ts", { exact: true }).first().waitFor();
		const form = panel.locator("form").first();
		for (const w of widths) {
			await size(w);
			await p.waitForTimeout(300);
			if (
				loc === "mail" &&
				w < 900 &&
				(await p
					.getByRole("button", { name: "Close overview", exact: true })
					.isVisible())
			)
				await click("Close overview");
			await p.waitForTimeout(250);
			await form.evaluate((e) => e.scrollIntoView({ block: "center" }));
			await shot(loc, w);
			assert.ok(
				await form.evaluate((e) => {
					const r = e.getBoundingClientRect(),
						p = document.elementFromPoint(r.x + 12, r.y + 16);
					return p && e.contains(p);
				}),
			);
			const m = await form.evaluate((f) => {
				const [a, b, c, d] = [
					f.querySelector('[aria-label="Repository path"]'),
					f.querySelector(".qp-search-field"),
					...f.querySelectorAll(
						"button[data-hierarchy]:not(.qp-search-field *)",
					),
				].map((e) => e.getBoundingClientRect());
				return [
					a.height,
					b.height,
					c.height,
					d.height,
					b.top - a.bottom,
					d.left - c.right,
					c.top - b.bottom,
					f.scrollWidth - f.clientWidth,
				];
			});
			console.log(loc, w, JSON.stringify(m));
			if (!before) assert.deepEqual(m, [36, 36, 32, 32, 12, 8, 16, 0]);
		}
		await size(1280);
		await panel.getByLabel("Repository path").fill("example.ts");
		await panel.getByRole("button", { name: "Open", exact: true }).click();
		await panel.locator("pre").filter({ hasText: "fixtureCode" }).waitFor();
		await panel.getByLabel("Repository path").fill("");
		await panel.getByLabel("Find files").fill("fixtureCode");
		await panel.getByRole("button", { name: "Search all text" }).click();
		await panel.locator(".qp-entry").first().click();
		await panel.locator("pre").filter({ hasText: "fixtureCode" }).waitFor();
		console.log("PASS", loc, "open and search");
	}
});
