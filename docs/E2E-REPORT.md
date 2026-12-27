# Pi Roam Project · Native test reports

## 0.15.1 and 0.16.0 release verification

**Default Pi and live provider.** After the interrupted run both Pi servers were found stopped. The default installation still contained 0.15.0 and matched its backup. The complete 0.16.0 package was copied while offline. All 28 files matched the extracted distribution, including package.json. Pi started on port 8799. The plugin list showed quangthai.project on at 0.16.0 and Inkwell on at 0.1.0 with no pending install. The lab theme was restored and the lab stopped.

GPT-6.3 Astra at Medium answered the greeting in Cedar Lab 0.16.0. The test approved a single named task in chat. The worker returned Cedar green and the coordinator synthesized that result. A direct worker follow-up returned Cedar blue, absent from the coordinator and still present after reload. No browser page errors. This sample used no linked repository. The other browser workflows below used the deterministic provider.

**Measured layout.** Both new releases passed 28 configurations each across stock and Inkwell at widths 320, 390, 768, 1100, 1280, 1440 and 1920 with Chrome zoom 100% and 125%. At each selected worker there was one visible native textbox, visible keyboard focus on Context after ArrowRight, and no measured document or worker header horizontal overflow. Search height went from 41 to 36 px. The two proposal buttons measured 32 px at 1280 with an 8 px gap. The local gallery has 88 matching screen configurations across the three versions plus paired pending approvals at 390 and 1280. Atlas content is fixed but other sidebar projects can change. The interrupted Inkwell run retained completed PNGs. Missing zoom metrics were measured in a fresh Chrome profile, saving only the six missing images.

Both packages were installed on the disposable secondary Windows Pi on port 8917. Logs, measurements and the comparison gallery are under .review/v16. Historical results below belong to previous versions.

|Build|Evidence|Result|
|---|---|---|
|0.15.1|TypeScript, Pi plugin check, lint, 29 Node tests and one SDK page test|Passed.|
|0.15.1|Installed Inkwell and stock, session drafts and approval baseline|One visible native input on the selected worker across seven widths and two zoom levels per theme. Three independent drafts survived switching conversations.|
|0.16.0|TypeScript, Pi plugin check, lint, 32 Node tests and one SDK page test|Passed. Includes natural list validation, ambiguous titles and multiline report quoting.|
|0.16.0|Deterministic provider and real Pi sessions|An explicit delegation request with a numbered reply waited for approval. Two workers started, both returned results. A partial reference showed the full destination, waited for a separate confirmation and reused the correct session. No third thread after reload.|
|0.16.0|Coordinator and project lifecycle|Verified default approval, automatic work after opt-in, dependency evidence, stop confirmation, queue, retry, review, reopen, pinned content, keyboard filtering, settings, file inspection, two-way grants and revocation.|
|0.16.0|Continuity|Verified closed-tab read and follow-up, pause, resume, memory, uploads, a scheduled run, and restart with a pending cross-project workflow. One worker per destination, result delivered, further dispatch blocked after revocation.|
|0.16.0|Git and GitHub|Disposable worktrees preserved dirty source changes. Verified overlap and branch checks. Read public cli/cli PR 15384, checked its patch and CI, sent evidence to the simulated coordinator and unlinked locally.|
|0.16.0|Forms|Repository forms in Context and Messages measured 36 px fields, 32 px actions, 12 px between fields, 8 px between buttons and 16 px above actions at 1280, 390 and 320.|

The full deterministic regression suite ran during 0.16.0 development. The final archive was used for the approval comparison, natural list and follow-up, dependency run, workflow restart, session drafts and layout checks. The first mobile baseline attempt required a visible button while Overview was closed. Reopening the same fixture and checking attachment separately captured that state. No physical device or screen reader testing was performed.

 
## 0.15.0 · Active conversation and simplified review · 2026-12-27

**Release.** Node 26.15.1, Pi Roam 1.11.0, Windows, Chrome. The archive in dist has SHA-256 D08F61B40F925B360AF5DF6FBD14183A1B2133BAE6E1F52930282E676768C95D. TypeScript, Pi plugin check and lint passed. 29 Node tests and one SDK page test passed. The page test used a bounded 512 MiB heap. The browser suites were run during development. Final archive checks included a secondary server restart, cross-project execution, session drafts, the two-theme layout matrix and live use.

