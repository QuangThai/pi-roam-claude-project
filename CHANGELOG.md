# Changelog

## [0.17.9]

- Send file names without contents and load a file when it is opened. Large projects no longer disconnect Pi Roam. Long project lists finish loading sooner, and a slow list offers Reload page.
- Keep unsaved documents, worker reports, project messages and workflows after switching views or reloading the tab. A workflow suggested by the coordinator opens first and Continue draft returns to your own.
- Confirm before removing a file, so a double click cannot delete it.
- Release an assignment whose worker session was archived or removed. Stop all waits for a worker that is starting.
- Keep one failed dispatch from marking another finished worker as failed. Continue combining reports after many batches.
- Retry Start threads without skipping an assignment.
- Treat "Blocked: none" as no question, accept a plan that ends with a memory line and keep the future date of a schedule after Run now.
- Align worker headers, tabs, action rows, settings, workflow forms and Projects controls in both themes. Show one focus ring on every text field.
- Remove the unlabeled session tools button and the second session heading it opened. Open full session in the Coordinator and thread menus leads to Pi's own page.
- Keep the project path visible while a worker is open. Show rename errors inside the dialog.
- Keep an edited memory note visible during a search and return focus after editing. Escape closes only the task editor.

## [0.17.8]

- Reveal invalid settings across sections and keep focused editors visible on resize.
- Fit search actions and overview tabs to their available width. Collapse worker details on short screens and reserve space for the conversation.

## [0.17.7]

- Keep note actions stable while typing and group the close control with the active project tab.
- Align project fields, icons and toolbar actions. Improve settings spacing, validation feedback and long project names.

## [0.17.6]

- Recover text drafts within the same browser tab and guard schedule edits.
- Align schedule fields, flag immediate runs and improve validation, compact dialogs and project loading feedback.

## [0.17.5]

- Keep unsaved Memory notes while switching project tabs. Confirm before discarding project setup and settings changes.
- Reveal focused settings sections on small screens and return focus to a visible trigger after resizing.
- Distinguish saving drafts from starting threads, restore form spacing and improve compact memory and usage layouts.
- Enlarge project color targets and the reset action.

## [0.17.4]

- Keep project controls visible while scrolling the library and picker. Add a compact list and recently opened sorting.
- Press / to find projects, Down to focus a result or Enter to open the first match. Keep Pi's command menu shortcut.
- Follow a project when pinning it, reveal the destination group and return focus after closing search.
- Show recent activity times and working or waiting states where visible to the reader.
- Reuse project preferences during filtering and render long groups in batches of 48 cards.

## [0.17.3]

- Center project menus and highlight the entire card on hover in both project views.
- Separate the project toolbar from the list, including narrow screens and search results.
- Collapse project groups and sidebar project rows independently. Searching reveals folded matches without changing saved preferences.
- Clear the search query before closing search or dismissing the project picker with Escape.

## [0.17.2]

- Include saved project instructions when creating a coordinator and sync subsequent edits and removal to its private session.
- Align Context actions with the heading, wrap instruction previews on narrow screens and tighten spacing between artifacts.
- Return keyboard focus to the mobile Context button when closing the overview it opened.
- Keep workers waiting for input when a WAITING or BLOCKED line appears beyond the report excerpt.
- Skip report lookups when unrelated transcript rows mount or unmount.

## [0.17.1]

- Keep verified reports linked after long conversations and thread renames.
- Keep the worker session mounted when opening Context beside it.
- Handle explicit requests for input consistently in scheduled and delegated work.
- Share transcript observation across reports and avoid rescanning for streamed text.

## [0.17.0]

- Open a thread directly from a verified coordinator report. Show the original message on demand and leave unmatched history untouched.
- Separate automatic reports from explicit review requests. Keep independent native drafts when switching conversations.
- Bring files, repositories and artifacts forward in Context. Open Threads and Context directly on narrow screens.

## [0.16.1]

- Keep threads from different years in separate date groups.
- Defer file previews and artifact downloads until expanded. Send large batches in separate uploads during project creation.
- Reduce project library updates and background checks for idle projects. Keep active schedules, watched pull requests and pending work on their normal cadence.
- Skip missed calendar periods without walking every day.

## [0.16.0]

- Review coordinator tasks in conversation, including plain lists explicitly requested for delegation. Keep inferred requests under confirmation. Show the selected destination for follow-ups, reuse owned threads and return reports through the existing runner.

## [0.15.1]

- Extract native conversation handling and simplify thread search styling. Keep long worker titles accessible and distinguish draft and start actions.

## [0.15.0]

