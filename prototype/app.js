const $ = (id) => document.getElementById(id);
const esc = (s) =>
	String(s)
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
const icon = (n) => icons[n];
const btn = (fn, label, cls = "", title = "") =>
	`<button type="button" class="${cls}" onclick="${fn}" title="${title}" aria-label="${title || label.replace(/<[^>]*>/g, "").trim()}">${label}</button>`;
const spacer = '<span class="grow"></span>';
const states = {
	ask: ["Needs your input", "Needs you", "circle-help"],
	review: ["Ready for review", "Review", "git-pull-request"],
	run: ["Working", "Working", "loader"],
	queue: ["Queued", "Queued", "clock-3"],
	fail: ["Failed", "Failed", "circle-alert"],
	stop: ["Stopped", "Stopped", "circle-pause"],
	done: ["Resolved", "Resolved", "circle-check-big"],
};
const mark = (s) => `<span class="mark ${s}">${icon(states[s][2])}</span>`;
const badge = (s) => `<span class="badge ${s}">${states[s][1]}</span>`;
const palettes = [
	"Ink",
	"Tide",
	"Moss",
	"Ember",
	"Clay",
	"Rose",
	"Dusk",
	"Slate",
	"Dracula",
	"Catppuccin",
	"Tokyo Night",
	"Gruvbox",
	"Nord",
	"Solarized",
	"One",
	"Rosé Pine",
	"Everforest",
	"Kanagawa",
	"Ayu",
	"GitHub",
	"Night Owl",
];
const paletteId = (name) =>
	name.replaceAll(" ", "").replace("é", "e").toLowerCase();
function applyTheme() {
	const root = document.documentElement;
	root.dataset.colorScheme = data.scheme || "dark";
	root.dataset.quangthaiLight = data.light || "nightowl";
	root.dataset.quangthaiDark = data.dark || "ink";
}
function switchTheme() {
	data.scheme = data.scheme === "light" ? "dark" : "light";
	applyTheme();
	try {
		localStorage.setItem(key, JSON.stringify(data));
	} catch {
		volatile = true;
	}
}
function paletteSelect(mode, label) {
	const current = data[mode] || (mode === "light" ? "nightowl" : "ink");
	return (
		'<label for="' +
		mode +
		'">' +
		label +
		'</label><select id="' +
		mode +
		'">' +
		palettes
			.map(
				(name) =>
					'<option value="' +
					paletteId(name) +
					'" ' +
					(current === paletteId(name) ? "selected" : "") +
					">" +
					name +
					"</option>",
			)
			.join("") +
		"</select>"
	);
}
const seed = () => ({
	limit: 2,
	guide:
		"Keep the current accent color. Check both light and dark mode. Write documentation in English.",
	tasks: [
		[
			"Settings layout",
			"ask",
			"Choose how to group settings",
			"Reorganize the groups in Settings.",
			"write",
		],
		[
			"Fix dark mode",
			"review",
			"4 files changed",
			"Improve the contrast of labels and borders in dark mode.",
			"write",
		],
		[
			"Optimize the sidebar",
			"run",
			"Measuring render time",
			"Measure latency when switching between 50 sessions and identify the cause.",
			"read",
		],
		[
			"Update the README",
			"run",
			"Reviewing instructions",
			"Check the installation guide against the current UI.",
			"read",
		],
		[
			"Audit palettes",
			"done",
			"Checked 21 palettes",
			"List the light and dark variants of each palette.",
			"read",
		],
	].map(([name, s, note, goal, mode]) => ({
		name,
		s,
		note,
		goal,
		mode,
		attempt: 1,
		messages: [],
	})),
	log: [
		["10:32", "The settings worker needs a layout decision."],
		["10:31", "Received the dark mode report."],
		["10:26", "Started two investigations."],
		["10:24", "Approved the audit of 21 palettes."],
	],
	chat: [],
});
const key = "pi-roam-project.demo.en.v1";
let data = seed(),
	tab = 0,
	volatile = false;
