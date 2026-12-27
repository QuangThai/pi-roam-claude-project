# Feature parity 0.15.0

## Conversation changes in 0.16.0

The coordinator supports review in place and returns evidence from managed assignments. The [Projects guide](https://code.claude.com/docs/en/claude-projects) describes direct answers and steering existing threads. The local implementation keeps review for inferred matches and lists and uses independent session permissions. No claim is made for universal language understanding, cloud availability or full feature parity.


The [Projects guide](https://code.claude.com/docs/en/claude-projects) and [messaging release](https://claude.com/changelog/projects-can-message-each-other) support conversation-first routing, named replies, state groups and contextual review. Pi uses one active conversation. Claude also supports side-by-side steering. Pi keeps local execution, per-scope grants and explicit send confirmation. A URL reference does not import a Drive folder. A copied link does not grant access. The manual workflow editor remains a Pi extension under Project messages. See [release evidence](E2E-REPORT.md).

# Feature parity · Pi Roam Project 0.12.0

This table compares workflows, not branding. See [research](RESEARCH.md), [observations](E2E-REPORT.md) and [release boundaries](KNOWN-LIMITATIONS.md).

| Capability | Status | Evidence and scope |
| --- | --- | --- |
| Automatic coordination | Opt-in | Up to eight assignments per plan, dependency reports, named routing and one optional retry. |
| Batch summary | Implemented | Reports return to the coordinator with bounded evidence. |
| Memory and schedule proposals | Review required | Related notes use lexical overlap. Drafts require approval before activation. |
| Repository overview | Partial | Root, manifest and documentation snapshot. Request Git status or history through a worker. |
| Background activity | Implemented | Per-editor registration, pause and resume, supervised thread changes. Requires a running Pi. |
| Chat actions | Implemented on the Pi server | Repository discovery, source search, answer with excerpts and confirmed thread actions in English or Vietnamese. |
| Repository browsing | Implemented for text | Directory pages, file search, recursive text search, reviewed excerpts. Native UTF-8 size limits apply. |
| Remote thread control | Implemented | Explicitly confirm rename, stop, archive and restore. The host checks native permissions. |
| Cross-project messaging | Implemented | Two native coordinators, explicit send, denied requests, one-time and revocable two-way approval, server-side reply collection. |
| Cross-project access | Partial | Bounded context snapshot with separate opt-in, separate grants for repository access and thread management. |
| Handoff | Partial | Recipient-reviewed proposals remain available. The Pi Roam workflow extension supports reviewed execution in opted-in projects. |
| Standalone native installation | Implemented | E2E 01–04 and 35. Package excludes demo assets. |
| Sidebar, creation, picker, recent destination | Implemented | rail.tsx. Device-local pins and last selection. |
| Coordinator chat and worker detail | Implemented | E2E 06–12. Native SessionFrame and AgentConversation. |
| Model-driven suggestions | Partial | TASK format and explicit review. No unrestricted free-form routing. |
| Manual and approved batch execution | Implemented | scripts/batch.mjs. Explicit local consent. |
| Follow-up routing | Implemented | A single ROUTE proposal maps to an active worker. Confirmation is required. Ambiguous destinations are never inferred. |
| Capacity and queue | Partial | E2E 09. Durable admission, server dispatches approved work under the signed-in editor. |
| Background recovery | Partial | E2E 22 and 34. Native running sessions recover. Approved reservations survive restart. Creation of a partially submitted batch still needs review. |
| Questions and native permissions | Implemented | E2E 12–13. Explicit session actions. |
| Search, filters, groups | Implemented | E2E 18. Separate live activity and review labels. |
| Stop, retry, reopen | Implemented | E2E 14–17. Stopped retry tested. |
| Reports and review | Partial | Latest answer, checks, evidence, risks, source session link and explicit handoff. No automatic evidence verification. |
| Context and memory | Partial | Saved instructions, decisions, Markdown creation, linking, search and pinning. |
| Linked repositories and worktrees | Implemented for Git roots | Opt-in new branches on authorized machines, stable worktree per thread. Shared mode remains serialized. |
| Conflict review | Bounded | Same paths, overlapping base lines, Git index conflicts and tracked patches. No automatic integration. |
| Settings | Partial | Host model pickers, effort, access, rename, delete, notes and limits. Reversible board archive and native host deletion. |
| Notifications and usage | Partial | Optional attention count, actual assignment counts and native session usage. |
| Per-project isolation | Partial | Server-owned links, working folder checks, dedicated network overrides and private inbox refusal tested. See trust boundaries. |
| Remote SSH on Windows | Unsupported | SDK 1.11.0 Windows host warning. |
| Stock and Inkwell | Implemented | E2E 26–32 in both install orders. |
| Live model quality and real billing | Unverified | One live run verifies local folder inheritance. No quality benchmark or billing audit. |
| Explicit memory | Implemented | Project notes, optional capture from signed-in messages, future coordinator and worker context. |
| Uploads and artifacts | Implemented | Search, pin, text and image preview, manual excerpt sharing and saved worker reports. |
| Scheduled tasks | Local | Once, Daily, Weekdays and Weekly. One private thread per occurrence. Requires a running server and valid user identity. |
| Pull requests | Read-only | Link GitHub.com PRs by number, URL or unique origin branch. Inspect files, patch, review state, checks and recent reviewers. Send a verified preview to the coordinator for a draft. |
| CI and Landing | Implemented | Background polling is opt-in. Landing derives from queue membership or approval plus auto-merge. Failed checks and requested changes take priority. |
| PR automation and autonomous merging | Deferred | No remote Git writes by the scheduler itself. |