# Release boundaries · 0.9.0

## 0.16.0

Natural-language coverage depends on the model and request. Review-only list handling recognizes explicit delegation cues in English or Vietnamese and simple one-line items. Ambiguous matches do not dispatch automatically. Structured directives remain in raw history, older messages and some unsupported formats. Review controls depend on the native transcript exposing its final answer and footer. Use Threads if the control is unavailable. With the runner paused, queued work waits for resumption. This is local orchestration, not cloud execution.


## 0.15.0

The current exact plan or route can be summarized. Other protocol-bearing output and older transcripts may still show original text. The plugin does not rewrite history. Some conversation paths still require explicit approval or an exact target. Workflow review, remote controls and manual inspection remain available. A scheduled task still depends on a running authenticated server.

Switching to Context from a worker restores the coordinator. Unsaved settings must be saved or closed before using a shortcut to a separate editor. Native search uses its own field height. Tests use desktop Chrome viewport emulation. Physical touch devices, mobile keyboards and screen readers require separate checks.


## 0.14.0 · UI coverage

The real-provider smoke test verifies existing conversation and workflow continuity. The isolated lab uses a deterministic provider for worker scenarios. Mobile verification uses Chrome viewports. Native file, date-time and number controls continue to follow the browser and OS. Icon selection, source selection and composite results retain custom layouts.


## 0.13.0 · Delegation

Requires a running local Pi, active background processing, and editor access to participating projects in one workspace. Each of up to six tasks has a 240-character brief and at most one earlier dependency. Report excerpts may be incomplete or incorrect. Review original worker output before relying on it. Revocation cannot recall data already sent or undo edits. Existing workers can finish after cancellation. No cloud scheduler or automatic merge is provided.


- The lab uses an SDK-based deterministic provider. Native sessions, tools, permission requests and persistence are real. The separate live repository run is documented in E2E-REPORT.md. Scripted replies sometimes contradict tool actions. Inspect the actual tool transcript and Git diffs.
- The planning composer recognizes TASK lines and one ROUTE suggestion. Review the destination before sending. Free-form host messages remain native. The planner is not a general unattended scheduler.
- Project configuration and board data are visible to authorized board readers. Worker sessions are private by default. The host enforces session access. Links are references, not grants. New links are server-created with private session, role, network and original folder checks. The host remains the final authority. Pre-0.3 workers without origin records are read-only for Project dispatch. Use new threads for fresh assignments.
- By default each session has its own scratch folder. Selecting a folder shares the working directory for new sessions. The path and machine identifier are part of board settings visible to board readers. Existing sessions keep their locations. Start a new thread when a worker no longer matches the selection. This isolates default working paths, not arbitrary tool access. Git isolation is optional. No general filesystem sandbox or global checkout lock is supplied. The limit covers plugin reservations only. Native composer messages and external processes are outside it.
- An approved assignment keeps its editor and exact input. A matching authenticated action can resume the queue. No external daemon sends on behalf of an absent person. A crash during batch creation can leave partially created or unlinked scratch sessions. Inspect the native rail and history before resubmitting.
- Review state is user-managed. Idle, submitted and reviewed are distinct. The server rejects a stale answer timestamp. Check report content before forwarding because a newer message can be unrelated to the request. Automatic reports carry the Reported state. Only reviewed reports enter the cross-project context snapshot. No report independently validates tests.
- Linked Markdown documents stay in their original workspace. Attachments and source access use native Pi Roam permissions. Project does not clone repositories, index all files, auto-import full documents or maintain a separate knowledge database.
- No standalone notification service, cloud scheduler, project-wide cost ledger, remote execution manager or automatic PR landing. Archive hides the board but does not stop native sessions. Use host access controls. Deleting a board does not imply deletion of child records in independent sessions.
- Desktop Chrome viewport emulation was tested. Physical mobile keyboards, screen readers and other browsers remain unverified. Windows SSH is unavailable on this host. The heavy SDK page test remains unverified. See E2E-REPORT.md for exact coverage.
## Project messages

- Use a signed-in editor with both private coordinators in one workspace. Natural-language proposals depend on the model returning a single PROJECT line. Coordinators created before 0.5.0 keep their previous instructions. Use the Project messages control for manual addressing in any session.
- A saved grant removes the permission prompt. The sender still confirms the message. Handoffs request plans. Incoming requests are marked as untrusted. The instruction to avoid tools is model guidance, not a native sandbox.
- The Pi server checks pending replies for registered projects. The exact request marker and a final answer must appear together within the latest 50 entries without an intervening user turn. Stop waiting ends collection without withdrawing a delivered prompt. History shows up to 50 recent outgoing records plus pending requests. The recipient sees incoming requests in its native transcript.
- Access imports up to 4,000 characters each of instructions and notes, 20 thread titles and statuses, four reviewed reports (1,000 characters each), four readable linked Markdown files (1,800 characters each), and a recent answer (3,000 characters). Only share trusted sample data. Revocation prevents future imports. Prior chat copies remain. The context snapshot excludes full private transcripts. Repository and thread controls are opt-in features with independent permissions.

