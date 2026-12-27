# Pi Roam Project · Technical architecture

## Repository layout

The root contains Pi's plugin, contract, server and web entry points. The public contract stays available at `pi-roam-project/contract`.

| Directory | Responsibility |
| --- | --- |
| `src/core/` | Scheduling, routing, validation, project data and pull request state |
| `src/server/` | Project storage, permissions, request handlers and background execution |
| `src/ui/` | Conversation, navigation, forms, panels and shared styles |
| `test/` | Unit, integration and SDK page tests |
| `scripts/` | Development tools, isolated labs and browser tests |

From the repository root, run `npm ci`, `npm run check`, `npm run lint` and `npm test`. See [Testing](TESTING.md) for the browser fixtures.

## Entry points

- `plugin.ts` declares the plugin identity and translations. `contract.ts` defines the board, its data and its requests.
- `web.tsx` registers the project library, sidebar and board view. It imports the styles in cascade order. The plugin uses Pi Roam components, Elanor and semantic tokens. Inkwell is optional.
- `server.ts` registers the board, initializes its values and creates one set of locks per server facet. `src/server/storage.ts` owns value names, versions and migrations. Keep these stable across releases.

## Conversations and navigation

`src/ui/project-board.tsx` coordinates the selected thread, tabs and settings. Its native coordinator frame stays mounted and inert while a worker is selected. The worker pane uses the session ID as its React key. Above 900 CSS pixels the thread list remains visible. On narrower screens the worker replaces it. Switching to Context restores the coordinator.

`src/ui/conversation.tsx` handles session frames and scroll restoration. Inline approvals require the current owner, answer timestamp and rendered steps to match. Threads provides a fallback when the inline control is unavailable. The native transcript retains the original response. Saving a draft does not start work.

`src/ui/threads/overview.ts` derives thread activity and counts from the current board and workspace snapshots. `src/ui/threads/list.ts` provides a shared display and keyboard order. The library reads each project's timestamps before sorting.

The sidebar uses `src/ui/rail.tsx`. The library and navigation events live in `src/ui/library/`. The library modal stays mounted at page level because responsive layouts can unmount the sidebar. Keep the icon registry append-only because stored selections use numeric indices.

## Request handling

`src/server/context.ts` creates handles for each caller. Its permission checks, session lookups and dispatch helpers are shared by the following modules.

| Module in `src/server/` | Responsibility |
| --- | --- |
| `project.ts` | Preferences, archiving, linked resources, usage and checklists |
| `threads.ts` | Session creation, assignments, follow-ups and completion |
| `coordinator.ts` | Coordination settings, batches and background controls |
| `delegation.ts` | Cross-project permissions, messages, workflows and collection |
| `repositories.ts` | File browsing, remote threads, pull requests and worktree review |
| `library.ts` | Project files, memory and scheduled tasks |

The server checks editor access to the board and separately verifies access to each session. A stored reference grants no additional permissions. New sessions are private. Dispatch checks the original folder, caller and project before sending. Per-facet locks serialize creation and protect against duplicate dispatch while Git verification is pending.

## Background work

`src/server/background.ts` runs independently of open views. It processes registered projects under the user's authenticated identity. The queue records ownership, approval, input, revision and request IDs. Reconciliation uses these identifiers to resume work after restart. Review and resolution are independent of native session activity.

The browser checks status, inbox and workflow progress with `src/ui/poll.ts`. A read must settle before the next check. Hidden tabs skip periodic reads and refresh when visible again. Failed reads and initial background registration use bounded retries. User commands are never replayed by this helper. The server continues independently, checks the original sign-in on each pass and backs off for up to 15 seconds after a failed pass.

Eligible numbered lists become proposals for review. Only an unambiguous destination can receive a follow-up. Cross-project workflows may depend on earlier steps. The server rechecks permissions before execution. Summaries quote worker reports as untrusted data and cannot trigger a fresh proposal through the normal parser.

A quiet registration can skip background passes for 5.4 seconds. Opening the project or checking its status clears that delay. Running workflows, active schedules, watched pull requests, pending approvals and waiting messages keep their normal cadence.

## Files and artifacts

The browser builds previews and download links only while the corresponding disclosure is open. Large creation batches are validated before project creation and uploaded one file at a time with the editor's own permissions. If a transfer fails, the project and confirmed files remain available. Check Context before adding missing files.

## Repository access

A linked folder is a location snapshot. Existing sessions keep their original location. Optional Git worktrees start at the committed revision. `worktrees.ts` prepares and compares checkouts. `github.ts` reads pull request metadata and patches. The server rechecks base and head before sending patch content.

See [Known limitations](KNOWN-LIMITATIONS.md) for permission boundaries, review limits and recovery behavior. See the [changelog](../CHANGELOG.md) for release history.