**Live model, default Pi.** GPT-6.3 Astra, Medium. Cedar Lab 0.15.0 was created with private scratch sessions. The coordinator answered a greeting and proposed one task. Reviewed and edited the assignment to constrain the response, then started one worker. Its first reply contained Cedar green. A direct follow-up returned Cedar blue, absent from the coordinator. Reloading and reopening the worker retained that reply. No page errors. The sample remains available. No real-provider claim for multi-project execution, unattended scheduling or repository writes.

**Deterministic provider, installed secondary Pi.** Port 8917, SDK faux provider. Real Pi sessions, permissions, linked local fixture, upload storage and queues. Evidence is in .review/v15. The following suites passed after updating their paths to the simplified UI.

|Suite|Observed result|
|---|---|
|e2e, chat-e2e|Created empty projects, linked and reloaded a working folder, pinned a document, reviewed task suggestions and switched original text on and off. Saved drafts, queued workers, routed a follow-up, saved and returned evidence, resolved, reopened, cancelled and retried. Tested denied access, explicit permission, replies, revocation, file search, unsafe path rejection and remote thread changes.|
|background-e2e, v9-e2e|Read and follow-up with a closed source tab, pause and resume, no unconfirmed mutation, memory, upload, pin, preview and a scheduled run delivered between closing and reopening.|
|v10-e2e, v13-e2e|Default review gate, three unique workers, two upstream reports, existing-thread routing, memory and schedule review, scoped stop. Restarted the secondary server with a reviewed workflow pending. Exactly one worker per destination, result returned while the test browser was closed, revocation prevented a subsequent dispatch.|
|v11-e2e, v12-e2e|Isolated writes in disposable Git worktrees, dirty source preservation, conflict warnings, archive and restore. Live read-only GitHub metadata and diff for cli/cli #15384 with a simulated coordinator. An earlier run lost the selected page around a theme reload. The separate retry completed through unlink.|
|preferences, draft, buttons, forms, header, v14, v15-drafts|Model and notification persistence, memory changes, schedule drafts, attachment retention, keyboard menus and tabs, title and navigation, thread rename, repository forms. Distinct unsent drafts survived switching between the coordinator and two workers without sending.|
|v15-e2e|88 before/after pairs verified for matching pixel dimensions. 14 configurations per theme per release. Threads, Context and the same selected Atlas worker at seven viewport sizes and two zoom settings, plus two manual form states per theme at 1280. See .review/v15/gallery.html.|

**Measurements.** At window widths 320, 390, 768, 1100, 1280, 1440 and 1920 the two themes each passed at 100% and browser zoom 125%. The CSS viewport at 125% was approximately 80% of the nominal width. At the narrowest width it measured 256 CSS px. No document, worker or header horizontal overflow was measured on the selected thread. All 28 final states exposed one visible native textbox. Fourteen of the corresponding original states exposed two. ArrowRight moved visible focus to Context. Filter add target 32 px, glyph 17 px and gap 8 px. Native thread search measured 41 px. Manual proposal buttons were 32 px in Inkwell and 36 px in stock at 1280 with an 8 px gap. Manual repository forms at 320, 390 and 1280 in Inkwell measured 36 px inputs, 32 px buttons, 12 px field gap, 8 px action gap and 16 px before actions. The historical assignment is intentionally unchanged. Background sidebar rows, clock and the old lab's plugin-change badge can vary. No physical screen reader or mobile hardware testing.

**Default installation.** Backed up the plugin files in .review/v15/default-backup and applied the archive runtime on port 8799. All listed runtime files matched by hash. The Pi plugin list reported quangthai.project on at 0.15.0 and quangthai.theme on at 0.1.0 with no pending install. PID 15172 remained the same. To avoid a restart, the local npm package.json remained at 0.14.0 with unchanged peer requirements. The Pi manifest and distribution both use 0.15.0. No core or sibling theme files changed. The secondary theme was restored and the lab stopped.


## 0.14.1 · Coordinator, project library and form spacing · 2026-12-27

