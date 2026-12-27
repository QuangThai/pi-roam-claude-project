import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
const fresh = process.env.PROJECT_FRESH === "1";
const secondary = process.env.PROJECT_SECONDARY === "1";
export const lab = join(
	process.env.LOCALAPPDATA,
	"Pi",
	fresh
		? "project-lab-release030-8126"
		: secondary
			? "project-lab-package-8126"
			: "project-lab-8126",
);
export const port = fresh ? "8918" : secondary ? "8917" : "8916";
const url = `http://127.0.0.1:${port}`;
const state = join(lab, "project-browser.json");
export async function run(fn) {
	for (const folder of [".review/live", ".review/after", ".review/e2e"])
		mkdirSync(folder, { recursive: true });
	const b = await chromium.launch({ channel: "chrome" });
	try {
		const c = await b.newContext({
			storageState: existsSync(state) ? state : undefined,
			viewport: { width: 1440, height: 900 },
		});
		const p = await c.newPage();
		p.setDefaultTimeout(15000);
		p.on("pageerror", (e) => console.error(e.message.slice(0, 120)));
		if (!existsSync(state)) {
			const r = spawnSync(
				process.execPath,
				[
					"node_modules/@earendil-works/pi-roam/dist/pi-roam.js",
					"start",
					"--dir",
					lab,
					"--port",
					port,
				],
				{ encoding: "utf8" },
			);
			const link = /http:\/\/127\.0\.0\.1:891[678]\/\S+/.exec(
				r.stdout + r.stderr,
			)?.[0];
			if (!link?.startsWith(`${url}/`)) throw Error("Missing lab link");
			await p
				.goto(link, { timeout: 30000, waitUntil: "domcontentloaded" })
				.catch(() => {
					throw Error("Lab sign-in failed");
				});
			await p.waitForTimeout(3000);
			await c.storageState({ path: state });
		}
		await p.goto(`${url}/?app=pi.coding.app`);
		await p.waitForTimeout(1800);
		const shot = async (name, w = 1440, h = 900) => {
			await p.setViewportSize({ width: w, height: h });
			await p.waitForTimeout(500);
			await p.screenshot({ path: `.review/${name}.png` });
		};
		await fn(p, shot);
	} finally {
		await b.close();
	}
}
export async function pickOption(trigger, name) {
	await trigger.click();
	const option = trigger
		.page()
		.getByRole("option", { name, exact: typeof name === "string" });
	await option.click();
	await option.waitFor({ state: "hidden", timeout: 3500 });
}

export async function projectAction(p, name) {
	// The menu exists before the coordinator does. Wait for its session first.
	if (name === "Project messages")
		await p
			.locator(".qp-main .qp-frame")
			.first()
			.waitFor({ state: "attached" });
	await p.getByRole("button", { name: "Project actions", exact: true }).click();
	await p.getByRole("menuitem", { name, exact: true }).click();
}

export async function suite(cases, defaults) {
	const names = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
	for (const name of names)
		if (!Object.hasOwn(cases, name))
			throw Error(`Choose one of ${Object.keys(cases).join(", ")}`);
	for (const name of new Set(names.length ? names : defaults)) {
		console.log("Running", name);
		await cases[name]();
	}
}
