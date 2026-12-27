# Pi Roam Project

An independent Pi Roam plugin for planning work in one conversation and following separate worker sessions. Package pi-roam-project · ID quangthai.project · 0.16.0.

## Installation

Use Pi Roam 1.11.0 and Node 26.15.1 or later. Extract the release archive and open its package directory. With the intended Pi running, use the Pi Roam CLI.

```sh
pi-roam plugin install .
```

On Windows, local linking may require Developer Mode. An alternative is to copy the extracted package into a dedicated folder under the target Pi's plugin root, then run pi-roam apply for that Pi. Confirm the intended instance with pi-roam paths first. The development checks use a junction helper only for validation. The plugin requires Coding, Sessions, Providers and Markdown documents. Inkwell is optional. No sibling repository is required at runtime.

## Working in 0.16.0

Ask the coordinator to split independent work. For example, “Delegate two checks in parallel. Review the labels and check the keyboard shortcuts.” Read the suggested tasks and choose **Approve and start** or **Dismiss** beneath the response. Explicit requests for delegation with a plain numbered or bulleted reply always require review. If the response cannot be associated with a pending plan, use Threads to review it. Older suggestions may offer **Review proposals** and the manual editor.

Ask for a follow-up by naming the thread. Check the destination before choosing **Send follow-up**. A partial title needs at least two matching words and one unambiguous open thread. It never triggers automatic sending. If the match is unclear, give the full name or open the target thread. Running threads accept a direct reply. For managed work the local runner returns reports to the coordinator when reporting is enabled. Native approvals still apply.

## Project navigation

Ask the coordinator a question or describe the work. Select a thread to reply directly. Use the back arrow to return to the coordinator. Desktop keeps the thread list beside the active session. Narrow screens show one surface at a time. Drafts belong to their original sessions.

Context contains project instructions, uploaded files, saved reports and the working folder. Select **Browse repository files** for manual inspection. Use the plus menu for Memory and Scheduled tasks. Use Project settings for model defaults, access and background activity. Save pending edits before following a shortcut out of Settings.

## Interface fixes in 0.14.1

Use the main composer for planning and follow-ups. Review proposals appears under a matching finished answer. Open Project messages from the project menu. Workflows is available inside it. The desktop title bar uses its empty title slot for project navigation while the sidebar is open.

The project form stays open across sidebar layout changes. Create or cancel to clear it. Drafts live in the current page and are lost on reload. The overview now keeps the active tab in view, presents thread commands in a menu and fits long report titles within the panel. Focus a report with the keyboard or hover to read its full title.

## Native interface in 0.14.0

Pi Roam supplies Elanor and the host menu, popover and tooltip integrations. Inkwell remains optional. Use arrow keys to move across the Overview tabs. Open New tab for Memory or Scheduled tasks. In View options, use Right or Enter to open a group, Left to return, and Escape to dismiss. Project settings and the project library use modal focus management. File selection and local date-time entry still use browser controls.

## Cross-project workflows in 0.13.0

Start the coordinator in each project in the same workspace. Use an account with editor access to each. Enable background processing and project messaging. In each destination, open **Project settings → Environment → Accept delegated work** and save. This switch defaults to off. A standing messaging grant alone cannot authorize a worker.

Open **Project actions → Project messages → Workflows → New workflow** in the source. Add up to six tasks. Each may use one earlier report. Alternatively, enable chat actions and ask the coordinator to delegate a sequence to named projects. For example, “Ask Cedar API for the release code, then have Cedar Docs use it to format the release label.” Inspect the generated draft. If your model does not propose a workflow, use the manual form.

Choose **Review workflow**. Check every target, task, model, folder and report transfer before choosing **Approve workflow**. Workers use their destination's permissions and may modify files. Follow reports in Workflows, open the destination to inspect the worker and use **Save report to memory** only for information you intend to retain. The source coordinator receives a summary request after all reports arrive.

Keep Pi Roam running. You can close the tab. Cancellation stops further dispatch and collection. Stop already running workers in the destination if needed.

## GitHub pull requests in 0.12.0

Use a trusted GitHub.com checkout with an origin remote. Install GitHub CLI on its machine and sign in there. The editor needs machine Use permission. The plugin calls the authenticated CLI directly, with no shell and no token field. A shared machine can have a different GitHub identity from the Pi Roam user. Check that identity and who can read the board before linking sensitive work.

