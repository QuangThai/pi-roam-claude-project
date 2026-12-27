# Pi Roam Project · Technical architecture

## Repository layout

The root contains Pi's plugin, contract, server and web entry points. The public contract stays available at `pi-roam-project/contract`.

| Directory | Responsibility |
| --- | --- |
| `src/core/` | Scheduling, routing, validation, project data and pull request state |
| `src/server/` | Background execution, GitHub access and Git worktrees |
| `src/ui/` | Conversation, navigation, forms, panels and shared styles |
| `test/` | Unit, integration and SDK page tests |
| `scripts/` | Development tools, isolated labs and browser tests |
| `prototype/` | Standalone design study with its own asset licenses |

From the repository root, run `npm ci`, `npm run check`, `npm run lint` and `npm test`. See [Testing](TESTING.md) for the browser fixtures.


## 0.16.0 · Conversation review

The native SessionFrame and per-session scroll restoration live in conversation.tsx. The visible proposal is selected by signed-in owner and the same answer timestamp used for server job IDs. The host continues to own the transcript and answer footer. Matching the final answer and every proposed step is required before hiding the corresponding proposed row in Threads. Leaving the answer without a mounted control restores the Threads fallback. Other jobs are unaffected.

The background runner converts an eligible numbered or bulleted list into review-only steps with the existing eight-step, length, uniqueness and dependency checks. Strict task syntax retains its previous start policy. A short thread reference requires a unique match across open threads. Only the exact named route can use the previous automatic path. The runner checks the most recent owner. For busy threads the existing direct reply mechanism remains available. No storage schema change or new service is required.

Returned worker text is quoted per line and includes task names, checks and a bounded report. The original receipt prefix and evidence-only instructions prevent the normal request parser from treating reports as new tasks. The usual consent, server-side revision checks, background pause and permission checks remain in force.


## 0.15.0 · Active conversation

ProjectBoard keeps the native coordinator frame mounted and inert during direct follow-up. A separate worker pane owns the selected session and review controls. The thread list remains available above 900 CSS px. On smaller screens the worker replaces the list. A direct worker switch uses the session ID as a React key. Selecting another Overview tab returns to the coordinator. History, queue, grants and task IDs keep their original formats.

PlanReview displays suggested lines before editing. The parent handles submission using the submitter value. Only the explicit start action provisions and enqueues work. Original assignment length, count and idempotency checks remain. The coordinator portal formats recognized final suggestions only when the rendered Markdown matches the parsed model text. The original stays accessible. Unknown output is preserved. The plugin does not register a competing AnswerFoot.

Memory owns note editing. Context owns repository inspection. Environment and Memory settings link to these views when no unsaved preference changes would be lost. Changing the folder clears repository sharing. Unlinking also resets isolation. No data migration is required.


## 0.14.0 · Host UI contract

The project plugin imports Elanor directly from the host web module registry. Pi Menu and Popover coordinate overlays. Modal owns the focus boundary, including the library's native location picker handoff. The sidebar and overview remain project-specific compositions. Tabs expose a named tab list with the current overview panel. Schedule draft state stays mounted while another tab is active. The rail theme is optional. Retain semantic CSS variables and test the stock shell whenever a selector crosses the plugin boundary.


## 0.13.0 · Workflow lifecycle

workflow.ts accepts a bounded list of DELEGATE lines. A dependency must reference an earlier line, so no cycle is possible. workflow-panel.tsx provides the equivalent manual editor and review state. The server owns editor-scoped records and resolves project identities. It validates the entire reviewed plan before approval, checks recipient settings and permissions again at execution, and rejects conflicting non-isolated repository use between recipients.

The background runner dispatches through each project's existing queue with a stable per-step key. Reconciliation reuses a matching worker after restart. A completed report is stored on the source (up to 4,000 characters). One downstream task can receive up to 1,800 characters of a selected report. The source gets up to 2,000 characters per report in a marked summary request. Reports are labeled as untrusted input. Automatic proposal parsing excludes this summary exchange. An explicit memory save retains up to 3,000 characters with provenance.


[Requirements](PRD.md) · [Desktop research](RESEARCH.md)