## Repository access

- Shares the linked directory with other projects where the caller has editor access. Untracked files are included. Review the entire folder before opting in. Filename exclusions are not a secret scanner. The feature relies on Pi Roam file permissions and a trusted working folder. Do not use a folder subject to concurrent untrusted filesystem changes.
- UTF-8 files up to 1 MiB are eligible. Browse in 12,000-character pages. Search all text walks folders sequentially, showing the first match per file and reporting unsupported files. No full repository upload. Explicitly send each selected excerpt. Revocation cannot erase earlier chat content.
- Use Project messages or the coordinator chat for these actions. Stop requests cancellation in the primary worker conversation. It does not withdraw an assignment. Native and board updates are separate writes. Use native workspace settings to inspect a disagreement after an interrupted operation.

## Chat actions

Open the originating coordinator once to register it. Name one destination and use an exact title for changes. Use a plain single-line request without attachments or mention chips. Models must emit a supported proposal. The chat shows intermediate action and observation messages. File reads use the first 12,000 characters, search returns at most 30 matching snippets, directory previews up to 80 entries and thread lists up to 60 rows. For longer files use the manual repository browser. Repository permission now allows the source model to receive excerpts automatically. Previously sent data remains in chat. Confirmations apply only to the pending request within three minutes. This is chat text, including dictated text when available in the host. No separate microphone integration is provided.

## Background processing

Keep the host awake, Pi Roam running, and the registered sign-in valid. No unattended machine wake, scheduling or cloud fallback. The runner checks the latest completed turn, so wait for a result before starting another request in the same conversation. A subsequent user turn can supersede work. Sign-ins outside the 100 most recently used for the same person are treated as unavailable. Revocation requires a valid sign-in to resume. A paused registration does not replay chat requests completed during the pause. Pause and Stop search do not terminate native model processes. Use native Stop when needed. Confirmations expire after three minutes and never constitute approval by timeout. Processing is not transactional with native tool side effects. Check the transcript after a server crash before repeating a change.

## Local scheduling and project data

The server checks due tasks while background actions are enabled. A stopped machine, revoked sign-in, archived project or unavailable provider can delay work. Unanswered tool prompts require a person. Local dates are entered in the browser time zone and recurring runs follow the server clock. Worker model permissions remain native. Queued inputs and prior chat turns can retain notes after forgetting. Automatic memory capture covers an explicit, single-line note in the latest answered human turn. It does not infer preferences from historical chats. Uploads and notes are visible to board readers. The six-million-character storage limit counts encoded content, independent of local disk space.

## Coordination boundaries · 0.10.0

The parser accepts explicit English and Vietnamese work verbs and structured model output. Arbitrary paraphrases may require review. A direct follow-up waits for a running assignment to finish. Memory similarity is a word-overlap hint. The repository overview is bounded and does not continuously index Git history. The one-retry option is off by default and was not exercised with a real provider outage. Native tool prompts can pause unattended runs. A crash between native session allocation and linking can leave an unused session. Separate projects using the same folder are not protected by a global lock. Pausing background actions does not abort a model turn already in flight.

## Worktree boundaries · 0.11.0

Trusted local Git checkout tested on Windows. Remote hosts, submodules, large-file filters and cross-machine workflows were not tested. No ignored file, secret or dependency folder is copied. Worktrees share Git refs and object data. Permissions outside the working folder remain under native tool control. No race-free filesystem sandbox is implied. A failed creation can leave a reserved path or branch for inspection. Worktrees remain on disk indefinitely, including after uninstall.

Review compares at most twelve peer checkouts for the current editor and sixteen shared paths with a common base. It can miss changes by other people, projects or external programs. Patches show the first 48,000 characters. Untracked files show names only. Binary, renamed or different-base edits can require manual inspection. Concurrent writes to the same line are a warning, not proof that Git will reject a merge. No merge or push is performed.

## GitHub · 0.12.0

Only github.com is supported. Branch discovery requires one open PR from a branch in the origin repository. Use an explicit number or URL for fork contributions. The machine's GitHub identity can differ from the signed-in Pi user. Board readers can see linked PR metadata. Only the editor who linked it can request patches and control the watch. Data can remain visible after upstream access changes until unlinked. Checks are sampled and may lag the remote. The first 50 checks, 50 filenames, 12 recent reviews and 100 review conversations are represented. A combined diff includes at most 12 files and 16,000 characters. A missing or truncated patch requires direct review. The model's draft is not an independent test run. No auto-fix, PR creation, review submission, CI rerun or merge is performed.
