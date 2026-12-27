# Pi Roam Project · Product requirements

## 0.13.0 · Reviewed delegation

An editor can request work from named projects and see which data will cross each boundary before execution. A draft starts no sessions. Approval must fail if any recipient has withdrawn consent. Independent tasks can run in separate queues. A dependent task waits for the selected report. Returning to the source after a restart must show the same workflow and one worker per assignment. Memory writes require a separate user action.


Version 0.3 · [Research](RESEARCH.md) · [Architecture](ARCHITECTURE.md) · [Quick start](../README.md)

## Outcome

A developer delegates several tasks in one conversation, sees what needs attention and resumes work after a restart. Every accepted result links to its request, execution attempt and evidence.

**Historical scope.** The native 0.3.1 preview supports explicit planning, reviewed batch execution, worker sessions, reviewed follow-up routing, saved reports, model defaults and Markdown references. [Feature parity](FEATURE-PARITY.md) distinguishes verified scope from the product goals below. The HTML prototype remains separate.

## Core journey

1. Enable Project in a local Coding workspace. Choose a local checkout once before starting. New coordinator and worker sessions inherit the machine and folder without prompt paths. Unlinking restores scratch defaults for future sessions. Reopening returns to the same coordinator.
2. Ask for a dark mode fix, sidebar analysis, settings cleanup and README update. Edit the proposed tasks, permissions and completion criteria before starting.
3. Run independent investigations concurrently. Explain why another writer must wait.
4. Answer a layout question in the conversation. Open the requesting thread for a tool permission. Keep the project draft when switching between them.
5. Inspect changed files, checks and risks. Accept the result or request changes. Summarize approved work and unresolved decisions.
6. Return the next day. Show saved reports and mark attempts whose execution state still needs confirmation.

## MVP acceptance criteria

| ID | Capability | Pass condition |
| --- | --- | --- |
| P01 | Activation | Repeated activation creates one coordinator per workspace. Insufficient access leaves no partial setup. |
| P02 | Manual and Suggest | Manual creates one thread. Suggest is the default and supports editing and dropping proposals. Closing a draft starts nothing. Duplicate confirmation creates no duplicate run. |
| P03 | Routing | Reuse an unambiguous thread. Ask before choosing between plausible destinations. A status question starts no work. |
| P04 | Capacity | Default to two concurrent attempts. In a shared working folder run only one assignment until native read-only enforcement is available. Lowering capacity lets active work finish. |
| P05 | Overview | Group by next action. Search names, filter by state and return from detail without losing the query. Show goal, attempt, permission, latest update and native session. |
| P06 | Decisions | Answer a question once and resume the intended worker. Show the recipient of a direct message. A coordinator reply cannot approve a native permission. |
| P07 | Stop and retry | Disable retry while stopping. Allocate a fresh attempt for retry. Late events cannot overwrite current state. |
| P08 | Review | Distinguish passed, failed and unrun checks. Preserve feedback. Approval never commits, merges or pushes code. Reopen retains prior evidence. |
| P09 | Recovery | Version instructions, recover queued work and unanswered questions, and block new writers until uncertain attempts are reconciled. |
| P10 | Activity | Record actor, time, action and thread. Deduplicate notices by event ID. Avoid per-token notifications. |
| P11 | Independence | Install Project alone or with Inkwell in either order. Disabling either leaves the other usable. Project never writes theme preferences. |

## Interaction rules

Desktop keeps navigation, conversation and overview visible together. Mobile uses separate drawers. Show text alongside status icons. Keep the coordinator and worker composers distinct. Progress counts resolved threads over assigned threads, excluding drafts. A stopped thread remains in the denominator. Show a useful first action when empty.

Context distinguishes instructions, decisions, files and pinned notes. Settings separate coordinator and worker defaults. Confirm scope before linking folders. Use English for product copy, sample content and documentation. Preserve user-authored content as entered.

## Delivery sequence