## Current implementation

The standalone quangthai.project web facet contributes a CodingRailSections header action. The rail holds PI_WORKSPACE for lookup and navigates with its resolved info.workspace. A root-level board is a host Thing. Its view uses separate native SessionFrame instances, ModelPicker, AgentConversation and the host's session activity summary. Board pins and last selection are stored per browser, person and root. Normal Coding projects remain available.

Server-side thingValue stores hold the original manual rows, preferences, session references, Markdown references and reservation history. The board's write tick requires Editor. The host separately checks each session operation. No privileged server sends occur. An attached session is a reference and grants no extra permissions.

## Creation and dispatch in 0.3.0

Only the signed-in editor may provision a session. The server looks up the board through Gives at depth zero and calls makeWorkspace under the caller's Make permission. It never accepts a session ID as a new attachment. The plugin creates a private session with the board's optional native machine and folder or a new scratch location, saves the location, sets instructions for its role, disables the per-session Agent-to-agent network tools and stores the resulting reference. Session creation is serialized per board and thread inside the serving process.

An explicit proposal review parses TASK lines or a single ROUTE suggestion from the latest native assistant message. Multiple targets and mixed plans require clarification. The user sees and can edit the proposed worker message before sending. The server checks that a submitted attempt belongs to this editor and that the worker remains private, in the expected parent and at the original location. It uses AgentConversation with the caller's Send permission. No background impersonation is needed.

The queue stores approval, editor, request ID, input snapshot including the configuration revision, baseline and report. Admission counts reservations. The server dispatches eligible approved work during enqueue, release and configuration changes by the approving person. Review after a restart can therefore advance an existing queue. Closing the page halfway through batch creation can leave only the already-created subset. No daemon acts for someone who is not present. Direct native messages use Pi Roam's own controls.

The worker's native summary supplies busy, stopped, failed and idle. The workspace child row supplies attention and timestamps. Review and resolution remain separate from execution. A slot is held until reviewed or cancelled. The server requires a newer answer before accepting a report. Runs version 5 preserves older history and never silently approves a migrated row. Old sessions with no trusted origin cannot accept new plugin assignments.

Project uses only scoped CSS and host tokens. The Inkwell snapshot in the offline demo is excluded from the package.

## Proposed orchestration boundary

    Coding rail → Project view
                  ├─ SessionFrame for the coordinator
                  └─ Overview, context and selected worker
                              ↕ commands and revisioned snapshots
    ProjectController → ProjectStore, EventLog and Outbox
                  ├─ Policy checks workspace, role and folder
                  ├─ Scheduler controls capacity and write leases
                  ├─ SessionAdapter creates, observes and stops sessions
                  └─ ReportInbox processes questions and evidence

One durable controller and coordinator session belong to each workspace. The model proposes plans and destinations. The server checks authorization and owns state transitions. Workers receive compact, versioned context. Closing the view must leave server work intact.

## SDK evidence and remaining checks

Inspected @earendil-works/pi-roam 1.11.0 locally. Paths below are relative to that package. The integration points are documented candidates for the next phase.

| Question | Source | Decision or experiment |
| --- | --- | --- |
| Entry point | docs/ui-extension-points.md lists CodingRailSections and CodingRailActions | Add a uniquely named entry. Test Back, access checks and coexistence with Inkwell rail contributions. |
| Embedded conversation | docs/apps.md describes SessionFrame with its own header and layout | Place a frame next to Overview. Test focus, routing and unsent drafts. Avoid duplicate headers. |
| Side pane | PaneLayout, PaneTabBar and PaneTab customize layout | Arbitrary pane insertion in Coding remains unverified. Own the view layout or link to the native session. |
| Worker creation | docs/recipes.md uses makeWorkspace and SessionWorkspace | Create under the correct workspace, inherit location and model, test the first hold and offline machines. |
| Sending and stopping | docs/sessions.md describes SessionControl.send, answer and stop for server code and AgentConversation for people | Preserve author identity. Verify stop acknowledgement before reusing a session. |
| Completion | answer returns recent final answers and working state, with at most 100 entries | Require a structured report. Test event delivery and recovery. Never treat a recent response window as durable history. |
| Network | plugins/agent-to-agent/README.md describes place networks, inboxes and Admin exceptions | Scope worker tools to one project. Test cross-project isolation with no Admin grant. Disable automatic execution if isolation fails. |
| Review | Built-in Things, Git and VCS plugins | Verify native Changes targets the correct root. Test worktree lifecycle separately. |

