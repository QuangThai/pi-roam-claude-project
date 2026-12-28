import { pickOption, port, projectAction, run, suite } from "./browser.mjs";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import assert from "node:assert/strict";
import { basename, join, sep } from "node:path";
import { tmpdir } from "node:os";

export async function atlas({ seed = false } = {}) {
	assert.equal(port, "8917");
	const path = ".review/atlas.url";
	if (seed || !existsSync(path)) {
		await run(async (p) => {
			const click = (name) =>
				p.getByRole("button", { name, exact: true }).first().click();

			await click("New Coordinator project");
			await click("New project");
			await p
				.getByLabel("Project name", { exact: true })
				.fill(`Atlas UI review ${Date.now()}`);
			await click("Create project");
			await click("Start coordinator");
			await p.locator(".qp-main [role=textbox]").first().waitFor();
			const url = p.url();
			await click("Project settings");
			await click("Environment");
			await p
				.getByRole("switch", { name: /Allow other projects to manage threads/ })
				.check();
			await click("Save settings");
			await click("+ New thread");
			const titles = [
				"A: Review the desktop release checklist and identify any missing keyboard checks without changing files",
				"B: Review the mobile release checklist and summarize any missing viewport and touch checks without changing files",
			];
			await p
				.getByLabel("Assignments", { exact: true })
				.fill(titles.join("\n"));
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

			writeFileSync(path, url);
		});
	}
	const url = readFileSync(path, "utf8").trim();
	assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
	return url;
}