**Default Pi, port 8799.** Installed the release runtime with Inkwell enabled. The live model in Cedar Lab 0.14.1 answered a greeting, proposed two tasks through the only composer and opened the approval editor. Confirmed a single review button after reloading the plan on the final build. No worker was dispatched from this live sample. Keyboard activation worked on Add and Close. Both glyphs were 18 by 18 at full opacity without hover. Verified source row padding and radius. Linked the local .review/cedar-demo sample, searched for fixtureCode, opened example.ts and verified the sample value. No page errors. The sample workspace and folder remain for inspection.

**Installation detail.** The Pi plugin manifest and all runtime files match the archive. The active Pi retains its previous npm package.json because replacing it triggers Needs install during a hot reload. Only the package version and test script differ. Dependencies are identical. Pi lists quangthai.project on at 0.14.1 and quangthai.theme on at 0.1.0 with no pending install. No default restart or worker termination.

**Secondary Pi, port 8917.** The extracted package ran in Chrome with a deterministic model provider and real Pi workspaces, permissions, files, sessions and background processing. Verified planning, approval, follow-up routing, queue, cancellation, retry, persistence, messaging, permission revocation, repository search, safe path enforcement and thread management. Two linked projects ran sequential steps with the browser closed. Each received one worker. Revoking delegation before approval blocked later delivery. Tested keyboard menus, draft and attachment retention and cancellation, project navigation, pinned actions and collapsed/expanded title bar.

**Measured in the browser.** Inkwell and stock Pi, 1280, 390 and 320 px. Both Context and Project messages rendered path/search at 36 px, actions at 32 px, field gap 12 px, action gap 8 px, group gap 16 px and zero horizontal form overflow. Opened a path and found text in both places. Source rows had 12 px insets on both edges and an 8 px radius. The controls suite also covered 1100, 1101 and 1536 px with CSS zoom at 125% on the last size. The wider visual audit sampled 31 states at four viewport/theme combinations during iteration. The release was checked again with focused suites. The real public cli/cli PR #15384 layout was inspected read-only during iteration.

**Limits.** Phone sizes use Chrome viewport emulation. Physical touch, OS window dragging and screen-reader output were not tested. The title and inline proposal integrations depend on Pi 1.11's title slot and transcript attributes. Recheck these when changing host versions. Only the lab exercised cross-project execution and background worker dispatch in this run. Runtime screenshots and diagnostics are local under .review.

**Build.** Lint, TypeScript, 29 Node tests, one native page test and plugin check passed. See INSTALLATION.md for the archive digest.

## 0.14.0 · Native controls · 2026-12-27

**Default Pi.** The upgrade preserved the Cedar Release conversation and the previously delivered two-step workflow. A new live GPT-6.3 Astra request asked for the release label from the existing reports without restating it. The answer was ORBIT/CEDAR-583. ArrowRight switched the overview to Context, ArrowDown focused Upload files in the Add menu, and the workflow history remained Delivered. This check read prior results. It did not launch new workers or change a user repository.

**Secondary lab.** Chrome drove the Pi Roam application with a deterministic provider. The project folder test used a temporary local folder and exercised linking, reload, document pinning, planning, queue order, report handoff, reopening, cancellation, retry, keyboard focus, cross-project permission revocation, repository search, blocked paths, and remote rename, archive and restore. The workflow regression covered a server restart while the browser was closed, one worker per assignment, dependency results, explicit memory save and revocation before approval.

The library regression exercised icon selection, source picker cancellation with a preserved draft, selecting a local folder, reload, folder creation and removal, batch upload, a failed-file retry and filtering. Settings checks covered model and reasoning level selection, picker cancellation, saved notification preferences, memory editing, and draft survival while changing tabs. Dropdown tests covered keyboard selection, Escape inside Settings, and long lists at 1280 and 390 pixels.

**Visual verification.** Checked Inkwell enabled and disabled, each with light and dark browser preferences at 1280 × 800 and 390 × 844. Compared the same project and viewport for project actions, view options and notification settings. In the initial migration the overview obscured Settings on narrow screens. The modal now uses the host portal. The final matrix checks that the Save and Close controls accept pointer events and that settings forms fit. The local gallery is under .review/components.html.