## Proposed records

| Record | Invariants and fields |
| --- | --- |
| Project | Unique workspaceId, coordinatorSessionId, machineId, root, maxRunning, contextVersion, revision |
| Thread | projectId, title, goal, acceptance criteria, mode, state, currentAttemptId, queueOrder, waitReason |
| Attempt | Unique threadId and ordinal, sessionId, conversationId, contextVersion, requestId, timestamps |
| Context | Version, instructions, sourced decisions, authorized references and author |
| Question | attemptId, prompt, choices and one authenticated answer |
| Report | attemptId, summary, files, checks, risks, artifacts, next step, disposition and reviewer. Retain each revision. |
| Lease | machineId, canonicalRoot, attemptId, fencing token and heartbeat |
| Event and outbox | Project sequence, eventId, actor, action, attempt, payload reference, timestamp and unique delivery requestId |

Use host-managed plugin storage. Keep transcripts in Sessions. Reload a snapshot on a sequence gap. Migrate manual rows explicitly. Existing manual threads must never trigger automatic work during upgrade.

## Execution lifecycle

| From | Event | Result |
| --- | --- | --- |
| Proposed | Confirm | Queue the authorized work once |
| Queued | Capacity and lease available | Persist a starting attempt and outbox entry before dispatch |
| Starting | Worker acknowledges | Running |
| Running | Ordinary question and verified halt | Waiting for input. Resume with the answer once. |
| Running | Native permission request | Surface the requesting session. Only a host decision can release this gate. |
| Running | Valid report and verified inactivity | Release resources and enter review |
| Review | Accept or request changes | Resolve or queue a fresh attempt with feedback |
| Starting or running | Stop | Block new sends until the host confirms stopped |
| Queued | Cancel | Stop without calling the host |
| Failed, stopped or resolved | Retry or reopen | Queue a new attempt, retaining earlier evidence |
| Uncertain | Connection loss or missing acknowledgement | Reconcile before releasing the writer lease |

**Delivery.** Check expected revision and role, then commit the mutation, event and outbox together. Return the earlier result for a repeated request ID. Reconcile ambiguous session creation before retrying. Store stale reports as history. A late stop may affect a subsequent run on the same conversation, so prevent reuse during a pending stop.

**Scheduling.** Scan confirmed work in order and skip temporarily blocked entries. Count starting, running, stopping and uncertain attempts against capacity. Normalize roots on the target machine, accounting for junctions, aliases and overlapping directories. Plugin leases cannot constrain external processes. If the host cannot enforce read-only access, serialize execution and require explicit permissions.

**Recovery.** Restore records, check sessions and reports, reconstruct locks and then resume scheduling. Missing heartbeats cannot prove writes have stopped. An idle worker without a report requires inspection.

**Tools.** Allow the coordinator to propose, query, route and relay authorized stops. Bind worker progress, questions and reports to the calling session. Recheck artifact access at read time. Keep secrets, full transcripts and source contents out of notifications. Context includes acceptance criteria, the permitted folder, role, instruction version, relevant decisions and prior feedback.

Example report before review

```json
{
  "attemptId": "theme-02-a1",
  "summary": "Adjusted dark mode borders",
  "changedFiles": ["styles/theme.css"],
  "checks": [{"name":"contrast","status":"passed"},{"name":"mobile","status":"not_run"}],
  "risks": ["Small screens still need review"],
  "nextStep": "Inspect labels on a phone"
}
```

## Integration gates

Use disposable workspaces and test identities. Verify the native view with and without Inkwell, including large type and narrow screens. Send a task, answer a question and interrupt another run. Attempt cross-project messaging and unauthorized edits. Disconnect after session creation but before acknowledgement. Submit the same decision twice. Require one effective run and no lost lock. Verify Changes before adding isolated worktrees. Record the base commit, test before review and retain dirty or conflicted worktrees. Never clean up unpreserved changes.
## Folder references and reports in 0.3.1

