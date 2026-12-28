import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { basename, join, resolve, sep } from "node:path";
import { port, run } from "./browser.mjs";

assert.equal(port, "8917");
const folder = mkdtempSync(join(tmpdir(), "Roam worktree "));
const git = (...args) =>
	execFileSync("git", args, {
		cwd: folder,
		windowsHide: true,
		encoding: "utf8",
	}).trim();
git("init", "-q", "-b", "main");
const proof = "project-proof.txt";
writeFileSync(join(folder, proof), "original");
git("add", proof);
git(
	"-c",
	"user.name=Lab",
	"-c",
	"user.email=lab@example.invalid",
	"commit",
	"-qm",
	"Fixture",
);
writeFileSync(
	join(folder, ".git", "hooks", "post-checkout"),
	"#!/bin/sh\necho ran > hook-marker.txt\n",
	{ mode: 0o755 },
);
const sha = git("rev-parse", "HEAD");
writeFileSync(join(folder, proof), "preserve me");
writeFileSync(join(folder, "untracked.txt"), "local only");
const original = git("status", "--porcelain");
const list = () =>
	git("worktree", "list", "--porcelain")
		.split("\n")
		.filter((s) => s.startsWith("worktree "))
		.map((s) => resolve(s.slice(9)))
		.slice(1);
await run(async (p, shot) => {
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	const click = (label) =>
		p.getByRole("button", { name: label, exact: true }).first().click();
	const panel = p.locator(".qp-columns > aside");
	try {
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name", { exact: true })
			.fill(`Worktree lab ${Date.now()}`);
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
		const option = p.getByRole("switch", {
			name: "Isolate new worker threads",
		});
		assert.equal(await option.isChecked(), false);
		await option.check();
		await click("Advanced");
		await click("Save settings");
		await p.locator(".qp-settings").waitFor({ state: "hidden", timeout: 6500 });
		await click("Start coordinator");
		await p.locator(".qp-main .qp-frame [role=textbox]").first().waitFor();
		await click("+ New thread");
		await p
			.getByLabel("Assignments", { exact: true })
			.fill("Lab proof alpha\nLab proof beta");
		await click("Start 2 threads");
		await panel.locator(".qp-item").nth(1).waitFor({ timeout: 20000 });
		const paths = list();
		assert.equal(paths.length, 2);
		console.log("PASS two separate checkouts", paths);
		for (const dir of paths) {
			assert.equal(
				execFileSync("git", ["rev-parse", "HEAD"], {
					cwd: dir,
					encoding: "utf8",
				}).trim(),
				sha,
			);
			assert.ok(!existsSync(join(dir, "untracked.txt")));
			assert.ok(!existsSync(join(dir, "hook-marker.txt")));
		}
		const values = () =>
			paths.map((dir) => readFileSync(join(dir, proof), "utf8").trim()).sort();
		for (let n = 0; n < 50 && !values().includes("beta"); n++)
			await p.waitForTimeout(500);
		assert.deepEqual(values(), ["alpha", "beta"]);
		assert.equal(readFileSync(join(folder, proof), "utf8"), "preserve me");
		assert.equal(git("status", "--porcelain"), original);
		assert.equal(git("branch", "--show-current"), "main");
		console.log("PASS isolated writes and dirty source preserved");
		await panel
			.locator('.qp-item [aria-label="Reports received"]')
			.nth(1)
			.waitFor({ timeout: 25000 });
		await panel
			.locator(".qp-item")
			.filter({ hasText: "Lab proof alpha" })
			.first()
			.click();
		await panel.locator(".qp-tree summary").first().click();
		await click("Review changes");
		await panel.getByText(/Also changed in the source/).waitFor();
		await panel.getByText(/Same lines edited/).waitFor();
		await panel.getByText("Tracked file diff").click();
		await panel
			.locator(".qp-tree pre")
			.filter({ hasText: /\+alpha/ })
			.waitFor();
		await shot("live/worktree-diff", 1280, 800);
		const alpha = paths.find(
			(d) => readFileSync(join(d, proof), "utf8").trim() === "alpha",
		);
		const checkout = (...args) =>
			execFileSync("git", ["-c", "core.hooksPath=/dev/null", ...args], {
				cwd: alpha,
				encoding: "utf8",
				windowsHide: true,
			}).trim();
		const branch = checkout("branch", "--show-current");
		checkout("branch", "-m", "lab-moved");
		try {
			await click("Refresh changes");
			await panel
				.getByText(/worktree branch or Git repository changed/)
				.waitFor();
		} finally {
			checkout("branch", "-m", branch);
		}
		console.log("PASS switched branch blocked, hooks suppressed");
		await p.locator(".qp-worker-head button").first().click();
		await click("Project settings");
		await click("General");
		await click("Archive project");
		await click("Confirm archive");
		await p.getByRole("heading", { name: "Archived project" }).waitFor();
		assert.deepEqual(values(), ["alpha", "beta"]);
		await click("Restore project");
		await panel.waitFor();
		console.log("PASS archive and restore retain both dirty worktrees");
		await p.reload();
		await panel.locator(".qp-item,.qp-tree").first().waitFor();
		if (!(await panel.locator(".qp-tree").count()))
			await panel
				.locator(".qp-item")
				.filter({ hasText: "Lab proof alpha" })
				.first()
				.click();
		await panel.locator(".qp-tree").waitFor();
		assert.deepEqual(list(), paths);
		assert.deepEqual(errors, []);
		console.log("PASS overlap warning, diff, reload and no page errors");
	} catch (e) {
		console.log((await p.locator(".qp-workspace").innerText()).slice(-950));
		await shot("live/worktree-error");
		throw e;
	}
});