**Release checks.** TypeScript, Biome lint, 29 Node tests, one page integration test and the Pi Roam package check passed. The live smoke test and longer lab scenarios ran during the migration. The final visual checks also cover subsequent toolbar spacing and sidebar alignment changes. Mobile checks used browser viewports. Physical touch devices and screen readers were not tested.


## 0.13.0 · 2026-12-27

**Live default Pi, Inkwell, GPT-6.3 Astra.** Cedar Release requested a release label without providing the code or prefix. The coordinator proposed two assignments with a dependency. After review and approval, Cedar API read CEDAR-583 from its own memory. Cedar Docs used that report and its local ORBIT prefix to produce ORBIT/CEDAR-583. The test tab closed at 12:55:25.575 ICT. Delivery was recorded at 12:55:37.486, before reopening at 12:56:08.198. The source summarized the correct label. Each destination had one worker. Both test opt-ins were switched off afterward. The prompt prohibited tools and file changes, so worker checks show “Not run”. This run tested data transfer and coordination only.

**Secondary Pi on port 8917, deterministic provider.** The packaged plugin passed opted-out rejection, proposal and approval, restart during closed-tab execution, dependency transfer, coordinator delivery, explicit memory save, one worker per destination, and revocation between review and approval. No browser page errors. Lab stopped. The restart test used the lab exclusively.

**Release checks.** TypeScript, 28 Node tests, packaged source lint and Pi plugin validation passed. Local screenshots under .review/live/v13-* include matched desktop and mobile views, approval, reports and the receiving thread. The matched mobile pair shows the Threads overlay. The separate mobile report capture shows workflow content at 390 × 844.


## 0.12.0 · 27 December 2026 · Asia/Saigon

The Windows default Pi used Inkwell, GitHub CLI 2.83.2 and GPT-6.3 Astra. All GitHub reads used public cli/cli PRs. These observations are point-in-time evidence.

