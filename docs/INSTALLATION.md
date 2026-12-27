# Installation on Windows

Use Node 26.15.1 or compatible newer Node with Pi Roam 1.11.0. The original 0.16.0 archive predates the source reorganization. Its SHA-256 is EF12A065A5924599F64297B01C909C74A212E588913C5577B14BA32AFD7470EA.

For a new source checkout, use the [quick start](../README.md). To build a local archive, run `npm pack --ignore-scripts --pack-destination dist` after creating the dist directory. Keep the entire src directory when copying a package.

1. Extract the archive with tar -xf. Inspect the package directory. It contains plugin.json and the native source files.
2. Identify the target Pi using pi-roam paths with an explicit --pi name or --dir path. Avoid accidentally targeting the default Pi.
3. Install the extracted directory using pi-roam plugin install with the same target. If local links are unavailable, copy the package into a dedicated directory under that Pi's own plugin root. This directory-copy method was verified on Windows.
4. Run pi-roam apply with that target, or start the isolated instance. Confirm quangthai.project is on and reload Coding.
5. Open Projects below New. The plus control opens the picker. Configure a provider in Pi Roam before starting an agent.

For source checkout verification in a new local lab, these PowerShell commands target the clean test directory only. Use a new directory for extraction. Do not run on a directory containing unrelated files.

```powershell
$env:PROJECT_FRESH = "1"
New-Item -ItemType Directory -Force .review/final160
tar -xf dist/pi-roam-project-0.16.0.tgz -C .review/final160
node scripts/e2e/lab.mjs project .review/final160/package
node scripts/e2e/lab.mjs start
```

Use the Pi Roam CLI to obtain a private sign-in link for that directory, or use the lab browser helper. Never share a link or sign-in storage. Stop the lab with node scripts/e2e/lab.mjs stop.

## Upgrades and disabling

Back up the intended Pi before upgrades. Verify the target folder belongs to quangthai.project. Update only its package files and apply. Existing manual rows are retained. The runs schema has a migration for old attempts without a delivery baseline. Never downgrade a migrated persistent store without a backup.

Use the host plugin controls to turn Project off or on. Disabling Project leaves native sessions and Inkwell intact. Before removing a local installation, check active sessions separately. Removing the plugin is not a data purge. Use native Settings to manage the board and any sessions independently.

## Git worktrees

Git must be on PATH for the linked machine. The user needs Machine Use and permission to create sibling folders and local branches. Select a repository root with a commit. Save Environment → Isolate new worker threads. In General choose a concurrency limit from one to six. If the Windows host reports needs install after applying a changed package, wait for active sessions to finish, restart the intended Pi and verify the plugin list. Uninstalling this plugin does not remove worktrees or local branches.

## GitHub CLI

The GitHub panel requires a trusted linked checkout with a github.com origin on a machine where the editor has Use access. Install GitHub CLI on that machine and sign in with an account authorized for this repository. Check the active account locally before linking. Never put tokens in URLs or board notes. The plugin uses no extra credential store. Other features remain available without GitHub CLI.