Context enumerates present sibling Coding projects. The server checks kind, parent and the caller's current access before adding the ID. The UI resolves folder paths through authorized session defaults. A link neither changes the worker root nor grants access. The native project opens on demand.

A reviewed attempt contains a text summary, check outcome, evidence, risks and the answer timestamp. A changed timestamp invalidates the draft at the UI and server. The report points back to its source session and can be sent explicitly to the coordinator. Migrated history has an empty evidence record until reviewed in a new attempt. A report is a user decision, not a claim that independent checks ran.

## Working folder in 0.4.0

LocationPicker supplies a native Location. A Coding project reference can explicitly supply its current folder as a snapshot. Session creation checks the settings revision and records the actual root. Dispatch compares the current session root, recorded origin and project setting. Older boards lack a repository and retain scratch behavior. A shared folder sets the queue limit to one on enqueue, finish and rescheduling. Folder changes are rejected during queued or active work. Direct host chat and other boards remain outside this queue. No remote clone, Git write or automatic merge is performed by linking.

## Coordinator exchanges

The board resolves destination IDs from the current workspace catalog, checks direct access, both write ticks, the signed-in person and native private session permissions. It never accepts a client-supplied coordinator session. Private letters and trust values are scoped to the board and filtered by caller. Each pair approval binds the editor and both permission epochs. Disabling messaging advances the local epoch. Every send and collection checks current settings. Access to a bounded snapshot uses a separate opt-in and document read ticks.

The source assigns a request ID. Native submit deduplicates retries with the same ID. The destination receives a marked user turn. The server checks pending requests on behalf of the registered sender, matches only a completed assistant answer following that marker and posts the quoted response into the source chat. Native delivery and local record updates are separate writes. Inspect both transcripts before repeating a send interrupted by a crash.

## Remote files and threads

Destination flags repoAccess and threadControl are independent of messaging and the context snapshot. Both default to false. Settings v3 retains existing preferences. Threads and session origins v2 preserve previous rows. A folder change clears repository access. A server-side read checks the signed-in editor, both boards, native Files access, relative segments and link types. FolderListing reads up to 200 entries per page. Search all text rechecks the destination revision as it walks the tree. Excerpt submission verifies the text again before sending.

Remote controls resolve a destination thread ID and expected title under the destination's write permission. The server obtains the native session from its stored mapping. Stop uses the native stop tick. Rename requires rename permission. Archive and restore require move rights in the parent workspace. Restore uses the stored worker ID directly through the parent. Existing busy or reserved workers cannot be archived.

## Chat actions

New coordinators get a managed instruction block. Existing project coordinators can append it once with the native instruction edit permission. The server follows coordinator answers and checks the native user entry against the signed-in person. A single structured proposal is matched against accessible sibling boards. Read follow-ups must pair with the exact previous observation, destination and settings revision. A maximum of four observations bounds the loop. The destination server enforces the same flags and native permissions as manual browsing. A mutation is scoped to a thread ID, original name and operation. The server waits for a second, explicit user message, rechecks identity and state, then submits a result to the original session. Reload retains pending requests until their deadline. The model sees text and cannot grant itself permissions.

## Background processing · 0.8.0

A Chord server contribution holds the runner independently of board views. The first signed-in visit registers a board, session, person and sign-in ID with the last answer timestamp as the baseline. The persistent server document stores the cursor, optional continuation, confirmation and delivery state. No access token is stored by the plugin. Each pass resolves the registered identity from Pi sign-ins, enters a fresh host scope as that person and checks board and session access. The server skips busy sessions and handles only the original private main conversation. An in-flight guard serializes work per person and board. The existing destination permissions remain mandatory. Background scans use the same repository reader as the manual view.

The server checks registrations about every 1.8 seconds. The browser only refreshes the user's status and mailbox. Continuations require the exact observation, destination, revision and time window. Confirmed thread actions advance the cursor before mutation to prevent automatic replay. Native request IDs remain stable for duplicate submissions. Last delivery measures server submission to the coordinator, separate from completion of the model's own reply.