- [15453](https://github.com/cli/cli/pull/15453) at cb0b970c had no reported CI. Two patches (+35, −1) were previewed and explicitly sent to the coordinator. The answer was a local review with scope, risk and suggested tests. No upstream comment or mutation occurred.
- [15293](https://github.com/cli/cli/pull/15293) at b0c7667e had 23 checks with a failing Windows job, changes requested and one unresolved conversation. Threads grouped it under Waiting on you. Monitoring began at 12:35:52.330. The browser tab closed at 12:35:58.387, the server refreshed at 12:37:23.582, and the next browser opened after 12:37:40.263. Polling was paused after verification.
- [15384](https://github.com/cli/cli/pull/15384) at 832a17ee showed 18 checks and overall success, two files (+26, −5) and review required. The secondary lab verified URL linking and discovery from the actual head branch, rejection of another repository, file and combined preview, local review handoff, manual refresh, watch and pause, reload, unlink and no page errors. GitHub data was live and the lab model was scripted.
- Landing was tested with synthetic queue and approval states, without changing a live PR. The worktree and coordinator regression suites passed, including restart and closed-browser recovery. The final archive passed native checks, TypeScript and branch discovery. Before and after captures use the same thread, Inkwell theme and 1280 × 800 and 390 × 844 CSS viewports.

## 0.11.0 · 27 December 2026 · Asia/Saigon

Default Pi Roam 1.11.0 on Windows, Git 2.52.0.windows.1, Inkwell, GPT-6.3 Astra. A new independent local clone of pi-roam-theme at 2e9d957 was linked. The UI showed Working · 2. Both workers used read and edit on README.md. Independent Git checks found main clean with heading Inkwell. Branch pi-roam/01a9a2fa-48eb-4f54-b200-51e448da9e34 held Inkwell Alpha and pi-roam/12c708fd-555f-483b-ae96-8cbeea979c62 held Inkwell Beta. Each status showed only README.md modified. Both retained the original commit. After server restart, the owner reopened both reviews and confirmed the expected tracked diffs and same-line warnings. Automatic starts were turned back off. Both sample worktrees remain available. The original sibling checkout was unchanged.

The packaged secondary lab used real native sessions, real Git, Chrome and the SDK scripted model. An existing unstaged edit and untracked file stayed untouched in the source. Separate writes, identical base, hook suppression, branch rename refusal, archive and restore, reload and zero browser page errors passed. An earlier concurrent dispatch race blocked one finished worker. A per-request guard fixed it. The coordinator suite also passed closed-tab restart, dependent work, routing, memory and schedule approval, and confirmed stop. TypeScript, lint, 21 Node tests and plugin validation passed. No merge or remote write was tested. The private gallery includes native Environment comparisons at 1280 × 800 and 390 × 844. This release did not rerun the complete historical theme and viewport matrix.

## 0.10.0 · 27 December 2026 · Asia/Saigon

- Default Pi Roam on port 8799, Inkwell and GPT-6.3 Astra. A dedicated read-only clone of pi-roam-theme at 2e9d957 was linked to a new project. The coordinator emitted two assignments from one prompt. One worker ran and one queued. After closing the tab and reopening, two reports and a coordinator summary identified pi-roam-theme and quangthai.theme, both 0.1.0. Independent manifest reads matched. Git status remained clean. The repository overview listed the expected root directories.
- A live request for Monday at 09:00 produced a Weekly draft for 28 December at 09:00. Dismissed without activation. A negative instruction to avoid starting immediately initially suppressed the suggestion. The draft parser was corrected and retested.
- Secondary Pi Roam, Chrome and SDK test provider. The approval gate, restart with a closed browser, three distinct threads, two prerequisite reports, one aggregate response, existing-thread routing, memory review, schedule approval and confirmed stop were exercised. The 0.9.0 timed regression also completed 4.082 seconds after its 12:01 deadline while no tab was open.
- Before and after Advanced settings at 1280 × 800 and 390 × 844 CSS pixels use the same Harbor project and theme. Evidence stays under .review/live/v10-* outside the package. No broad regression claim for every workflow in earlier reports.

## 0.9.0 · 27 December 2026 · Asia/Saigon

- Packaged Pi Roam 1.11.0, Node 26.15.1 and Chrome with SDK test provider. The browser saved manual and explicit chat memory, uploaded Design/example.ts, searched, pinned, asked about it and verified persistence. It created a daily task, paused, resumed and edited it to Once. No tab remained open from 11:14:25.474 until 11:15:15.005. Due at 11:15:00, completed at 11:15:04.060. One thread and one report were visible after reopening. No page errors.
- Default Pi with the configured live provider. The Harbor test project stored a code only in memory. Run now started one text-only task. The tab closed at 11:12:05.432, the server recorded completion at 11:12:06.758 and the next browser opened after 11:12:17.126. The reply BLUE-427 READY was present in Context and the thread was ready for review. No recurring live test was left enabled.
- Background regression passed for reading the current linked folder, cross-project reads with no open tab, pause and resume, and withholding changes until explicit confirmation.
- Same Atlas Web fixture and Inkwell theme at 1280 × 800 and 390 × 844 CSS pixels. Private comparison files are in .review/live/v9-before and v9-after with .png and -mobile.png suffixes. Additional screenshots cover the completed schedule, memory and artifact. Timed live recurrence across multiple days was not exercised.

## 0.8.0 · Closed-page delivery

Live Pi Roam 1.11.0, Inkwell and GPT-6.3 Astra. Times use Asia/Saigon on 27 December 2026. Each action started with a signed-in source. The close bound was recorded after closing the tab, and the reopen bound before creating a fresh browser tab. Delivery came from the runner's stored time after successful native submission.

| Scenario | Closed | Server delivery | Reopened |
| --- | --- | --- | --- |
| Atlas Web searches the linked Inkwell checkout | 10:17:13.492 | 10:17:15.677 | 10:17:36.267 |
| Harbor API reply to Atlas Web | 10:19:54.073 | 10:19:56.947 | 10:20:16.106 |

An initial request was rejected because the submitted text lacked the exact project name. The verified retry searched for new CardRooms and reported three files, 313 text files examined and 13 skipped. First matches were lines 60, 12 and 6, checked against Git and the untracked test file. The temporary repository grant was switched off again. The separate one-time project message returned OFFLINE 7 attempts. Neither timestamp represents model completion.

The deterministic secondary lab used real Pi Roam storage, native sessions and Chrome. With zero pages open the delayed lookup was delivered once. Pause survived reload. An unconfirmed rename left the original thread intact, and an explicitly confirmed rename completed after closing the source. Eleven automated tests, TypeScript, Biome and the package checker passed. No OS sleep, power outage or crash recovery test was performed.

## 0.7.0 · Chat-driven actions

Default Pi Roam 1.11.0 with Inkwell and GPT-6.3 Astra. Upgraded the existing Atlas Web coordinator using Enable chat actions. The destination was Inkwell · Repository E2E with an isolated checkout of pi-roam-theme. A read failed while access was off. A Vietnamese request then found card-room.ts, read it and identified the storage key and 200-card limit. A separate repository-wide content query matched git grep at conversation/card-room.ts line 7 and test/card-room.test.mjs line 6.

A test worker was renamed, archived and restored by chat. Termination was checked in the worker transcript after starting a text-only task. A declined rename left the title intact. A Vietnamese confirmation restored the original title. Initial lifecycle checks used an action plus a generated confirmation code. The final UI accepts the exact action-specific phrase in either language. The final package regression covered cancellation and confirmed rename. Both destination permissions were turned off after the run and the thread list request was denied. No repository edits were made.

The release tarball matched the installed plugin. Eleven tests passed, as did TypeScript, Biome, package checking and the secondary browser lab with deterministic model replies. Live and lab evidence have different scopes. Private screenshots remain under .review/live.

## 0.6.0 · Live repository and remote thread lifecycle

Windows, Pi Roam 1.11.0, Inkwell, GPT-6.3 Astra. Atlas Web accessed the isolated Inkwell checkout at f7e3e24. Both grants were initially blocked. Repository access alone enabled native directory browsing and source search. Parent traversal was rejected. Searching CardRooms inspected 313 text files and reported 13 unsupported files. Four matches agreed with three tracked files and one untracked test. After previewing the test and sending the excerpt, the coordinator identified the updated, evicted and new card IDs as 0, 1 and 200.

Thread control alone allowed stopping a streaming test worker. Its transcript showed Stopped. Renaming and archiving removed it from the destination list. Restore initially failed when addressing the archived child directly. The corrected parent move operation restored its title, conversation and stopped status. Existing settings and threads survived the schema migration. Both grants were disabled and rechecked after testing. The original Git working tree stayed clean.

Eight automated tests passed. The secondary browser suite used a deterministic provider with real Pi Roam workspaces, file operations and session controls. It passed the shared-folder workflow, project messaging, file search and remote lifecycle assertions. Screenshots are stored privately under .review/live.

## 0.5.0 live coordinator exchange

Default Pi Roam 1.11.0, Inkwell, GPT-6.3 Astra. Atlas Web asked Harbor API for a retry limit known only to the latter. Denying the first draft left the receiver unchanged. A subsequent one-time send returned 7 attempts to Atlas Web. A handoff with persistent approval returned a documentation proposal. The reverse direction offered Send without another permission prompt. No task executed. Disabling messaging blocked delivery, and re-enabling required approval again.

Access was blocked initially. With messaging disabled and context access enabled, a separate request returned ORBIT-568 from destination notes. Revoking context access blocked subsequent reads. Reloading during a final one-time request recovered the reply and preserved the history. The live run exercised synthetic notes and a recent answer. Import of populated documents and reviewed reports was not tested live.

Local checks passed seven tests, TypeScript, Biome and package validation. The secondary browser run used a deterministic provider for cross-project regression and the existing worker workflows.

## 0.4.0 live repository run

Windows, Pi Roam 1.11.0, Inkwell, GPT-6.3 Astra. Linked an isolated clone of pi-roam-theme at f7e3e24 using the native folder picker. Verified unlink, relink through Context and reload. The coordinator showed the selected location. Both workers reported the same Git root and HEAD without cd or a path in the assignments. Worker A wrote test/card-update.test.mjs. B waited until A was reviewed, then inspected that file and ran both test files. All four tests passed independently and Biome found no issues. Unlink was blocked during active work. Both reports reached the coordinator. Only the test file was untracked in the clone. The original repo stayed clean. No full theme suite or remote Git operations. The first attempt exposed a native 200-character name limit. Retrying after shortening only the session name preserved the full assignment.

## Earlier runs

Windows · Chrome · Node 26.15.1 · Pi Roam 1.11.0. Isolated local directories across the preview releases, ports 8916–8919. Only the model boundary used an SDK-based scripted provider. The host, signed-in UI, local storage, sessions, messages, worker tools and Git fixtures were real. No paid model was contacted. Evidence is private in .review/index.html. The two prototype images are excluded from verification.

**35 scoped scenarios passed.** This is a mix of automated tests and individual lab checks. Each pass is limited to the behavior in the row. Tests include manual browser automation during development. The npm scripts reproduce the main journeys, not every operational step.

| ID | Outcome | Evidence or limitation |
| --- | --- | --- |
| 01 | Pass | Started 8916 without external plugins and captured seven empty Coding baselines. |
| 02 | Pass | Project loaded alone on 8916 and on fresh 8918 from the archive. |
| 03 | Pass | One .qt-rail in E2E. Header contribution below New and Search. |
| 04 | Pass | Created Release review and additional named projects from the sidebar. |
| 05 | Pass | Selected faux-thinking for future workers while leaving faux-1 as coordinator. Reload confirmed both. See model-picker and model-saved. |
| 06 | Pass | Planning request appeared in the actual coordinator transcript. |
| 07 | Pass | Two TASK lines became editable assignments. Start batch launched two workers in the clean package lab. |
| 08 | Pass | Different private sessions and scratch folders, distinct histories. |
| 09 | Pass | At limit one the second reservation was queued and became eligible after report review. Busy and stopped came from host summaries. |
| 10 | Pass | Native SessionFrame for each side, confirmed on desktop. |
| 11 | Pass | Worker-only viewport reply absent from the coordinator transcript before reporting. |
| 12 | Pass | Scripted worker asked which viewport. User replied in that thread. |
| 13 | Pass | An SDK fixture requested Admin for the worker in the clean disposable lab. The worker showed Decline and Review. The coordinator had zero Decline controls. Declining produced a native denial record. No grant was made. |
| 14 | Pass | Sent a delayed request, observed busy, clicked Stop worker and reopened to verify stopped and no late answer. |
| 15 | Pass | Observed stopped, cancelled the previous reservation, created attempt 2, submitted it and received the worker question. See stop-confirmed and retry. A provider exception is a separate unverified case. |
| 16 | Pass | Loaded the latest assistant answer, edited report UI and saved. Native read and write tool results were inspected separately. |
| 17 | Pass | Sent approved report to coordinator, set Resolved, returned to Open. |
| 18 | Pass | Search, no-match filter, collapse and expand verified. |
| 19 | Pass | Created a Markdown document, linked and pinned it. Instructions and notes were saved. |
| 20 | Pass | Reload retained instructions and pinned reference. Limit one affected reservations. |
| 21 | Pass | Reload retained board, thread and session data. |
| 22 | Pass | Stopped and started 8917. Both sessions and submitted attempts were present. In-flight crash recovery is not implied. |
| 23 | Pass | Duplicate titles in one confirmed batch yielded one row. Server deduplicated an ID, and queue tests rejected duplicate attempts. |
| 24 | Pass | In two disposable Git repositories inside separate scratch folders, two tabs sent tool requests concurrently. Git diff showed baseline changed to alpha and beta respectively in project-proof.txt. Read-back matched both. No shared-checkout guarantee. |
| 25 | Pass | Board B stayed empty when asked to enqueue Board A’s thread. In the clean lab a worker attempted to read the other project’s private coordinator through the native agent-to-agent tool. The host refused because the session takes only replies. This is a host inbox policy, not a separate project sandbox. |
| 26 | Pass | Installed Inkwell into the original Project lab. |
| 27 | Pass | 8916 and 8918 used Project first. 8917 used Inkwell first. Both loaded and displayed Project. |
| 28 | Pass | With Inkwell off, seven stock layouts and two existing workers passed. |
| 29 | Pass | Re-enabled Inkwell. Verified host palette tokens, Ink dark and Light Owl (nightowl light). |
| 30 | Pass | Project off removed its header entry. Coding and Inkwell remained usable. |
| 31 | Pass | Project on restored Mobile release, its workers and submitted status. |
| 32 | Pass | Seven viewport sizes from 360×800 through 1920×1080, native overview, phone composer and worker. Browser viewport emulation only. |
| 33 | Pass | Keyboard Tab from search reached the status filter. Controls have accessible names. This is a smoke test, not an accessibility audit. |
| 34 | Pass | Restarted the isolated Pi while a scripted worker was busy. Observed Working on reconnect, then idle with exactly one Late answer. Browser offline and reload also preserved a single reply. Abrupt power loss was not tested. |
| 35 | Pass | Extracted the 12-file archive into the fresh lab plugin root. No adjacent theme required. Verified native project creation, then added Inkwell and the scripted provider. |

## Findings

Fixed navigation using the real root workspace ID, competing React keys on adjacent worker components, and reversed answer selection. A provider fixture originally inspected a trailing system message. The corrected fixture reads the latest user or tool result. The release E2E rerun passed all six checkpoints. Four automated queue, parsing, routing and server tests passed. TypeScript, scoped Biome checks and Pi Roam plugin checks passed.

Earlier SDK page tests caused Windows memory pressure and were not counted. The browser suite exercised a real host instead. An intermediate hot reload logged three jsonCost delivery errors. Subsequent cold-start checks succeeded. The host logs also report unsupported SSH on Windows. No browser page exceptions were recorded by the final workflow and Ink viewport assertions. Console warnings were not comprehensively audited. Tool success is based on observed outputs and Git diffs, never on scripted assistant prose.

## 0.3.0 regression scope

The table combines repeated release checks, manual exercises and automated browser journeys. The latest extracted package passed the native journey, clean installation, two-worker batch, proposal review, follow-up routing, context pinning, worker reports, settings revision conflict and both viewport suites. The recovery test sets capacity one, approves two assignments, edits the instructions, closes the browser and restarts Pi. After review of the first task, the second worker receives exactly one assignment with the original revision. A second restart during a running worker produced one delayed reply.

The clean package lab was also used to test physical removal and reinstallation, mobile drawer selection, sidebar collapse, Back, last selection, independent composer drafts, alternate model persistence, a native Admin request and refusal, and concurrent tool writes. The earlier private-inbox check showed refusal at the receiver. In 0.3.0 the native per-session network override makes the cross-session read tool unavailable altogether. The tool surfaced this failure in Steps. Both disposable Git repositories changed project-proof.txt independently and native reads returned alpha and beta. Stop and retry produced a second request and answer. The SDK-based provider is installed only as a separate lab fixture.

The runner caught a test-fixture mismatch when the clean board contained two rather than three tasks. The batch runner now waits for two and explicitly answers the worker's viewport question before saving a report. Earlier UI screenshots remain marked as development evidence. The final SDK validation checks package metadata and code availability. Live-provider quality, billing, OS-level sandboxing, shared working folders and uncontrolled process failure are outside this evidence.

## Final 0.3.1 archive

A new directory on 8919 loaded the extracted archive with Project on and no external theme. Both existing labs on 8917 and 8918 loaded the package through upgrade. The scripted E2E suite reran with the structured report fields. It verified receipt of the reviewer's risks by the coordinator. The reservation and restart suite reran with a frozen input snapshot. In Context a private Coding project owned by the lab was linked, retained after reload and opened at its original folder. The link survived package upgrade. The report view disabled saving after another worker reply had arrived. See linked-folder, proof-form and stale-report in the gallery.

The two previous lines of validation remain versioned evidence. The final archive did not rerun every manual check. Windows host logs reported the documented SSH limitation. The repository and archive checks were clean and the source package files matched the archive.

### Final reading-position correction

The first navigation check restored drafts but jumped from 200 px to the end of the worker transcript. The corrected package restores the in-view position, using the host transcript's data attribute and cancelling restoration on user input. scripts/reading.mjs verified both independent drafts and a return to 200 px after Back. Repeated on the extracted archive after restart. The main E2E and seven-size Ink checks also passed on this final build. The screenshot gallery includes the reading pair under Native workflow.
