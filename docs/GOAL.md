# Implement and verify Pi Roam Project

Work autonomously in D:/Personal/pi-roam-project until the native plugin works end to end. Continue through recoverable failures. Preserve user changes and manual board data. Keep docs/IMPLEMENTATION-STATUS.md current with milestones, commands, evidence, remaining work and restart instructions. Do not stop at planning, a prototype, a manual board or a passing build. If genuinely blocked, finish independent work and report the exact blocker and evidence. Do not claim completion for unverified features.

## Evidence and design

Read AGENTS.md where applicable, README.md, docs/PRD.md, docs/ARCHITECTURE.md, docs/RESEARCH.md, the current plugin, tests and prototype. Review the original research and four Claude Desktop screenshots in this thread. Refresh the research using https://code.claude.com/docs/en/claude-projects and relevant official desktop, memory, subagent and agent team documentation. Verify extension points against the installed Pi Roam SDK, built-ins, examples and tests. Record sources, observed behavior, decisions, gaps and evidence in docs/RESEARCH.md and docs/FEATURE-PARITY.md. Do not invent APIs, product behavior, controls or metrics.

Use English throughout the product, sample data and repository documentation. Preserve user content. Follow the supplied Claude Desktop interaction patterns and native Pi Roam visual conventions. Inspect ../pi-roam-theme and its layouts, screenshots and tokens. Prefer existing components, semantic tokens, icons, compact typography, borders, spacing, focus and responsive patterns. Avoid speculative dashboards, decoration, unrelated features, duplicate theme controls or copied Claude branding. Preserve host conventions for ambiguous details and record assumptions.

## Implementation

1. Ship pi-roam-project as quangthai.project, independently installable, upgradeable, disableable and removable. Support stock Pi Roam and Inkwell in either installation order. No bundled theme, sibling runtime dependency, global styling overrides, core changes or modifications to sibling repositories. Reuse native sessions, composers, permissions, models, storage, files, terminals and VCS.
2. Add a unique native **Coordinator** sidebar entry near New session and Search, with a plus action to create a project. Clicking opens the native experience directly. Support selection, pinning where supported, navigation history, last project restoration, collapsed rail and mobile navigation. Preserve ordinary Coding Projects and sessions.
3. Build the three-region workspace with native navigation, persistent Coordinator conversation and collapsible Overview. Use real streaming sessions and independent workers. Support natural-language delegation, editable proposals, manual creation, routing to existing threads, clarification for ambiguous destinations, questions, compact progress summaries, structured reports, linked evidence and review feedback.
4. Implement searchable, filterable, collapsible thread groups with counts, last updates, actionable states, loading, empty, error and reconnect behavior. Cover proposed, queued, working, waiting, review, idle, failed, stopped and resolved. Show PR-specific states only with real evidence. Open a worker beside the Coordinator with its own conversation, clearly addressed composer, permissions, artifacts, stop, retry, review, resolve, reopen and back actions. Preserve drafts, filters, scroll and history. Use drawers on narrow screens.
5. Implement Context with instructions, decisions, memory, authorized linked folders, documents, artifacts, pins, search and sorting. Settings should cover general details, separate coordinator and worker model defaults, supported effort, concurrency, notifications, memory, environment, actual usage, archive, restore and confirmed deletion. Only expose functional controls. Pinning never grants access.
6. Enforce workspace ownership, identities, roles and tool scopes on the server. Route permissions to native worker prompts. No chat-based permission bypass. Default to two active workers and one writer per shared directory. Serialize when read-only enforcement is unavailable. Investigate isolated worktrees, record base and ownership, preserve changes and conflicts, and avoid automatic merge, push or destructive cleanup.
7. Store identities, session mappings, attempts, settings, queue, questions, instructions, decisions, reports and artifact references durably. Implement migrations, idempotency, cancellation acknowledgement, stale-event rejection, offline recovery, reconciliation and safe writer locks. Never infer success from inactivity or automatically run migrated manual tasks.

## Safety and testing