1. Open a thread, expand **Link pull request** and paste a GitHub PR URL or number. **Find by branch** looks for a unique open PR from this repository’s current branch or the thread’s worktree. Use an explicit URL for forks.
2. Inspect the branch, commit, review decision, recent reviewers, unresolved conversations and check runs. Failing checks sort first. Follow GitHub links for logs or discussion. Search Threads by PR number or title. Landing requires merge-queue membership or an approved PR with auto-merge on. A green check alone does not imply Landing.
3. In **Files changed**, select a path or **Preview PR diff**. **Review with coordinator** explicitly sends the preview and CI state into the project conversation, where the provider can read them. The server rechecks the head and base revisions and patch before sending. No GitHub comment is posted. Inspect the draft and verify findings before taking action.
4. Start the coordinator, enable background actions and choose **Watch CI** for an open PR. The registered server checks about every 90 seconds while the machine and server are running. A failed refresh shows a stale snapshot and waits five minutes. Use **Pause CI** to stop polling or **Unlink PR** to remove the board association. Existing chat entries remain.

Board readers see linked metadata, filenames, reviews and check names. Only the linking editor can load patches and manage the link. The first 50 files, 50 checks, 12 recent reviews and 100 discussion threads are considered. A combined preview covers up to 12 files and 16,000 characters. GitHub can omit binary or large patches. The integration does not create PRs, post reviews, rerun checks, push, merge, or enable auto-merge.

## Parallel coding in 0.11.0

1. Link the root of a trusted Git checkout with at least one commit in Context. Use a machine with Git on PATH and Pi Roam Use access. The repository's parent folder must allow new sibling directories.
2. Turn on **Project settings → Environment → Git worktrees → Isolate new worker threads**. Choose **General → Concurrent assignments** (1–6, default 2). Save before starting a new batch. Shared mode stays sequential by default.
3. Ask for independent assignments or start a batch in Threads. New workers get separate pi-roam/ branches from committed HEAD. The coordinator stays in the source folder. Existing sessions are never relocated. Start new threads when switching from shared to isolated dispatch. Review existing schedules after changing isolation.
4. Open a worker, expand **Git worktree**, then choose **Review changes**. Inspect the base commit, branch, folder, changed paths and tracked diff. Refresh after edits. Overlap warnings compare the source and your recent project worktrees. A shared path or changed line is a review signal. Git's unresolved index entries are shown separately.
5. Resolve or archive when ready. All worktrees and branches stay on disk, including dirty work. Review and integrate changes separately. No automatic commit, merge, push, deletion, ignored-file copy or dependency installation occurs.

Worktrees isolate working directories. They share Git objects and refs. They do not sandbox tools. Review host permission prompts and use trusted repositories. The optional comparison is bounded to twelve recent sibling worktrees and sixteen common-file comparisons. Untracked paths appear by name. Large or binary changes may require native review.

## Autonomous coordinator in 0.10.0

Open a project, start its coordinator and open Project settings → Advanced. Save once to enable the current coordination instructions on an existing project. Settings apply to your account in this project. Automatic starts, retries and repository overviews are off by default. Choose a model in General. The existing concurrency setting applies to scratch sessions. A shared checkout admits one plugin assignment at a time unless separate worktrees are enabled.

1. Ask for separate tasks, for example “Review package.json and plugin.json separately, then compare their versions.” Check Threads for the proposed or running batch. An explicit request and the automatic start switch are both required for unattended new work. A batch can contain up to eight steps. Workers receive bounded excerpts from prior reports. Reports are unverified until you inspect the source sessions.
2. Mention one exact thread name to route a follow-up. Ambiguous requests need clarification. Ask “Stop all workers” and confirm the current selection in Threads within three minutes to stop your pending assignments. This leaves future schedules enabled.
3. Ask “Schedule a read-only release review every Monday at 09:00.” Open Review schedule, verify the worker model, date, prompt and folder, then approve. A model suggestion alone never creates a timer.
4. Review suggested decisions in Memory. Related notes are flagged by word overlap. Each suggestion names its source. Use the explicit Remember command for a direct save.
5. The optional repository overview includes root entries, package scripts and dependencies plus short excerpts of AGENTS.md and README.md. It is refreshed every five minutes when the runner can read the folder. For branch history or changed paths ask for a read-only worker review. Inspect tool permissions in the native session.

The project stores its plans, settings, reports and repository overview on the board. All board readers can see those values. No setup grants access to another person's private session. Disabling new automatic starts does not cancel approved work. A retry can repeat partial side effects. Keep it off for non-idempotent operations.