| Phase | Scope |
| --- | --- |
| 0 · Foundation | Native manual board, independent packaging, host permissions and SDK experiments |
| 1 · Orchestration | P01–P11, one local workspace, shared folder with one writer, native sessions |
| 2 · Development workflow | Isolated worktrees, native Changes, linked files and sourced decisions |
| 3 · Automation | Dependencies, cycle detection, spending limits and scoped Auto mode |
| 4 · Extensions | Remote execution, model selection by role, reusable templates and cost reporting |

Reuse Pi Roam sessions, permissions, models and review tools. If read-only enforcement is unavailable, serialize access and require authorization before running. Leave automatic merges and multi-user coordination outside the initial MVP.

## Proposed success measures

These are targets, not measured results. Four of five trial users should assign two tasks within two minutes and find a pending decision within 15 seconds. Target a two-second p95 from server event to visible status on the test machine. Across 20 restart and duplicate-delivery trials, require zero duplicate executions, overlapping writers or lost decisions. Collect only consented timings and outcomes.

Test whether users prefer batch or per-thread confirmation, when they need an inline diff and which private answers should become shared decisions.
## Project messages · 0.5.0

As a project editor I can ask another coordinator a question, review the destination and message, decline it, allow it once or trust the pair. Replies appear in the original chat. Handoffs produce reviewable proposals. Turning off messaging revokes saved grants. Importing selected context requires a separate opt-in from the destination.

## Repository and thread control · 0.6.0

Editors can opt into repository browsing or thread control independently in the destination. A source coordinator can receive an explicitly selected file excerpt. Review the target and confirm each thread operation. Disabling a grant blocks subsequent calls. Relinking a repository clears its grant.

## Chat actions · 0.7.0

Users can name a destination in the native coordinator conversation. The model selects read operations and answers with evidence. Mutations require a unique project and thread, a preview, an action-specific second message and native permission checks. A different reply cancels.

## Background activity · 0.8.0

A coordinator should finish an authorized lookup or collect a reply after its browser tab closes. Project messages shows the last server delivery and controls to pause and resume. A proposed thread change must wait for explicit confirmation. Closing all pages must neither grant permission nor duplicate the action.

## Release 0.9.0 acceptance

A project editor can open Memory or Scheduled tasks from the New tab menu beside Context. A note can be saved, disabled and forgotten. A confirmed schedule runs without an open browser and produces one thread and a reviewable report per occurrence. A changed working folder requires renewed approval. A viewer cannot create a schedule or upload a file. A user can search uploads, preview text, pin a file and explicitly send a question about the first 12,000 characters. Preserve existing project instructions, private sessions and reviewed reports on upgrade.

## Coordinator release 0.10.0

Users can request a batch, approve it or explicitly enable automatic starts, and see one thread per assignment. Dependent tasks wait for each required report. The original editor can resume after restart, route a named follow-up, review proposed memory and schedules, or request a stop with confirmation. The final synthesis must distinguish worker claims from independent evidence. Concurrent requests in a shared checkout are serialized. Follow-up routing must avoid ambiguous destinations and exclude archived and resolved threads.

## Parallel coding · 0.11.0

The default shared folder remains serialized. After an editor explicitly enables worktrees, each newly provisioned worker receives an isolated branch, linked folder and stable base commit. Multiple attempts on one thread reuse its checkout. UI must expose branch, base, folder, paths, diff and potential overlap. A worker may not silently fall back to the source on failure. Retain uncommitted edits through resolve, archive, restore and restart. No automatic merge, deletion, installation or remote Git write.

## GitHub review · 0.12.0

An editor can link one pull request per thread to the current origin, inspect its head, base, changed files, check runs and review status, and explicitly send a preview to the coordinator. Validate both revisions and patch contents before sending. Background monitoring remains optional and can be paused or unlinked. Prioritize failures, conflicts and requested changes in Overview. Keep manual thread state independent from derived PR status. Do not post to GitHub.
