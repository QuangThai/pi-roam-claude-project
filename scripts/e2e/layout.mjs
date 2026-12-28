import { chromium } from "playwright-core";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import { lab, port } from "./browser.mjs";
import { atlas } from "./controls.mjs";

assert.equal(port, "8917");
const theme = process.argv.includes("--stock") ? "stock" : "ink",
	path = `.review/layout/${theme}`;
mkdirSync(path, { recursive: true });
const url = await atlas();
assert.equal(new URL(url).origin, "http://127.0.0.1:8917");
const data = [],
	errors = [];
for (const z of [1, 1.25]) {
	const d = mkdtempSync(join(tmpdir(), "pi-zoom-"));
	mkdirSync(join(d, "Default"));
	writeFileSync(
		join(d, "Default", "Preferences"),
		JSON.stringify({
			partition: { default_zoom_level: { x: Math.log(z) / Math.log(1.2) } },
		}),
	);
	const c = await chromium.launchPersistentContext(d, {
		channel: "chrome",
		colorScheme: "dark",
		deviceScaleFactor: z === 1 ? 1.25 : 1,
		viewport: { width: 1280, height: 800 },
	});
	try {
		const state = JSON.parse(readFileSync(join(lab, "project-browser.json")));
		await c.addCookies(state.cookies);
		await c.addInitScript((entry) => {
			if (location.origin === entry.origin)
				for (const { name, value } of entry.localStorage)
					if (localStorage.getItem(name) === null)
						localStorage.setItem(name, value);
		}, state.origins[0]);
		const p = c.pages()[0];
		p.setDefaultTimeout(6500);
		p.on("pageerror", (e) => errors.push(e.message));
		const click = (name) =>
			p.getByRole("button", { name, exact: true }).first().click();
		for (const [width, height] of [
			[1280, 800],
			[390, 844],
			[320, 800],
			[768, 1024],
			[1100, 800],
			[1440, 900],
			[1920, 1080],
		]) {
			await p.setViewportSize({ width, height });
			if (p.url() === url) await p.reload();
			else await p.goto(url);
			await p
				.locator(".qp-toolbar")
				.waitFor({ state: "attached", timeout: 18000 });
			const bar = p.locator(".qp-tabs");
			if (!(await bar.isVisible()))
				await p.locator(".qp-top-toggle:visible").click();
			await p.locator(".qp-item").first().waitFor();
			await p.mouse.move(0, 0);
			const shot = async (state) => {
				await p.waitForTimeout(350);
				await p.screenshot({
					path: `${path}/${width}-${z}-${state}.png`,
				});
			};
			await shot("threads");
			const m = await p.evaluate(() => {
				const rect = (s) => {
					const { width, height, x, y } = document
						.querySelector(s)
						.getBoundingClientRect();
					return [width, height, x, y].map(Math.round);
				};
				return {
					ink: !!getComputedStyle(document.documentElement)
						.getPropertyValue("--th-canvas")
						.trim(),
					css: innerWidth,
					overflow: document.documentElement.scrollWidth - innerWidth,
					search: rect(".qp-filter .qp-search-field"),
					button: rect('.qp-filter [aria-label="+ New thread"]'),
					icon: rect('.qp-filter [aria-label="+ New thread"] svg'),
					gap: getComputedStyle(document.querySelector(".qp-filter")).gap,
				};
			});
			assert.equal(m.ink, theme.endsWith("ink"));
			assert.ok(Math.abs(m.css - width / z) < 2);
			await bar.getByRole("tab", { name: "Threads" }).focus();
			await p.keyboard.press("ArrowRight");
			m.focus = await p.evaluate(() => [
				document.activeElement.innerText,
				document.activeElement.matches(":focus-visible"),
				getComputedStyle(document.activeElement).outline,
			]);
			await shot("context");
			const heading = p.locator(".qp-context-heading");
			m.context = await heading.evaluate((row) => {
				const rect = (selector) =>
					row.querySelector(selector).getBoundingClientRect();
				const title = rect("h3");
				const actions = rect(".qp-doc-actions");
				const hint = row.parentElement.querySelector(".qp-instructions span");
				return {
					overlap: actions.top < title.bottom && actions.left < title.right,
					offset:
						actions.top >= title.bottom
							? null
							: Math.abs(
									title.y + title.height / 2 - actions.y - actions.height / 2,
								),
					overflow: hint.scrollWidth - hint.clientWidth,
				};
			});
			assert.ok(
				!m.context.overlap &&
					(m.context.offset ?? 0) <= 1 &&
					m.context.overflow <= 1,
				JSON.stringify(m.context),
			);
			if (m.css <= 900) {
				const close = p.getByRole("button", { name: "Close overview" });
				await close.press("Enter");
				const context = p.locator(".qp-mobile-context");
				await context.press("Enter");
				await heading.waitFor();
				await close.press("Enter");
				await p.locator(".qp-mobile-context:focus-visible").waitFor();
				await context.press("Enter");
				await bar.getByRole("tab", { name: "Context" }).focus();
			}
			await p.keyboard.press("ArrowLeft");
			await p.locator(".qp-item").first().click();
			await p.locator(".qp-columns aside [role=textbox]").first().waitFor();
			await shot("thread");
			m.worker = await p.evaluate(() => {
				const pane = document.querySelector(".qp-worker-head").closest("aside"),
					head = pane.querySelector(".qp-worker-head");
				return [
					pane.scrollWidth - pane.clientWidth,
					head.scrollWidth - head.clientWidth,
					document.documentElement.scrollWidth - innerWidth,
					...[...head.querySelectorAll("button svg")].map((e) =>
						Math.round(e.getBoundingClientRect().width),
					),
				];
			});
			m.inputs = await p.locator(".qp-frame [role=textbox]:visible").count();
			console.log(width, z, m.css, m.worker, m.inputs, m.focus[0]);
			data.push(Object.assign(m, { width, z }));
			await p.locator(".qp-worker-head button").first().click();
			if (width === 1280 && z === 1) {
				await click("+ New thread");
				await shot("new");
				await p
					.getByLabel("Assignments", { exact: true })
					.fill("Compare two sample labels");
				await shot("plan");
				m.form = await p
					.locator(".qp-proposals")
					.evaluate((f) =>
						[...f.querySelectorAll(".qp-submit button")].map((e) => [
							e.offsetHeight,
							e.offsetLeft,
							e.offsetWidth,
						]),
					);
			}
		}
	} finally {
		writeFileSync(
			`${path}/metrics.json`,
			JSON.stringify({ data, errors }, null, 2),
		);
		await c.clearCookies();
		await c
			.pages()[0]
			?.evaluate(() => localStorage.clear())
			.catch(() => {});
		await c.close();
	}
}
assert.deepEqual(errors, []);
assert.ok(
	data.every(
		(m) =>
			m.inputs === 1 &&
			m.overflow === 0 &&
			m.worker.slice(0, 3).every((x) => x <= 1) &&
			m.focus[0] === "Context" &&
			m.focus[1],
	),
);