## Project tools in 0.9.0

- Open Memory to save and forget notes. With automatic capture enabled, send a single line beginning with “Remember that” or “Decision:” in the main conversation. The signed-in background runner processes the latest answered turn. Review saved notes before relying on them. Turning memory off excludes notes from future prompts, while chat history and previously queued work retain their original context.
- In Context, upload files into relative folder paths, search, pin, preview and download them. Ask coordinator sends the first 12,000 characters of a selected text file with your question. All readers of the project can see uploads, notes, schedules and reports. Keep sensitive files out. The board accepts 100 files, up to 1 MiB each and six million encoded characters total. Linked repositories stay on disk.
- Start the coordinator and enable background actions. Open Scheduled tasks and approve a prompt, date and cadence. Each occurrence creates a private worker thread with the selected worker model. Shared project folders use the existing single-worker queue. Run now starts an occurrence immediately. Pause and delete affect future work. Use the native thread to respond to permission prompts or stop a running worker.
- The local server must be awake, signed in and able to reach the model. Dates are entered in browser local time. Repeats follow the server time zone. One overdue run is admitted on recovery. Review changes to the working folder before resuming. Artifacts lists saved reports. Automatic reports are unreviewed and checks default to Not run.

## Project settings

General sets the default models for new coordinator and worker sessions. Choose a thinking level when the model supports one. Archive project is in General. Change or unlink the working folder in Context. Environment controls isolation and access. Overview notification badges are personal to this browser.

Memory notes and switches save immediately. Expand MEMORY.md to preview or download a Markdown snapshot of the notes. Editing a note checks its last update time before replacing it. If another editor has changed it, cancel the edit and review the new text first.

The Scheduled tab keeps its draft while you visit Threads and Context. Closing the tab discards the draft and leaves approved schedules intact. Times are displayed in the browser's timezone. Repeating schedules follow the server clock. Open last thread is available after a run that created a thread, unless that thread was archived.

## First project

1. Open Coding and select **Projects** below New. Choose **New project** to set a name, icon, an optional goal and context. Use **+** to attach files, folders or workspace documents. **Add repository** links an existing Coding project. Linked chats and projects retain their original access permissions. **Link local folder** sets the working folder. Drive folders are links only. **Add artifact** copies a saved report into the new project as Markdown, visible to all project readers. Use the library to search, pin or switch projects. Pins, recent visits and project card dates are local to this device and user. Project names and sharing permissions are managed by Pi Roam.
2. Select **Project settings** to choose available models for new sessions, the assignment limit, instructions and decisions. Select **Link repository or folder** before starting to use a checkout for all new sessions. Without a link each session gets a private scratch folder. Select **Start coordinator**. A configured model provider is required.
3. Ask for a plan in the main conversation. Select **Review proposals** below the relevant answer. For a follow-up, ask the coordinator to route the request to an existing active thread. Review the suggested destination and message before sending.
4. Edit the proposed assignments. **Save draft** records the list without running it. **Start thread** or **Start N threads** starts private sessions and dispatches admitted work. Wait until the batch is created. Approved assignments persist on the server. Model calls and tools can incur costs or change files under the user's host permissions.
5. Open a thread to switch the active conversation. You can also create a worker individually, queue an attempt and send it explicitly. The status selector tracks human review separately from actual session activity. Worker replies go to that worker. Stop an active run before cancelling its reservation.
6. When an answer arrives, load the latest answer, record checks, files and risks, and save a report to release the slot. Inspect the saved report before choosing **Send to coordinator**. Resolve or reopen using the review status selector. New attempts reuse the worker conversation.
7. In **Context**, link an accessible Coding project to open its folder in the native view. This reference alone does not select a working folder. Choose **Use as working folder** or pick a local checkout under **Working folder**. New sessions use that location until unlinked. Review or cancel outstanding work before switching. Existing sessions stay put. Create, link, pin or unlink workspace Markdown documents. Their contents are not automatically transmitted to workers. Planning requests and assignments include the saved instructions and notes.

## Tasks and thread review

In Threads, open **View options** next to search, enable **Project tasks**, then use the plus to add a shared checklist item. For a worker's own list, open the thread and select **•••**. Hover or focus a task to edit it, mark it in progress, or pause it. Check the circle to finish it. Editors can update these lists and viewers can read them. Lists are stored with the board.

