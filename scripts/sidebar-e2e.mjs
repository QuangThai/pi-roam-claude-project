import { run, port } from "./browser.mjs";
import assert from "node:assert/strict";
assert.equal(port, "8917");
const phase = process.argv[2] || "after";
await run(async (p) => {
	p.setDefaultTimeout(6000);
	await p.emulateMedia({ colorScheme: "dark" });
	const row = p.locator(".qt-rail"),
		projects = row.locator("button").first();
	for (const w of [1280, 390]) {
		await p.setViewportSize({ width: w, height: 844 });
		if (w === 390 && !(await row.isVisible()))
			await p
				.getByRole("button", { name: "Projects and sessions" })
				.first()
				.click();
		await row.waitFor();
		const host = p.getByRole("button", { name: "New", exact: true }).first();
		await host.focus();
		await host.evaluate((e) => e.scrollIntoView({ block: "nearest" }));
		await p.waitForTimeout(200);
		await p.mouse.move(
			...(await projects.evaluate((e) => {
				const r = e.getBoundingClientRect();
				return [r.x + 12, r.y + 14];
			})),
		);
		await p.waitForTimeout(400);
		const top = await host.boundingBox(),
			r = await projects.boundingBox(),
			plus = await row
				.getByRole("button", { name: "New Coordinator project" })
				.boundingBox();
		console.log(
			w,
			JSON.stringify([top, r, plus]),
			"gap",
			r.y - top.y - top.height,
			await host.locator("svg").first().boundingBox(),
			await projects.locator("svg").first().boundingBox(),
		);
		await p.screenshot({
			path: ".review/live/rail-" + phase + "-" + w + ".png",
			clip: {
				x: 0,
				y: 0,
				width: Math.min(w, Math.ceil(plus.x + plus.width + 14)),
				height: Math.ceil(r.y + r.height + 52),
			},
		});
		if (!phase.includes("before")) {
			assert.ok(r.y - top.y - top.height >= 4);
			assert.ok(r.x + r.width <= plus.x + 1);
		}
	}
});