Use an isolated Pi Roam instance such as project-lab, disposable repositories and safe sample data. Do not change the user's default Pi, publish, push, open PRs or expose secrets. Use compatible Node and Windows tooling. Two previous full SDK page test attempts coincided with severe memory pressure and T3 restarts. Investigate before repeating them. Check available memory, bound timeouts and resource use, run expensive tests sequentially, avoid recursive junction traversal and close only your own test processes. Do not change OS settings. Use lighter real-host alternatives when needed.

Add repeatable unit and integration tests for transitions, permissions, ownership, validation, queue ordering, writer isolation, routing, retries, stale events, reporting, context versions, migrations, persistence and recovery. Run a browser E2E suite against the real isolated Pi Roam host with the installed plugin. Exercise actual sessions, tools and storage. Use an authorized test model where available, with bounded cost. Otherwise use a deterministic provider at the model boundary and label it separately. Prototype or isolated component tests cannot replace real-host evidence.

Record each scenario as passed, failed, blocked or skipped with evidence in docs/E2E-REPORT.md.

01. Start a clean isolated host.
02. Install and enable Project alone.
03. Verify exactly one Coordinator entry.
04. Open Coordinator and create a project.
05. Configure instructions and model defaults.
06. Send a Coordinator task.
07. Submit a batch and confirm proposals.
08. Verify actual worker creation and identities.
09. Observe progress and concurrency limits.
10. Open a worker alongside the Coordinator.
11. Verify worker-only follow-up routing.
12. Answer a worker question.
13. Verify permission prompt scope.
14. Stop a worker and confirm execution stops.
15. Retry a failed or stopped attempt.
16. Inspect a real report and evidence.
17. Review, resolve and reopen.
18. Search, filter and collapse groups.
19. Edit and persist instructions and context.
20. Persist settings.
21. Reload and restore state.
22. Restart the host and reconcile work.
23. Submit duplicate commands.
24. Test writer isolation in disposable Git workspaces.
25. Verify two-project access isolation.
26. Install Inkwell alongside Project.
27. Verify coexistence in both installation orders.
28. Disable Inkwell and use Project.
29. Re-enable Inkwell and verify inherited styling.
30. Disable Project and check normal Pi Roam.
31. Re-enable Project and verify retained data.
32. Test desktop, tablet and mobile layouts.
33. Test keyboard, focus and accessibility.
34. Recover disconnected or failed workers.
35. Install the final packaged artifact into a fresh isolated host.

## Visual evidence and delivery

Capture actual native baselines before UI edits. Save private screenshots outside version control in .review/before and .review/after. Match data, viewport, theme and interaction state. Cover stock, Ink dark and Night Owl light, desktop 1920x1080, 1440x900, 1280x800, tablet 1024x768 and 768x1024, mobile 390x844 and 360x800. Capture navigation, empty and create flows, conversations, proposals, all major states, search, worker detail, questions, permissions, review, retry, context, pins, instructions, settings, models, environment and restart. Inspect images for overflow, clipping, focus, contrast, scrolling and layout errors. Fix and recapture. Never reconstruct missing originals or present demo images as native evidence.

Deliver .review/index.html as an offline gallery with thumbnails, full-size viewing, labeled before/after pairs, themes, devices, scenarios, review notes and known issues. Separate native and prototype evidence. Mark unavailable captures explicitly.

Run type checks, formatting, lint, plugin check, unit, integration, browser E2E and visual tests. Inspect console and worker errors, package contents and clean installation. Review changes, fix findings and rerun affected checks. Document reproducible Windows commands in README.md, docs/TESTING.md and docs/INSTALLATION.md. Update PRD, architecture, research, parity matrix, status, E2E report, docs/KNOWN-LIMITATIONS.md and CHANGELOG.md.

Finish with a Vietnamese summary linking the source, package, gallery, reports and representative actual screenshots. State what works on the real host, what used test doubles, test results, assumptions, limitations and installation steps. Completion requires native sidebar access, real delegation, worker interaction, review, restart recovery, independent theme compatibility and real-host E2E evidence.
