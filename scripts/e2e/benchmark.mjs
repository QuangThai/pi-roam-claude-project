import { cpSync, readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { run, port } from "./browser.mjs";
import assert from "node:assert/strict";
assert.equal(port, "8918");
// Make a separate fixture copy. The installed plugin and source tree stay untouched.
if (process.argv[2] === "fixture") {
	const source = resolve(process.argv[3]);
	assert.equal(
		JSON.parse(readFileSync(join(source, "package.json"), "utf8")).name,
		"pi-roam-project",
	);
	const dir = mkdtempSync(join(tmpdir(), "project-bench-"));
	const pkg = JSON.parse(readFileSync(join(source, "package.json"), "utf8"));
	for (const file of [...pkg.files, "README.md", "package.json"]) {
		assert.match(file, /^[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9]+)*$/);
		cpSync(join(source, file), join(dir, file), { recursive: true });
	}
	const file = join(dir, "src/ui/library/projects.tsx");
	const code = readFileSync(file, "utf8");
	const marker = 'const all = listed.kind === "ready" ? listed.rows : [];';
	const key = /(const pref = r.pref[\s\S]*?return \{\s*\.\.\.r,)/;
	assert.ok(code.includes(marker) && key.test(code));
	writeFileSync(
		file,
		code
			.replace(
				marker,
				`const all=useMemo(()=>{
 const rows=listed.kind==="ready"?listed.rows.filter(r=>r.kind===Board.name):[];
 const n=Number(sessionStorage.getItem("demoN"));
 return rows.length&&[100,300,500].includes(n)?Array.from({length:n},(_,i)=>({...rows[i%rows.length],name:"Demo "+(i%2?"Cedar":"Ocean")+" "+i})):rows;
 },[listed]);`,
			)
			.replace(key, '$1\nthing:(r.thing+"-"+index) as typeof r.thing,'),
	);
	console.log(dir);
} else
	await run(async (p) => {
		p.setDefaultTimeout(60000);
		for (const n of [100, 300, 500]) {
			await p.evaluate((n) => sessionStorage.setItem("demoN", String(n)), n);
			await p.goto("http://127.0.0.1:8918/?app=quangthai.project.projects");
			const start = Date.now();
			await p.reload();
			await p.locator(".qp-grid > div").first().waitFor();
			console.log("first", n, Date.now() - start);
			await p.waitForTimeout(1500);
			const count = await p.locator(".qp-grid > div").count();
			assert.ok(
				await p
					.locator(".qp-card-title")
					.filter({ hasText: "Demo Ocean" })
					.count(),
				"Install the disposable fixture first",
			);
			console.log("dataset", n, "rendered", count);
			await p
				.getByRole("button", { name: "Search projects", exact: true })
				.click();
			const input = p.getByLabel("Search projects", { exact: true });
			await p.evaluate(() => {
				const read = Storage.prototype.getItem;
				window.reads = 0;
				Storage.prototype.getItem = function (k) {
					if (k.startsWith("quangthai.project.")) window.reads++;
					return read.call(this, k);
				};
			});
			for (let j = 0; j < 4; j++) {
				const results = [];
				for (const q of ["Cedar", ""]) {
					const start = await p.evaluate(() => {
						window.reads = 0;
						return performance.now();
					});
					await input.fill(q);
					await p.waitForFunction(
						(q) =>
							q
								? !document
										.querySelector(".qp-card-title")
										?.innerText.includes("Ocean") &&
									![...document.querySelectorAll(".qp-card-title")].some((el) =>
										el.innerText.includes("Ocean"),
									)
								: [...document.querySelectorAll(".qp-card-title")].some((el) =>
										el.innerText.includes("Ocean"),
									),
						q,
					);
					results.push(
						await p.evaluate(async (start) => {
							await new Promise((resolve) =>
								requestAnimationFrame(() => requestAnimationFrame(resolve)),
							);
							return [
								Math.round(performance.now() - start),
								window.reads,
								document.querySelectorAll(".qp-grid > div").length,
							];
						}, start),
					);
				}
				console.log(n, j, JSON.stringify(results));
			}
		}
	});