async function buttons() {
	assert.equal(port, "8917");
	const phase = process.argv.includes("--stock") ? "stock" : "ink";
	mkdirSync(".review/live", { recursive: true });
	const url = await atlas({ seed: process.argv.includes("--seed") });
	await run(async (p) => {
		p.setDefaultTimeout(6500);
		const errors = [];
		p.on("pageerror", (e) => errors.push(e.message));
		const side = p.locator(".qp-columns > aside"),
			bar = p.locator(".qp-tabs");
		const click = (name) =>
			p.getByRole("button", { name, exact: true }).first().click();
		for (const width of [1280, 390, 320, 1100, 1101, 1536]) {
			const zoom = width === 1536 ? 1.25 : 1;
			await p.setViewportSize({ width, height: 844 });
			await p.emulateMedia({
				colorScheme: width === 320 || width === 1100 ? "light" : "dark",
			});
			await p.goto(url);
			await p.locator(".qp-toolbar").waitFor({ state: "attached" });
			if (zoom !== 1)
				await p.evaluate((z) => {
					document.documentElement.style.zoom = z;
				}, zoom);
			if (!(await bar.isVisible()))
				await p.locator(".qp-top-toggle:visible").click();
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
					path: `.review/live/check-${phase}-${width}-${n}.png`,
					clip: {
						x,
						y: r.y,
						width: Math.min(width - x, r.x + r.width - x),
						height: Math.min(r.height, menu ? 540 : 460),
					},
				});
			}
			await snap("list");
			{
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
			{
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
					assert.ok((await row.innerText()).includes("release checklist"));
					assert.ok(
						await row.evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
					);
				}
			}
			await p.locator(".qp-item").first().click();
			await click("Thread controls");
			await p.mouse.move(0, 0);
			await snap("menu", true);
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
				await field.fill(`${original} QA`);
				await click("Save name");
				await side
					.locator(".qp-worker-head strong")
					.getByText(`${original} QA`, { exact: true })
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
		assert.deepEqual(errors, []);
	});
}
async function forms() {
	assert.equal(port, "8917");
	const phase = process.argv.includes("--stock") ? "stock" : "ink";
	const atlasURL = await atlas();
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
				path: `.review/live/forms-${phase}-${n}-${w}.png`,
			});
		};
		const name = `Cedar Source ${Date.now()}`;
		const folder = mkdtempSync(join(tmpdir(), "cedar-demo-"));
		writeFileSync(
			join(folder, "example.ts"),
			"export const fixtureCode = 428;",
		);
		await click("New Coordinator project");
		await click("New project");
		await p.getByLabel("Project name", { exact: true }).fill(name);
		await click("Create project");
		await click("Link repository or folder");
		await p
			.getByRole("combobox")
			.filter({ visible: true })
			.first()
			.fill(folder + sep);
		await p
			.getByRole("option")
			.filter({ hasText: basename(folder) })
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
		const url = p.url();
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
				await p.goto(atlasURL);
				await projectAction(p, "Project messages");
				await pickOption(p.getByLabel("Destination project"), name);
				await pickOption(
					p.getByLabel("Project action", { exact: true }),
					"Repository",
				);
			}
			if (loc === "context") {
				await p.getByText("Working folder settings", { exact: true }).click();
				await p.getByText("Browse repository files", { exact: true }).click();
			}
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
				assert.deepEqual(m, [36, 36, 32, 32, 12, 8, 16, 0]);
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
}
async function header() {
	assert.equal(port, "8917");
	const url = await atlas();
	assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
	await run(async (p) => {
		const errors = [];
		p.on("pageerror", (e) => errors.push(e.message));
		await p.goto(url);
		const row = p.locator(".qt-rail");
		const title = p.locator('[data-title-bar-slot="title"]');
		const crumb = title.locator(".qp-path");
		const button = (name) =>
			p.getByRole("button", { name, exact: true }).first();
		await crumb.waitFor();
		const name = await crumb.locator("span[title]").innerText();
		const check = async () => {
			const end = await p.locator('[data-title-bar-slot="end"]').boundingBox();
			const r = await title.boundingBox();
			assert.ok(r && end && r.width > 0 && r.x + r.width <= end.x + 1);
			assert.ok((await title.innerText()).includes(name));
		};
		await check();
		await crumb.getByRole("button").click();
		await p.locator(".qp-library .qp-dismiss").click();
		await projectAction(p, "Pin");
		await button("Pinned projects").waitFor();
		await p.mouse.move(600, 400);
		for (const icon of await row.locator("button svg").all()) {
			assert.equal(
				await icon.evaluate((e) => getComputedStyle(e).opacity),
				"1",
			);
			const r = await icon.boundingBox();
			console.log("rail icon", r.width, r.height);
			assert.ok(r.width >= 15 && r.width === r.height);
		}
		await projectAction(p, "Unpin");
		console.log("PASS breadcrumb and pinned controls");
		await p
			.getByRole("button", { name: /Collapse sidebar|Hide sidebar/ })
			.first()
			.click();
		await crumb.waitFor({ state: "hidden" });
		await p.waitForTimeout(450);
		await check();
		console.log("PASS collapsed title");
		await p
			.getByRole("button", {
				name: /Expand sidebar|Show sidebar|Projects and sessions/,
			})
			.first()
			.click();
		await crumb.waitFor();
		await p.evaluate(() => {
			document.body.style.zoom = "125%";
		});
		await p.waitForTimeout(450);
		await check();
		console.log("PASS reopened and zoom");
		await p.evaluate(() => {
			document.body.style.zoom = "";
		});
		await p.setViewportSize({ width: 390, height: 844 });
		await crumb.waitFor({ state: "hidden" });
		await check();
		if (await button("Close overview").isVisible())
			await button("Close overview").click();
		await projectAction(p, "Project messages");
		await button("Close project panel").click();
		await projectAction(p, "Project messages");
		await p.getByRole("button", { name: "Workflows", exact: true }).click();
		await button("New workflow").waitFor();
		await button("Close project panel").click();
		assert.deepEqual(errors, []);
		console.log("PASS mobile and menu actions");
	});
}
async function sidebar() {
	assert.equal(port, "8917");
	const phase = process.argv.includes("--stock") ? "stock" : "ink";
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
				path: `.review/live/rail-${phase}-${w}.png`,
				clip: {
					x: 0,
					y: 0,
					width: Math.min(w, Math.ceil(plus.x + plus.width + 14)),
					height: Math.ceil(r.y + r.height + 52),
				},
			});
			assert.ok(r.y - top.y - top.height >= 4);
			assert.ok(r.x + r.width <= plus.x + 1);
		}
	});
}
if (import.meta.main)
	await suite({ buttons, forms, header, sidebar }, [
		"buttons",
		"forms",
		"header",
		"sidebar",
	]);