## Project data and timers · 0.9.0

The board adds two independent version-one values. The library holds user-visible notes, feature switches and bounded uploads. File paths are virtual names. No upload writes a checkout. A separate Project memory instructions item supplies coordinator context. Each new worker reservation snapshots enabled memory. Existing reservations remain immutable. The runs migration from version five retains prior proof fields and permits an unreviewed Reported terminal state.

A signed-in runner checks timers before processing chat. Revalidate user, project, private coordinator and original folder. Store a generated execution ID and advance the local calendar before provisioning. Reuse that ID as thread and request on recovery. The normal queue enforces concurrency. On a newer idle answer the runner saves the text with checks unset and marks the thread ready for review. Stopped and failed workers pause the schedule. Manual Run now preserves a future repeating anchor. No missed-run burst. A server interruption during native session creation may leave an unlinked session.

## Coordination · 0.10.0

Board controls v2 stores per-person preferences, batches, stable request IDs, dependency indices, memory candidates, schedule drafts and optional stop snapshots. The v1 migration keeps existing rows. Settings are scoped by editor and linked location. The signed-in runner evaluates the latest direct turn. Eight tasks maximum, unique titles, dependencies strictly backward. Synthetic batch summaries are excluded from routing. A stop confirmation binds to an ordered snapshot of active and queued request IDs for the requesting editor and expires after three minutes.

The runner derives readiness from the persisted queue and uses stable identifiers for dispatch and summary delivery. Workers must be in the original private workspace with a newer idle answer. Only bounded report excerpts go to dependents and the coordinator. A Reported state requires an active managed batch or schedule. Failed workers may retry once if enabled. Cancelled work blocks new dependents. The existing native permission and folder checks remain in effect. Inferred memory needs approval. The optional folder overview reads safe root entries, package keys and bounded documentation excerpts every five minutes. It does not execute package scripts.

## Git worktrees · 0.11.0

Preferences v6 add optional isolate, absent for existing boards. A version-one worktrees value records the owner, thread ID, source location, sibling path, generated branch, commit and time before Git runs. A recognized branch and registered path can be reused. The coordinator retains the source checkout. Tasks from the same managed batch use the first reserved base. Each new branch starts from a committed snapshot. Dependency reports do not transfer patches between trees.

The server resolves machine Use permission and the machine host under the current person. It uses argument arrays and bounded output, suppresses prompts, hooks, filters and lazy fetch, and verifies the actual folder, branch, common Git directory, base ancestry and unresolved index before dispatch. A per-request guard prevents the runner and queue pump from sending twice during Git checks. Switching modes invalidates location-bound approvals. Existing shared workers cannot be repurposed as isolated workers.

On request the owner receives a tracked diff and changed paths, including untracked filenames. Comparisons consider the source and up to twelve recent same-owner worktrees on this board. Zero-context diff hunks use original line coordinates, with insertions represented by boundaries. Same-base overlap checks cover up to sixteen shared paths. Incomplete comparisons are flagged. Git index conflicts are independent of predicted overlaps. Diff text is returned to the caller, not stored as board data.

## PR snapshots · 0.12.0

A version-one pulls value holds thread ID, owner, source binding, GitHub coordinates, revision IDs, bounded metadata, check and review summaries and the polling cursor. A control call verifies the editor, original folder, machine reach, placed repository and GitHub origin. A per-thread lock serializes link, refresh, pause and unlink. GitHub CLI runs on the linked machine with fixed API arguments. Reads use a GraphQL query and GET requests only. No arbitrary endpoint, executable or mutation is accepted from the browser.

An explicit patch action reads the selected file or a combined sample, then rechecks the base and head. Sending requires a second fetch and matching preview. File contents are not part of the snapshot. A sent patch remains in the coordinator transcript. The action parser ignores the review envelope. The authenticated runner processes a due watch about every 90 seconds, delays failed calls for five minutes, and stops watching closed or merged PRs. Manual refresh updates the same snapshot.
