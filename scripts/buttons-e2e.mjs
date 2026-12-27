import { run, port } from "./browser.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
assert.equal(port, "8917");
const phase = process.argv[2] || "after",
	before = phase === "before";
mkdirSync(".review/live", { recursive: true });
let url = process.argv.includes("--seed")
	? ""
	: readFileSync(".review/atlas.url", "utf8").trim();
if (url) assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
await run(async (p) => {
	p.setDefaultTimeout(6500);
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	const side = p.locator(".qp-columns > aside"),
		bar = p.locator(".qp-tabs");
	const click = (name) =>
		p.getByRole("button", { name, exact: true }).first().click();
	if (!url) {
		await click("New Coordinator project");
		await click("New project");
		await p.getByLabel("Project name").fill("Atlas UI review " + Date.now());
		await click("Create project");
		await click("Start coordinator");
		await p.locator(".qp-main [role=textbox]").first().waitFor();
		url = p.url();
		await click("Project settings");
		await click("Environment");
		await p
			.getByRole("switch", { name: /Allow other projects to manage threads/ })
			.check();
		await click("Save settings");
		await click("+ New thread");
		const titles = [
			"A: Read only test/card-update.test.mjs covering CardRooms eviction on update, report results without changing files",
			"B: Review packages/board/src/test/card-update.test.mjs and run node --test test/card-update.test.mjs test/card-rooms.test.mjs",
		];
		await p.getByLabel("Assignments", { exact: true }).fill(titles.join("\n"));
		await click("Start 2 threads");
		for (const t of titles) {
			await p
				.locator(".qp-item")
				.filter({ hasText: t.slice(0, 12) })
				.click();
			await click("Thread controls");
			await p
				.getByRole("menuitem", { name: "Thread details", exact: true })
				.click();
			await p.getByText("Review worker report", { exact: true }).click();
			await click("Load latest answer");
			await p.waitForFunction(
				() => document.querySelector("[aria-label=Report]")?.value,
			);
			await click("Save report");
			await p
				.locator(".qp-run")
				.getByText(/Saved report/)
				.first()
				.waitFor();
			console.log("saved", t.slice(0, 10));
			await click("‹ Threads");
		}

		writeFileSync(".review/atlas.url", url);
	}
	for (const width of [1280, 390, 320, 1100, 1101, 1536]) {
		const zoom = width === 1536 ? 1.25 : 1;
		await p.setViewportSize({ width, height: 844 });
		await p.emulateMedia({
			colorScheme: width === 320 || width === 1100 ? "light" : "dark",
		});
		await p.goto(url);
		await p.locator(".qp-toolbar").waitFor({ state: "attached" });
		if (zoom !== 1)
			await p.evaluate((z) => (document.documentElement.style.zoom = z), zoom);
		if (!(await bar.isVisible())) await click("Overview");
		const rows = p.locator(".qp-group .qp-item");
		await rows.nth(1).waitFor();
		if (width === 1280) await click("Expand panel");
		await p.waitForTimeout(350);
		await p.mouse.move(0, 0);
		async function snap(n, menu = false) {
			await p.waitForTimeout(230);
			const r = await side.first().boundingBox();
			const x = Math.max(0, r.x - (menu ? 48 : 0));
			await p.screenshot({
				path: ".review/live/check-" + phase + "-" + width + "-" + n + ".png",
				clip: {
					x,
					y: r.y,
					width: Math.min(width - x, r.x + r.width - x),
					height: Math.min(r.height, menu ? 540 : 460),
				},
			});
		}
		await snap("list");
		if (!before) {
			const context = bar.getByRole("tab", { name: "Context", exact: true });
			await context.hover();
			assert.ok(await context.evaluate((b) => b.matches(":hover")));
			await p.mouse.down();
			assert.ok(await context.evaluate((b) => b.matches(":active")));
			await p.mouse.up();
			await p.keyboard.press("ArrowLeft");
			await bar
				.locator("[role=tab][aria-label=Threads]:focus-visible")
				.waitFor();
			await p.locator(".qp-group summary").first().hover();
			await snap("drag");
		}
		if (!before) {
			const measure = await bar.evaluate((b) => {
				const t = [...b.querySelectorAll("[role=tab]")],
					add = b.querySelector('[aria-label="New tab"]'),
					box = (e) => e.getBoundingClientRect();
				return [
					t[0].offsetHeight,
					getComputedStyle(t[0]).paddingLeft,
					getComputedStyle(t[0]).borderRadius,
					getComputedStyle(t[0]).fontWeight,
					getComputedStyle(t[1]).fontWeight,
					Math.round(box(t[1]).left - box(t[0]).right),
					Math.round(box(add).left - box(t[1]).right),
					add.offsetWidth,
					add.offsetHeight,
					parseFloat(getComputedStyle(add.querySelector("svg")).width),
				];
			});
			console.log(width, JSON.stringify(measure));
			assert.deepEqual(measure, [
				32,
				"10px",
				"8px",
				"500",
				"500",
				Math.round(4 * zoom),
				Math.round(4 * zoom),
				32,
				32,
				18,
			]);
			for (const row of await rows.all()) {
				assert.ok((await row.innerText()).includes("test/"));
				assert.ok(
					await row.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
				);
			}
		}
		await p.locator(".qp-item").first().click();
		await click("Thread controls");
		await p.mouse.move(0, 0);
		await snap("menu", true);
		if (!before) {
			await p.getByRole("menuitem", { name: "Rename" }).click();
			await p
				.getByRole("textbox", { name: "Rename thread", exact: true })
				.waitFor();
			if (width === 1280) {
				const field = p.getByRole("textbox", {
						name: "Rename thread",
						exact: true,
					}),
					original = await field.inputValue();
				await field.fill("");
				assert.ok(
					await p
						.getByRole("button", { name: "Save name", exact: true })
						.isDisabled(),
				);
				await field.fill(original + " QA");
				await click("Save name");
				await side
					.locator(".qp-worker-head strong")
					.getByText(original + " QA", { exact: true })
					.waitFor();
				await click("Thread controls");
				await p.getByRole("menuitem", { name: "Rename" }).click();
				await field.fill(original);
				await click("Save name");
				await side
					.locator(".qp-worker-head strong")
					.getByText(original, { exact: true })
					.waitFor();
			} else await click("Cancel");
			await p
				.getByRole("textbox", { name: "Rename thread", exact: true })
				.waitFor({ state: "hidden" });
			if (width === 390)
				await side.locator(".qp-worker-head button").first().click();
		}
	}
	assert.deepEqual(errors, []);
});