try {
	data = JSON.parse(localStorage.getItem(key)) || data;
} catch {
	volatile = true;
}
const time = () =>
	new Date().toLocaleTimeString("en-GB", {
		hour: "2-digit",
		minute: "2-digit",
	});
const record = (t) => data.log.unshift([time(), t]);
function panels(cls) {
	$("app").className = cls;
}
let searchTerm = "",
	filterState = "";
function filterThreads() {
	searchTerm = $("threadSearch").value;
	filterState = $("threadFilter").value;
	let count = 0;
	for (const group of document.querySelectorAll(".threadGroup")) {
		let n = 0;
		for (const row of group.querySelectorAll(".task")) {
			row.hidden = !!(
				(filterState && !row.classList.contains(filterState)) ||
				!row.textContent.toLowerCase().includes(searchTerm.toLowerCase())
			);
			if (!row.hidden) n++;
		}
		group.hidden = !n;
		group.querySelector(".count").textContent = n;
		count += n;
	}
	$("empty").hidden = count > 0;
}
function showFiles() {
	const files = data.files || [];
	return (
		'<div class="row"><b>All files</b>' +
		spacer +
		btn("newNote()", icon("plus"), "", "Add note") +
		"</div><h3>Pinned</h3>" +
		(files.some((f) => f.pin)
			? files
					.map((f, i) =>
						f.pin
							? btn(
									"showNote(" + i + ")",
									esc(f.title),
									"outline",
									"Open pinned note " + i,
								)
							: "",
					)
					.join("")
			: '<p class="sub">Pin a project note for quick access.</p>') +
		"<h3>Files and folders</h3><p>" +
		icon("folder-git-2") +
		" pi-roam-theme · Sample folder</p>" +
		files
			.map(
				(f, i) =>
					'<div class="row">' +
					btn("showNote(" + i + ")", esc(f.title), "grow", "Read note " + i) +
					btn("pin(" + i + ")", f.pin ? "Unpin" : "Pin", "outline") +
					"</div>",
			)
			.join("")
	);
}
function newNote() {
	popup(
		"Add project note",
		'<form id="noteForm"><label for="noteName">Name</label><input id="noteName" required maxlength="80"><label for="noteText">Contents</label><textarea id="noteText" required rows="5" maxlength="4000"></textarea><div class="actions"><button class="primary">Add note</button></div></form>',
	);
	$("noteForm").onsubmit = (e) => {
		e.preventDefault();
		const title = $("noteName").value.trim();
		if (!title) return;
		(data.files ??= []).push({ title, text: $("noteText").value });
		record("Added note · " + title);
		save();
	};
}
function showNote(i) {
	const f = data.files[i];
	popup(f.title, '<div class="box">' + esc(f.text) + "</div>");
}
function pin(i) {
	const f = data.files[i];
	f.pin = !f.pin;
	record((f.pin ? "Pinned" : "Unpinned") + " · " + f.title);
	save();
}
function threadPane(name, html) {
	panels("show");
	$("overview").innerHTML =
		"<header>" +
		btn("openTab(0)", "‹ Threads", "outline") +
		'<h2 class="grow">' +
		esc(name) +
		"</h2>" +
		btn("toggle()", icon("x"), "", "Close thread") +
		'</header><div class="scroll body threadDetail">' +
		html +
		"</div>";
}
function modelChoice(id, label) {
	return (
		'<label for="' +
		id +
		'">' +
		label +
		'</label><select id="' +
		id +
		'">' +
		["Workspace default", "Fast", "Balanced", "Thorough"]
			.map(
				(v) =>
					"<option " +
					(data[id] === v ? "selected" : "") +
					">" +
					v +
					"</option>",
			)
			.join("") +
		"</select>"
	);
}
function openTab(i) {
	tab = i;
	panels("show");
	render();
}
function toggle() {
	panels(
		innerWidth > 1100
			? $("app").classList.contains("hide")
				? ""
				: "hide"
			: $("app").classList.contains("show")
				? ""
				: "show",
	);
}
function plan(ids) {
	return (
		'<div class="plan">' +
		ids
			.map((i) => {
				const t = data.tasks[i];
				return btn(
					"detail(" + i + ")",
					mark(t.s) +
						'<b class="grow">' +
						esc(t.name) +
						"</b>" +
						badge(t.s) +
						icon("arrow-up-right"),
					"",
					"Open thread " + (i + 1),
				);
			})
			.join("") +
		"</div>"
	);
}
function reply(html, at) {
	return `<div class="who"><span>Coordinator</span><small>${at}</small></div><div class="reply">${html}</div>`;
}
function render() {
	applyTheme();
	const tasks = data.tasks,
		runs = tasks.filter((t) => t.s === "run").length;
	$("nav").innerHTML =
		`<div class="brand"><span class="piMark" aria-label="Pi"></span><small>Project · Demo</small>${spacer}${btn("panels('')", icon("x"), "navClose", "Close menu")}</div>
 ${btn("createTask()", icon("plus") + "New thread", "new")}
 <div class="label">Projects</div><div class="row project"><i>${icon("folder-git-2")}</i><b>Pi Roam Theme</b></div>
 ${btn("panels('');$('promptText').focus()", icon("messages-square") + "Coordinator", "active")}
 ${["Overview", "Context", "Activity"].map((l, i) => btn("openTab(" + i + ")", icon(["panels-top-left", "book-open", "history"][i]) + l)).join("")}
 <div class="label" style="margin-top:30px">Recent threads</div><div class="recentList">${tasks
		.map((t, i) => [t, i])
		.sort((a, b) => (b[0].updated || 0) - (a[0].updated || 0))
		.slice(0, 5)
		.map(([t, i]) =>
			btn(
				"detail(" + i + ")",
				icon(states[t.s][2]) +
					'<span class="recent">' +
					esc(t.name) +
					"</span>",
				"",
				"Open details " + (i + 1),
			),
		)
		.join("")}</div>
 ${spacer}<footer>${btn("settings()", icon("settings-2") + "Project settings")}${btn("resetDemo()", icon("rotate-ccw") + "Reset demo")}</footer>`;
	$("heading").innerHTML =
		btn("panels('menu')", icon("menu"), "mobile", "Open menu") +
		"<h1><span>Pi Roam Theme / </span>Coordinator</h1>" +
		spacer +
		'<div class="row live">' +
		runs +
		"/" +
		data.limit +
		" running</div>" +
		btn(
			"switchTheme()",
			'<span class="schemeIcon"></span>',
			"",
			"Switch light and dark mode",
		) +
		btn("settings()", icon("settings-2"), "", "Project settings") +
		btn("toggle()", icon("panel-right"), "", "Toggle overview");
	$("controls").innerHTML =
		btn("createTask()", icon("plus") + "New thread") +
		spacer +
		btn(
			"settings()",
			icon("layers") + runs + "/" + data.limit,
			"",
			"Concurrency limit",
		) +
		'<button class="primary" aria-label="Send">' +
		icon("arrow-up") +
		"</button>";
	$("hint").textContent = volatile
		? "Simulation · Saved for this session only"
		: "Local simulation · No AI calls or file changes";
	$("chat").innerHTML =
		'<div class="bubble">Fix dark mode, optimize the sidebar, reorganize settings and update the README.</div>' +
		reply(
			"<p>I split the work into four threads. Each worker can use the results of the palette audit.</p>" +
				plan([0, 1, 2, 3]) +
				(tasks[0].s === "ask"
					? `<div class="question"><div class="row">${icon("circle-help")}<b>Settings needs your input</b></div>Should I keep the existing groups or split them into tabs?<br>${btn("answer(0)", "Keep groups")}${btn("answer(1)", "Use tabs")}</div>`
					: ""),
			"10:32",
		) +
		data.chat
			.map(
				(m) =>
					(m.user ? '<div class="bubble">' + esc(m.user) + "</div>" : "") +
					reply(
						"<p>" + esc(m.text) + "</p>" + (m.ids?.length ? plan(m.ids) : ""),
						m.at,
					),
			)
			.join("");
	let body = `<div class="row finder"><input type="search" id="threadSearch" placeholder="Search threads" aria-label="Search threads"><select id="threadFilter" aria-label="Filter threads"><option value="">All states</option>${Object.entries(
		states,
	)
		.map(([s, [l]]) => '<option value="' + s + '">' + l + "</option>")
		.join(
			"",
		)}</select></div><div class="row"><b>Progress</b>${spacer}<small>${tasks.filter((t) => t.s === "done").length}/${tasks.length} complete</small></div><div class="bar">${tasks.map((t) => '<span class="' + t.s + '"></span>').join("")}</div>`;
	for (const [s, [label]] of Object.entries(states)) {
		const rows = tasks.map((t, i) => [t, i]).filter(([t]) => t.s === s);
		if (rows.length)
			body +=
				'<details class="threadGroup" open><summary class="group">' +
				label +
				'<span class="count">' +
				rows.length +
				"</span></summary>" +
				rows
					.map(([t, i]) =>
						btn(
							"detail(" + i + ")",
							mark(s) +
								'<span class="grow"><b>' +
								esc(t.name) +
								"</b><small>" +
								esc(t.note) +
								(i === 1 && s === "review" && t.attempt === 1
									? ' · <span class="plus">+128</span> <span class="minus">−42</span>'
									: "") +
								"</small></span>" +
								icon("chevron-right"),
							"task " + s,
							"View thread " + (i + 1),
						),
					)
					.join("") +
				"</details>";
	}
	body += '<p id="empty" hidden>No matching threads.</p>';
	if (tab === 1)
		body =
			'<b>Goal</b><p>Prepare Pi Roam Theme for the next release.</p><b>Shared instructions</b><p style="white-space:pre-wrap">' +
			esc(data.guide || "No instructions yet.") +
			"</p>" +
			btn("settings()", "Edit instructions", "outline") +
			"<h3>Saved decisions</h3><p>" +
			esc(tasks[0].decision || "No settings layout selected yet.") +
			"</p><b>Working environment</b><p>pi-roam-theme · local<br>One writer at a time.</p>";
	if (tab === 1) body = showFiles() + body;
	if (tab === 2)
		body = data.log
			.map(
				([at, t]) =>
					'<div class="event"><small>' + at + "</small>" + esc(t) + "</div>",
			)
			.join("");
	$("overview").innerHTML =
		"<header><h2>Overview</h2>" +
		spacer +
		btn("toggle()", icon("x"), "", "Close overview") +
		'</header><div class="tabs">' +
		["Threads", "Context", "Activity"]
			.map((l, i) => btn("openTab(" + i + ")", l, i === tab ? "chosen" : ""))
			.join("") +
		'</div><div class="scroll body">' +
		body +
		"</div>";
	if (tab === 0) {
		$("threadSearch").value = searchTerm;
		$("threadFilter").value = filterState;
		$("threadSearch").oninput = filterThreads;
		$("threadFilter").onchange = filterThreads;
		filterThreads();
	}
}
function save() {
	let active = data.tasks.filter((t) => t.s === "run");
	for (const t of data.tasks
		.filter((t) => t.s === "queue")
		.sort((a, b) => a.queued - b.queued)) {
		if (active.length >= data.limit) {
			t.note = "Concurrency limit reached";
			continue;
		}
		if (t.mode === "write" && active.some((a) => a.mode === "write")) {
			t.note = "Waiting for the current writer";
			continue;
		}
		t.s = "run";
		t.note = "Working on your request";
		active.push(t);
		record("Started · " + t.name);
	}
	try {
		localStorage.setItem(key, JSON.stringify(data));
	} catch {
		volatile = true;
	}
	$("modal").close();
	render();
	$("feed").scrollTop = $("feed").scrollHeight;
}
function say(text, ids, user) {
	data.chat.push({ text, ids, user, at: time() });
	save();
}
function popup(title, html) {
	$("modal").innerHTML =
		'<div class="row"><h2 id="title">' +
		esc(title) +
		"</h2>" +
		spacer +
		btn("$('modal').close()", icon("x"), "", "Close") +
		"</div>" +
		html;
	$("modal").showModal();
}
function queue(t) {
	t.s = "queue";
	t.queued = Date.now();
	t.note = "Waiting for a slot";
}
function answer(i) {
	const t = data.tasks[0];
	t.decision = ["Keep groups", "Use tabs"][i];
	t.messages.push(t.decision);
	t.updated = Date.now();
	queue(t);
	record("Settings layout · " + t.decision);
	say(
		"I saved your layout choice. The settings thread will resume when a slot is available.",
		[0],
		t.decision,
	);
}
function act(i, s) {
	const t = data.tasks[i];
	t.updated = Date.now();
	if (s === "queue") {
		queue(t);
		t.attempt++;
	} else {
		t.s = s;
		t.note = {
			done: "Report approved",
			review: "Sample report ready",
			stop: "Stopped on request",
			fail: "Worker disconnected",
		}[s];
	}
	const text = t.name + " · " + t.note;
	record(text);
	say(text, [i]);
}
function detail(i) {
	const t = data.tasks[i],
		s = t.s;
	const action = (state, label, c = "outline") =>
		btn("act(" + i + ",'" + state + "')", label, c);
	let buttons = "",
		extra = "";
	if (s === "ask") {
		extra = "<p>Should I keep the existing groups or split them into tabs?</p>";
		buttons =
			btn("answer(0)", "Keep groups", "primary") +
			btn("answer(1)", "Use tabs", "outline");
	}
	if (s === "run")
		buttons =
			action("review", "Simulate completion", "primary") +
			action("fail", "Simulate failure") +
			action("stop", "Stop");
	if (s === "queue") buttons = action("stop", "Cancel");
	if (["stop", "fail"].includes(s))
		buttons = action("queue", "Retry", "primary");
	if (["review", "done"].includes(s)) {
		extra =
			'<div class="box"><b>Sample report</b>\n' +
			(i === 1 && t.attempt === 1
				? "Updated labels and borders in 4 files (+128, −42).\nChecked 21 dark palettes. Small screens still need manual review."
				: i === 4
					? "21 palettes, each with light and dark variants."
					: "The worker submitted results for “" +
						esc(t.goal) +
						"”.\nNo actual tests were run.") +
			"</div>";
		if (s === "review")
			buttons =
				action("done", "Approve", "primary") +
				btn("revise(" + i + ")", "Request changes", "outline");
	}
	if (s === "done") buttons = action("queue", "Reopen", "primary");
	threadPane(
		t.name,
		badge(s) +
			'<p class="sub">#' +
			(i + 1) +
			" · Attempt " +
			t.attempt +
			" · " +
			(t.mode === "write" ? "Read and write" : "Read only") +
			"</p><p>" +
			esc(t.goal) +
			'</p><p class="sub">' +
			esc(t.note) +
			"</p>" +
			t.messages
				.map((m) => '<div class="box">You · ' + esc(m) + "</div>")
				.join("") +
			extra +
			'<div class="actions">' +
			buttons +
			"</div>" +
			(["run", "done"].includes(s)
				? messageForm(
						i,
						"Reply in thread",
						s === "done" ? "Reopen and send" : "Send to worker",
					)
				: ""),
	);
}
function messageForm(i, label, submit) {
	return `<form onsubmit="message(event,${i})"><label for="msg">${label}</label><input id="msg" placeholder="Reply in thread" required pattern=".*\\S.*" maxlength="500"><div class="actions"><button class="primary">${submit}</button></div></form>`;
}
function revise(i) {
	$("msg")?.remove();
	popup(
		"Request changes",
		messageForm(i, "What should change?", "Send request"),
	);
}
function message(e, i) {
	e.preventDefault();
	const t = data.tasks[i],
		m = $("msg").value.trim();
	if (!m) return;
	t.messages.push(m);
	t.updated = Date.now();
	if (t.s === "review" || t.s === "done") {
		queue(t);
		t.attempt++;
	}
	record("Instructions sent · " + t.name);
	save();
	detail(i);
}
function settings() {
	popup(
		"Project settings",
		`<form id="prefs"><h3>General</h3>${modelChoice("coordinatorModel", "Coordinator profile")}${modelChoice("threadModel", "New thread profile")}<small>Sample profiles only. No model will run.</small><h3>Preview appearance</h3>${paletteSelect("dark", "Inkwell · Dark palette")}${paletteSelect("light", "Inkwell · Light palette")}<label for="limit">Concurrent threads</label><input id="limit" type="number" min="1" max="6" required value="${data.limit}"><small>Lowering the limit lets active threads finish.</small><label for="guide">Shared instructions</label><textarea id="guide" rows="4" maxlength="2000">${esc(data.guide)}</textarea><div class="actions"><button class="primary">Save settings</button></div></form>`,
	);
	$("prefs").onsubmit = (e) => {
		e.preventDefault();
		data.coordinatorModel = $("coordinatorModel").value;
		data.threadModel = $("threadModel").value;
		data.dark = $("dark").value;
		data.light = $("light").value;
		data.limit = +$("limit").value;
		data.guide = $("guide").value.trim();
		record("Project settings saved.");
		save();
		openTab(1);
	};
}
function createTask(input = "") {
	const parts = input
		.split(/[;\n]+/)
		.map((t) => t.trim())
		.filter(Boolean);
	popup(
		input ? "Suggested threads" : "New thread",
		`<p class="sub">Separate threads with new lines or semicolons. Edit the list before assigning work.</p><form id="draft"><label for="goals">Tasks</label><textarea id="goals" required rows="5" maxlength="2000">${esc(parts.join("\n"))}</textarea><label for="mode">Worker permissions</label><select id="mode"><option value="read">Read only</option><option value="write">Read and write</option></select><div class="actions"><button class="primary">Assign tasks</button></div></form>`,
	);
	$("draft").onsubmit = (e) => {
		e.preventDefault();
		const goals = $("goals")
			.value.split(/[;\n]+/)
			.map((t) => t.trim())
			.filter(Boolean);
		if (!goals.length) {
			$("goals").focus();
			return;
		}
		const ids = goals.map((goal) => {
			const t = {
				name: goal.length > 48 ? goal.slice(0, 47) + "…" : goal,
				goal,
				mode: $("mode").value,
				attempt: 1,
				messages: [],
				updated: Date.now(),
			};
			queue(t);
			record("Created · " + t.name);
			return data.tasks.push(t) - 1;
		});
		if (input) $("promptText").value = "";
		panels("");
		tab = 0;
		say(
			"Threads received: " + ids.length + ". I’ll follow the project limits.",
			ids,
			goals.join("\n"),
		);
	};
}
function resetDemo() {
	popup(
		"Reset demo?",
		'<p>This will clear all changes in the demo.</p><div class="actions">' +
			btn(
				"data={...seed(),scheme:data.scheme,dark:data.dark,light:data.light};searchTerm=filterState='';tab=0;panels('');$('promptText').value='';save();$('feed').scrollTop=0",
				"Reset",
				"primary",
			) +
			"</div>",
	);
}
$("composer").onsubmit = (e) => {
	e.preventDefault();
	const m = $("promptText").value.trim();
	if (!m) return;
	if (/^(progress|report|status)/i.test(m)) {
		$("promptText").value = "";
		say(
			Object.entries(states)
				.map(([s, [l]]) => [l, data.tasks.filter((t) => t.s === s).length])
				.filter(([, n]) => n)
				.map(([l, n]) => l + " · " + n)
				.join("\n"),
			[],
			m,
		);
	} else createTask(m);
};
$("promptText").onkeydown = (e) => {
	if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
		e.preventDefault();
		$("composer").requestSubmit();
	}
};
document.addEventListener("keydown", (e) => {
	if (e.key === "Escape" && !$("modal").open) panels("");
});
render();
