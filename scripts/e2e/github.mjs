import assert from "node:assert/strict";
import { basename, join, sep } from "node:path";
import { port, run } from "./browser.mjs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

assert.equal(port, "8917", "Use secondary lab");
const folder = mkdtempSync(join(tmpdir(), "pi-pr-"));
const git = (...args) =>
	execFileSync("git", args, { cwd: folder, windowsHide: true });
git(
	"init",
	"-q",
	"-b",
	process.env.PROJECT_PR_BRANCH === "1"
		? "bagtoad/release-error-propagation"
		: "main",
);
git("remote", "add", "origin", "https://github.com/cli/cli.git");
git(
	"-c",
	"user.name=Lab",
	"-c",
	"user.email=lab@example.invalid",
	"commit",
	"--allow-empty",
	"-qm",
	"Fixture",
);
const url = "https://github.com/cli/cli/pull/15384";
await run(async (p, shot) => {
	const errors = [];
	p.on("pageerror", (e) => errors.push(e.message));
	const click = (name) =>
		p.getByRole("button", { name, exact: true }).first().click();
	const panel = p.locator(".qp-columns > aside"),
		pr = panel.locator(".qp-pull");
	try {
		await click("New Coordinator project");
		await click("New project");
		await p
			.getByLabel("Project name", { exact: true })
			.fill(`Pull request lab ${Date.now()}`);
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
		await click("Start coordinator");
		await p.locator(".qp-main .qp-frame [role=textbox]").first().waitFor();
		await click("+ New thread");
		await p
			.getByLabel("Assignments", { exact: true })
			.fill("Review release lookup");
		await click("Save draft");
		await panel
			.locator(".qp-item")
			.filter({ hasText: "Review release lookup" })
			.first()
			.click();
		await pr.locator("summary").first().click();
		const input = pr.getByLabel("Pull request URL or number");
		await input.fill("https://github.com/other/other/pull/15384");
		await click("Link PR");
		await pr.getByText(/Paste a PR link/).waitFor({ timeout: 6500 });
		console.log("PASS mismatched repository rejected");
		if (process.env.PROJECT_PR_BRANCH === "1") {
			await input.clear();
			await click("Find by branch");
		} else {
			await input.fill(url);
			await click("Link PR");
		}
		await pr.locator("a").first().waitFor({ timeout: 18000 });
		assert.equal(await pr.locator("a").first().getAttribute("href"), url);
		if (process.env.PROJECT_PR_BRANCH === "1")
			console.log("PASS detected open PR from the checked-out branch");
		console.log((await pr.innerText()).slice(0, 470));
		await pr
			.getByText(/Checks · /)
			.first()
			.click();
		await pr.locator(".qp-check").first().waitFor();
		await pr.getByText(/Files changed/).click();
		await pr.locator(".qp-file-change").first().click();
		await pr.locator("pre").waitFor({ timeout: 22000 });
		console.log(
			"PASS real patch and checks",
			(await pr.locator("pre").innerText()).slice(0, 75),
		);
		await click("Preview PR diff");
		await pr
			.getByText("Pull request diff", { exact: true })
			.waitFor({ timeout: 22000 });
		assert.ok((await pr.locator("pre").innerText()).includes("File "));
		await click("Review with coordinator");
		await pr.getByText("Sent to coordinator").waitFor({ timeout: 22000 });
		await p
			.locator(".qp-main")
			.getByText(/Pull request review/)
			.first()
			.waitFor({ state: "attached" });
		await click("Refresh");
		await pr
			.getByText(/Contacting GitHub/)
			.waitFor({ state: "hidden", timeout: 25000 });
		if (await pr.getByText("Watch CI", { exact: true }).count()) {
			await click("Watch CI");
			await pr.getByText("Pause CI").waitFor({ timeout: 20000 });
			await click("Pause CI");
			await pr.getByText("Watch CI").waitFor();
		}
		await p.reload();
		await panel.locator(".qp-item,.qp-pull").first().waitFor();
		if (!(await pr.count())) await panel.locator(".qp-item").first().click();
		await pr.locator("summary").first().click();
		await click("Unlink PR");
		await input.waitFor();
		assert.deepEqual(errors, []);
		console.log(
			"PASS send to coordinator, refresh, watch controls, reload, unlink, no page errors",
		);
	} catch (e) {
		console.log((await p.locator(".qp-workspace").innerText()).slice(-650));
		await shot("live/github-error");
		throw e;
	}
});