Multi-step assignments ask workers to include Markdown checklists in their replies. These describe progress at the time of the reply. They do not change the shared checklist or the worker's review status. **Reopen** restores the composer without sending anything. Sending a reply in the resolved banner submits it to the original worker before reopening. Thread pins, grouping and sorting are device-local. Artifacts lists saved worker reports. Use **•••** to reach assignment and session controls.

For a suggested plan, choose **Review proposals**. Review the tasks, use **Edit tasks** if needed, then save a draft or start work.

## Limits

Project tracks reservations for plugin assignments. It cannot police commands sent directly to the host, external processes, or subsequent manual changes to a session's location. Shared-folder assignments run one at a time per board. Avoid simultaneous writes through another board or direct chat. Use Git worktrees for isolated parallel assignments. The plugin does not clone remote repositories or merge branches. Scratch folders are not a security sandbox. Review the target Pi's permissions and model configuration before use.

When a reservation is released, the server can deliver a previously approved queued assignment under the original editor's authority. Local session activity continues after the browser closes. Only sessions created with a verified working folder can receive new Project dispatches. Start a new thread for a legacy session. Settings also supports archiving and restoring the board after pending reservations are closed. Model suggestions, user review statuses, actual execution, and user-approved reports are distinct. The test provider is excluded from the package.

## Source checkout

See [installation](docs/INSTALLATION.md), [testing](docs/TESTING.md), [test report](docs/E2E-REPORT.md), [feature parity](docs/FEATURE-PARITY.md), [limitations](docs/KNOWN-LIMITATIONS.md), [research](docs/RESEARCH.md), [requirements](docs/PRD.md) and [architecture](docs/ARCHITECTURE.md). These resources live in the source checkout. The [offline prototype](prototype/index.html) is a separate design experiment with simulated activity. Its licensed fonts, icons and Inkwell snapshot are excluded from the native release.
## Project messages

Start both coordinators in the same workspace. Ask a new coordinator to message a named project, or open Project actions → Project messages and select a destination manually. Review the text. Allow once covers one exchange. Always allow remembers this pair for the editor in both directions. Turning off messaging and saving clears its approvals. Deny keeps the draft in your outgoing history without sending it. Hand off requests a plan for local review. The Pi server collects replies after the originating page closes. Stop waiting cancels collection only.

Read context is independent. Enable it in the destination settings before importing a bounded snapshot of instructions, notes, thread titles, up to four reviewed reports, the last coordinator answer and up to four readable linked Markdown documents. Both boards require editor access and native session permissions. Imported data goes to the source model and stays in chat after revocation. No repository file access or control of other projects is granted.

## Repository and thread controls

In the destination, link a working folder and save the two independent project permissions you need. In the source, open Project messages and choose the destination. Repository lists directories, searches paths and previews text in 12,000-character excerpts. Only Send excerpt to coordinator passes the current excerpt to the source model. File previews use native Files permissions. UTF-8 files up to 1 MiB are supported. Common credential names, Git internals and links are excluded. Review the folder before enabling access. Name filters cannot detect every secret. Changing folders clears repository sharing.

Manage threads offers explicit confirmation before each operation. Stop requests cancellation from Pi Roam. Review or cancel pending assignments in the destination before archive or rename. Restore brings the original thread back.

## Chat actions

New coordinators understand project actions. For an existing coordinator open Project messages and choose Enable chat actions once. Open the project once on this Pi to register background activity. Name the destination explicitly, for example “Find the card-room source in project Inkwell, read it and explain eviction.” The model can browse directories, search names or text, read a file excerpt and list threads. It receives up to four observations, scoped to one project. Each file read returns the first 12,000 characters. Text search sends up to 30 matches. Read grants allow matching snippets to reach the source model automatically.

To change a worker, specify the exact project and thread title, for example “Rename thread Release review in project Inkwell to Final review.” Review the proposed change. Reply Confirm rename or Xác nhận đổi tên within three minutes. Other actions accept Confirm stop, Confirm archive and Confirm restore or the equivalent Vietnamese phrases. A different reply cancels. Destination permissions and native checks still apply.

## Background activity

Open the coordinator once to register it on this Pi. In Project messages, use Pause background actions or Resume background actions. Last delivery shows when the server submitted a result, not when a model finished. Keep Pi Roam running and the machine awake. The controller acts under the registered sign-in and rechecks permissions. Pausing stops new coordination steps and reply collection. It does not stop model turns or worker processes already running. Use native Stop for those. Unconfirmed thread changes still require an explicit second message.
