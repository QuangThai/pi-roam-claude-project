import { run, port } from "./browser.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
assert.equal(port, "8917");
const url = readFileSync(".review/choices-project.txt", "utf8").trim();
assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
const phase = process.argv[2] || "after";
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
				if (phase !== "before") assert.equal(line, "0px");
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