- Show a single active session and keep the thread list available on desktop. Return to the coordinator without mixing drafts.
- Review suggested tasks as a list. Save drafts separately from starting work. Show the original response on demand for exact task and routing suggestions.
- Put saved outputs in Context and keep the thread artifact shortcut. Open repository browsing on demand. Move workflow setup inside Project messages.
- Use a single memory editor and a single working-folder picker after setup. Keep permissions independent. Collapse automation tuning under Advanced.
- Preserve existing data and historical transcripts. Remove revision labels from new assignments and put checklist guidance in new worker instructions.

## [0.14.1]

- Plan in the main conversation. Review a proposal directly under its answer. Open messages and workflows from Project actions.
- Preserve project drafts and attachments across sidebar and viewport changes. Improve desktop navigation, project cards, tab overflow, keyboard menus, artifact names and icon sizing.
- Align source suggestions and repository controls in Context and Project messages.

## [0.14.0]

- Adopt Pi Roam menus for project actions, library sorting and item actions, new tabs, thread view options, and context commands. Use popovers for thread controls, reports and folder actions.
- Move Projects and Settings to Elanor Modal. Remove the folder picker's document-wide observer and timeout. Preserve drafts when a nested picker closes.
- Use Elanor tabs, switches, checkboxes, search, text fields, action buttons, tooltips and a storage meter. Keep the thread list and repository results as composite rows.
- No changes to the storage format, permissions or background runner.


## [0.13.0]

- Draft, review and approve workflows across projects. Each destination must opt in separately.
- Run independent tasks or pass a bounded report to a dependent task. Track worker provenance and deliver reports to the source coordinator in the background.
- Recheck access before dispatch and report collection. Save selected reports to memory explicitly.


## [0.12.0]

- Keep native model and reasoning menus accessible in project settings. Edit and export project memory, retain schedule drafts across tabs, and show the last scheduled thread.

## [0.12.0]

- Link a GitHub pull request to a thread by URL, number or branch.
- Review per-file or combined patches in the coordinator with revision checks before dispatch.
- Monitor CI in the background, show review and merge-queue state, and distinguish stale data from successful checks.

## [0.11.0]

- Add a searchable icon and color picker, optional working folder at creation, pinned project ordering, file counts, file information and upload retries.

## [0.11.0]

- Add opt-in Git worktrees and parallel worker sessions with stable per-thread branches, owner, base commit and folder checks.
- Review tracked changes and see overlap, conflict and incomplete-comparison warnings. Retain all local changes through archive and restore.
- Prevent duplicate delivery attempts while Git verifies a reserved assignment.

## [0.10.0]

- Add a project actions menu, icon and color picker, creation attachments, file filters, folders, thread links and individual overview preferences.
- Preserve existing icons, project settings, library entries and run history while extending instruction capacity.
- Add per-editor coordination preferences, dependency-aware batches, named follow-ups, scoped stop confirmation and one optional retry.
- Collect worker evidence and return a consolidated report through the native coordinator, including after a local server restart.
- Review memory and schedule suggestions, inspect related notes and optionally attach a bounded working-folder overview.

## [0.9.0]

- Open Projects as a full page and review usage by conversation.
- Manage project memory, schedules, files, report exports and HTTPS links from the project panel.

## [0.8.0]

- Continue coordinator reads and collect project replies in the Pi Roam server while the page is closed.

## [0.7.0]

- Ask a coordinator to inspect another project or propose a thread action in chat. Confirm thread changes with a second message.

## [0.6.0]

- Browse linked repositories and ask about file excerpts. Manage remote workers with separate opt-in controls for rename, stop, archive and restore.

## [0.5.0]

- Review messages, exchange replies, hand off proposals and import authorized context between project coordinators.

## [0.4.0]

- Choose a working folder once for new coordinator and worker sessions. Shared assignments run one at a time. Existing sessions keep their original locations.

## [0.3.2]

- Respect the nearest Pi Roam model default for the coordinator, workers and settings unless the project specifies its own model.

## [0.3.1]

- Link authorized sibling Coding projects in Context without transferring file permissions.
- Save structured review evidence, open the source session and reject stale reports if the worker answers again.

## [0.3.0]

- Provision private sessions on the server under the authenticated editor and install per-session role instructions and an isolated messaging network.
- Save the approved inputs and context revision with each attempt. Send queued work after restart when the approving editor frees a slot.
- Verify machine, folder, parent, permissions and activity before dispatch. Older unverified worker links remain readable but cannot be used for new plugin sends.
- Added suggested follow-ups with destination review, live status groups, project activity counters, settings conflict detection and reversible board archive.

## [0.2.0]

Native coordinator preview

- Added Coding sidebar navigation, a project picker, local pins and dedicated native sessions.
- Added editable batch proposals, scratch worker dispatch, concurrent reservations, stop, retry and review.
- Added project defaults, notes, linked Markdown documents, model selection and report handoff.
- Preserved the original thread schema. Existing manual threads only execute after explicit action.
- Verified Windows Chrome journeys in three isolated Pi Roam labs.

## [0.1.0]

- Manual Project board and separate offline design prototype.
