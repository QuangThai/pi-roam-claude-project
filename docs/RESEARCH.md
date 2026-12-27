# Desktop project workflows

## 0.15.0 · December 27, 2026

The [Projects guide](https://code.claude.com/docs/en/claude-projects) distinguishes the coordinating conversation, direct thread replies and group status. The [September release image](https://claude.com/changelog/claude-code-projects-redesigned-beta) shows work grouped alongside the sidebar. The [December messaging example](https://claude.com/changelog/projects-can-message-each-other) shows a reply attributed to another project in the source conversation. Neither establishes a dedicated workflow builder. Keep the Pi-specific fallback behind messaging. The approved single active composer deliberately differs from Claude's simultaneous views.


## 0.13.0 · Project boundaries

[Claude Projects messaging](https://code.claude.com/docs/en/claude-projects#message-another-project) describes asking another project a question, returning its answer and managing permission to communicate. [Claude Code agent teams](https://code.claude.com/docs/en/agent-teams) describes tasks that wait on dependencies. The latter is a separate feature. These references inform two distinct decisions here.

Keep ordinary questions in Project messages. For execution, require a destination opt-in plus human review of the exact assignments, including any report excerpt that could be forwarded. Reviewed cross-project execution is a Pi Roam extension. The supplied desktop screenshots inform the existing project settings and compact conversation layout. They do not establish a Claude workflow editor.


The four supplied screenshots show a desktop interaction model. The official documentation explains which actions have consequences outside the UI. The decisions below apply to Pi Roam Project. The examples use fictional data and omit private conversations and repository details.

## 1. Coordinator and overview

The first screenshot keeps the project conversation beside a searchable, grouped thread list. The [official overview](https://code.claude.com/docs/en/claude-projects#see-what-needs-you-in-overview) distinguishes work awaiting input, review, active work, landing, idle and resolved threads. [Project workflows](https://code.claude.com/docs/en/claude-projects#work-in-a-project) describe routing requests to existing threads or creating new ones.

**Decision.** Keep the main draft intact when opening a worker. Preserve search and filters on return. Show requests for input and review first. Keep queued and failed states explicit. Only show landing when an integration confirms the pull request is actually queued for merge. A silent worker does not establish success.

## 2. Context and files

The second screenshot distinguishes standing instructions, pinned items, linked folders and generated files. [Project settings](https://code.claude.com/docs/en/claude-projects#project-settings-reference) separates memory, repositories, environments and instructions. The [memory guide](https://code.claude.com/docs/en/memory) explains the distinction between instructions and accumulated knowledge.

**Decision.** Pinning changes visibility only. Show an item's source and scope before sharing it. The prototype stores notes locally and labels the sample folder. Real folder linking must check host permissions and should show a recovery path when access is denied. A local checkout does not grant remote repository access.

## 3. Thread detail

The third screenshot keeps the coordinator visible beside the selected thread. A separate composer and a reopen action make the recipient and state clear. The [approval workflow](https://code.claude.com/docs/en/claude-projects#unblock-a-thread-waiting-on-approval) requires permission decisions inside the requesting thread.

**Decision.** Route ordinary design questions through the coordinator. Route permission prompts to the specific native session. A general reply cannot authorize a tool call. Reopening starts a new attempt and should preserve earlier reports. Keep worker replies separate from coordinator messages. Use a drawer on narrow screens.

## 4. Project settings

The fourth screenshot groups general settings, notifications, memory, environment, usage and advanced controls. [Model selection](https://code.claude.com/docs/en/claude-projects#choose-models-and-let-claude-manage-context) distinguishes coordinator and thread defaults. [Usage](https://code.claude.com/docs/en/claude-projects#usage-and-cost) explains that resumed work can incur additional cost.

**Decision.** Show separate defaults for the coordinator and future threads. Keep active sessions unchanged. Expose the machine and write policy before execution. Show unavailable usage as unknown. Keep archive reversible and separate from deletion. Appearance belongs to the host. Sample profiles and palette pickers exist only in the offline demo.

## Engineering implications

[Local execution](https://code.claude.com/docs/en/claude-projects#run-a-thread-on-your-own-computer) and [desktop worktrees](https://code.claude.com/docs/en/desktop#run-a-session-in-its-own-worktree) make execution location and isolation explicit. [Agent teams](https://code.claude.com/docs/en/agent-teams) provide a related example of independent context windows and inter-session messaging. None of these sources establishes a Pi Roam API guarantee.

Check the design by returning to a filtered list with an unsent draft, distinguishing a question from a permission grant, reopening a resolved thread with a late report, and disabling Inkwell while Project remains enabled. See the [architecture](ARCHITECTURE.md) for the host integration tests.

## Implementation review

Rechecked the official Projects, Desktop, [subagent](https://code.claude.com/docs/en/sub-agents), agent teams and memory references. Independent native sessions support the required two-composer view. A session summary describes current activity, while a saved report is a separate user decision. Host testing confirmed that the private inbox rejects a cross-project read and that a grant request can be declined inside the worker. See [the 35-scenario report](E2E-REPORT.md).

## Server-side verification in 0.3.0

The installed SDK exposes Workspace.makeWorkspace and AgentConversation.submit with signed-in ticks. The project provisions sessions without privileged impersonation, restricts agent network tools and uses the session's actual AgentKind settings to compare its original scratch location before dispatch. Separate worker tools wrote different contents to the same relative filename in two isolated repositories. The built-in Git plugin documents branch and diff reading for VCS. No managed worktree creation API was established in that contract, so this release uses a newly allocated private scratch folder for each worker. It does not silently point workers at a shared repository. See the test report for the observed permission denials and restart recovery.

## Local folder decision for 0.4.0

[Claude Code Desktop](https://code.claude.com/docs/en/desktop) distinguishes choosing a folder from creating isolated worktrees. Pi Roam 1.11.0 exposes LocationPicker in sessions/contract.web.ts and folder or scratch choices in sessions/contract.ts. Project uses the native picker and serializes shared assignments. It does not assume Git worktree support.

## Project communication · 27 December 2026

Anthropic announced [project messaging](https://claude.com/changelog/projects-can-message-each-other) on 22 December. The [Claude Code project guide](https://code.claude.com/docs/en/claude-projects#message-another-project) separates messaging from broader project access. Pi Roam Project adopts pair approvals and replies in the source conversation. The implementation uses person-authorized AgentConversation submissions instead of granting worker agents unrestricted messaging. Local access here is a bounded snapshot with native read checks.

## Repository and thread control

The [Claude Code guide](https://code.claude.com/docs/en/claude-projects#let-claude-read-another-project) describes cross-project file access and four thread operations. Pi Roam 1.11.0 exposes Files and FolderListing, AgentConversation stop and Workspace rename and move. The restore path follows sessions/place-pages.tsx through the parent workspace because an archived worker is no longer directly readable.

## Release 0.9.0

[Anthropic’s Claude Projects guide](https://code.claude.com/docs/en/claude-projects) describes project context, memory and scheduled work in separate threads. The supplied desktop examples show the coordinator alongside an overview, a Context list and project settings. Pi Roam uses its native workspace, private session, instruction and activity APIs. The additional tabs open from the plus menu. Local execution requires a running Pi server. Explicit notes and approved tasks keep automation inspectable.

## Coordinator behavior · 0.10.0

[Claude Projects](https://code.claude.com/docs/en/claude-projects) describes answering in place, routing follow-ups, proposing several independent threads, choosing concurrency, and a coordinator working from worker reports. [Claude Code Desktop](https://code.claude.com/docs/en/desktop) documents native approvals and worktrees. Pi Roam keeps native approvals and its existing shared checkout queue. The plugin uses the installed 1.11.0 session and file contracts. The internal VCS review object is not a public v1 export in this SDK. Git history and branch review are worker tasks under normal tool permissions. No worktree, automatic merge or cloud execution is implied.

## Worktree isolation · 0.11.0

[Claude Code Desktop](https://code.claude.com/docs/en/desktop#run-a-session-in-its-own-worktree) offers a worktree before session creation, working from the project folder by default. Its archive guidance discusses retaining uncommitted changes. The Pi implementation uses an explicit project preference for future workers and retains all working folders. The sibling location avoids creating untracked source files inside the main checkout.

[Git worktree](https://git-scm.com/docs/git-worktree) documents branch creation at a commit and scriptable porcelain listings. [Git diff](https://git-scm.com/docs/git-diff) describes comparing a working tree with a commit and selecting unmerged paths. The Pi Roam 1.11.0 public server contracts for environments, files and placed folders support machine-scoped execution. The built-in Git backend informed bounded subprocess output, avoiding shell interpolation and disabling repository-selected helpers. Worktree creation uses Git directly through the authorized machine. No private VCS registry import or core patch is needed.

## Pull request review and CI · 0.12.0

[Claude Projects](https://code.claude.com/docs/en/claude-projects) distinguishes a pull request ready for review from one already queued to merge or approved with auto-merge enabled. [Claude Code Desktop](https://code.claude.com/docs/en/desktop#monitor-pull-request-status) shows CI and pull request status alongside changes. The Pi panel exposes read-only evidence and local review. Automatic remediation, publishing reviews, merge settings and branch updates are outside this release.

The [GitHub CLI API command](https://cli.github.com/manual/gh_api) supplies the authenticated transport. [GitHub REST pull request files](https://docs.github.com/en/rest/pulls/pulls#list-pull-requests-files) supplies per-file patches. The public CLI source and live GitHub responses were checked for pull request fields, check-run and legacy status nodes and aggregate state. A missing rollup is distinct from success.
