# Reproducing the checks

## 0.15.1 and 0.16.0

Use the secondary lab only, with the current deterministic provider from scripts/lab.mjs. Keep the existing Atlas sample. Run scripts/v16-layout.mjs with patch-ink and patch-stock on 0.15.1, then ink and stock on 0.16.0. Use the same theme state as the argument. Original 0.15.0 captures are preserved in .review/v15. scripts/v16-plan.mjs before records or reopens the pending Harbor task on 0.15.1. Reopen the same fixture using after on 0.16.0. The old button can be hidden on mobile, so capture the DOM state independently of button visibility. scripts/v16-conversation.mjs checks review-only natural lists, one approval surface, two workers, a unique partial reference, direct follow-up approval and two returned summaries. Run the restart test alone while it stops and starts the server. No live credentials belong in these fixtures.


## 0.15.0 · Release checks

Use Node 26.15.1 and the disposable secondary lab described below. Set PROJECT_SECONDARY=1, leave PROJECT_FRESH unset and use the installed Atlas sample created by scripts/buttons-e2e.mjs after --seed. Never use a personal board for these scripts. Run node scripts/v15-drafts.mjs on the clean sample and node scripts/v15-e2e.mjs ink with Inkwell enabled. Disable only the lab theme for node scripts/v15-e2e.mjs stock, then restore it. For the comparison release use before-ink and before-stock. The script uses separate temporary Chrome profiles and verifies the CSS viewport at browser zoom 100% and 125%. Device scale 1.25 is used for 100% captures to match the initial review. Metrics and PNG files go under .review/v15.

Run npm run check, npm run lint, npm test and the isolated page test with --max-old-space-size=512 and --test-timeout=22000. Run scripts/e2e.mjs with PROJECT_FOLDER_E2E=1. Run scripts/v13-e2e.mjs with PROJECT_RESTART=1 only while no other test depends on this server. The provider simulates model output. Real-provider tests must be reported separately.


## 0.14.0 · Interface regression

Use the secondary disposable lab on port 8917, Node 26 and Chrome. Set PROJECT_SECONDARY=1 and clear PROJECT_FRESH. Provision the provider, hide its seed page, install the theme and install the extracted plugin with scripts/lab.mjs. Start that lab. Run scripts/choices-e2e.mjs once to create a sample project and save its local URL under .review. Then run npm run test:components. For a comparison, capture scripts/v14-e2e.mjs before against the previous plugin before switching packages. The default run captures the same fixture after migration. With this fixture, run node scripts/tabs-e2e.mjs with Inkwell enabled and node scripts/tabs-e2e.mjs stock with it disabled. The tab list must have no bottom border, the toolbar must retain its divider, and keyboard focus must remain visible.

Run node scripts/lab.mjs off quangthai.theme, then node scripts/v14-e2e.mjs stock and restore the theme in a finally block. Run scripts/sources-e2e.mjs and scripts/preferences-e2e.mjs for modal, file and draft checks. Run npm run test:e2e with PROJECT_FOLDER_E2E=1 for a temporary folder, coordinator, queue, report, messaging and remote thread checks. Run npm run test:workflows with PROJECT_RESTART=1 separately since it restarts the secondary instance. Finish with node scripts/lab.mjs stop.


## 0.13.0 · Workflows

Extract the release under .review/final13. Use a disposable secondary lab only. The restart scenario stops this lab while a workflow is active.

~~~powershell
Remove-Item Env:PROJECT_FRESH -ErrorAction SilentlyContinue
$env:PROJECT_SECONDARY='1'
$env:PROJECT_RESTART='1'
node scripts/lab.mjs project .review/final13/package
node scripts/lab.mjs provider
node scripts/lab.mjs hide-seed
node scripts/lab.mjs start
try { npm.cmd run test:workflows } finally { node scripts/lab.mjs stop }
~~~

For the live check, use three disposable projects and a real provider. Put a unique code and prefix in separate destination memories. Ask the source for a two-step workflow without including either value, approve, close the tab and verify delivery timestamps and destination worker counts after reopening. Disable both test opt-ins afterward.


Use Windows, Chrome, Node 26.15.1 and npm ci. Run heavy suites sequentially. Inspect available memory before starting. All lab commands use explicit directories under LOCALAPPDATA/Pi, not a live Pi. Clear PROJECT_FRESH before selecting PROJECT_SECONDARY. The primary port is 8916, the second lab uses 8917, and the clean package lab uses 8918.

## Static and SDK tests

```powershell
npm run check
npm run lint
npm test
npm run test:integration
npm run package -- --pack-destination dist
```

The Windows check uses a junction helper to link a temporary repository for the SDK checker. The package contains no helper. Check the extracted folder with the same checker. npm test runs the server and pure logic tests with concurrency one. Do not run the full SDK page stand-in suite on a memory-constrained workstation. Earlier runs coincided with memory exhaustion. The Chrome paths below exercise real Pi sessions.

## Secondary lab

Start with an unused lab path and port. The provider setup copies the installed SDK's faux provider, changes its namespace, and adds lab-only scripted replies. No service keys are needed. Never install the provider in a live Pi.

```powershell
$env:PROJECT_SECONDARY = "1"
node scripts/lab.mjs theme
node scripts/lab.mjs provider
node scripts/lab.mjs start
node --input-type=module -e "import {run} from './scripts/browser.mjs'; await run(async p=>{await p.getByText('Seed provider').click();await p.getByText('faux-1').first().waitFor()})"
node scripts/lab.mjs stop
node scripts/lab.mjs hide-seed
node scripts/lab.mjs project .review/release-030/package
node scripts/lab.mjs start
```

The theme command expects ../pi-roam-theme for lab setup only. For the light palette, open Settings, Preferences, Color themes and choose Light Owl in the light group. The saved theme ID is nightowl. Keep dark mode set to Ink and appearance set to System. Use the lab helper to make the same selection through Chrome if needed.

Run npm run test:e2e. Each run creates a new project, private sessions and a test document. It verifies real model-boundary proposals, a pinned document, settings, status groups, a queued worker, separate messages, report transfer, retry and reload. No arbitrary external model is used in this lab.

For npm run test:visual, provision a project named Mobile release with two assigned tasks named Check release notes and Review onboarding. Use the batch path in scripts/batch.mjs as the interaction guide. Both must have received the scripted viewport result. Set PROJECT_FIXTURE to select a different project. Turn Inkwell off with node scripts/lab.mjs off quangthai.theme, run npm run test:visual -- --stock, and turn it back on. Verify disabling Project leaves Coding and Inkwell available, then re-enable it and inspect previously saved state.

## Clean package lab and individual checks

Use the installation instructions for port 8918. Capture stock baselines first. Create Release checklist, add the same manual line twice and confirm one row. Add the theme and seed the provider as above with PROJECT_FRESH=1 only. Hide the seed and restart. Run node scripts/batch.mjs once on the single project that has no coordinator yet. Alternatively set BATCH_PROJECT to create a new named fixture. Use PROJECT_FIXTURE with scripts/visual.mjs to choose it. Run node scripts/recovery.mjs to verify that a preapproved queued task retains its initial instructions across a real server restart. It confirms two automatically dispatched workers, review and mobile navigation.

For stop and recovery, send “Wait for interruption” to the scripted provider. It delays that response for eight seconds. Stop the worker, wait for stopped, cancel the reservation and start a new attempt. For the restart case, stop and start the same lab during the delay. Confirm the original request occurs once and exactly one late answer is recorded.

For disposable Git checks only, initialize separate repositories in the two verified empty scratch folders, commit a baseline project-proof.txt and issue “Lab proof alpha” and “Lab proof beta” in the respective workers. The lab provider requests a write to that relative file. Verify individual git diffs. “Read lab proof” issues a native read. Never run this fixture in a user's repository.

Permission and private inbox refusal checks were individual lab exercises using the SDK provider's codemode call facility and disposable session IDs. Request a temporary grant only in the test worker's own session, decline it and verify the coordinator has no matching approval control. Read another test project's private session through the native agent messaging tool and verify refusal. Those session IDs are intentionally absent from the release.

The gallery builder node scripts/gallery.mjs indexes the private capture set from this run. It checks for missing images and stops rather than generating replacements. It is not a screenshot generator. Browser authentication stays outside the repository. Stop every lab after testing.
## 0.3.0 isolated boundary exercise

The fresh directory is project-lab-release030-8126. Start with the extracted distribution, open the picker, and create a project. Use a separate Release audit project with two workers and the provided scripts/batch.mjs under BATCH_PROJECT. Capture another independent project's session ID from its native workspace link. To reproduce the denial scenario, set PROJECT_TEST_SESSION to the release-notes worker ID and PROJECT_TEST_OTHER to the other disposable session, both inside the release lab. Stop the lab, regenerate its test provider via scripts/lab.mjs provider, run hide-seed, then start. The optional fixture offers only a test request that must be declined and a read of the isolated test session. Never grant elevated access.

After initializing clean baseline repositories in these two target worker scratch directories as described above, set PROJECT_DISPOSABLE_FIXTURES=yes and run node scripts/boundaries.mjs with PROJECT_FRESH=1. Verify both git diffs. This test sends simultaneous messages through the selected project and uses real file tools. It must never target an existing user checkout. Run node scripts/recovery.mjs to exercise durable approved work. Use a cold restart after changes to scripted provider code.

For a long worker conversation in the Release audit project, run node scripts/reading.mjs with PROJECT_FRESH=1. It expects the Check release notes thread and a transcript taller than its viewport by at least 250 px. It verifies both drafts remain intact when returning to the same thread. Use the disposable fixture only.

## Folder regression

Start the secondary lab with the packaged plugin. Run the browser suite with PROJECT_SECONDARY=1 and PROJECT_FOLDER_E2E=1. This variant creates an empty temporary folder, selects it in the native picker and reloads the board. It checks that the assignment limit is locked and a second worker queues. For live verification, choose an isolated Git clone with no remotes and leave instructions blank. Have A create a test with relative paths and B run it after review. Compare both Git roots and HEAD against the clone and check the original working tree.

## Project communication

The secondary scripts/e2e.mjs run now also creates a second coordinator, denies a message, checks the separate access gate, tests one-time and paired sends, visits the receiver to check reverse permission, and disables messaging. For live testing use two empty projects, seed a synthetic fact in the destination conversation and a different code in saved notes. Check that only explicit context import carries the code. Revoke both permissions and recheck the next request.

## Cross-project controls

Run the secondary lab with PROJECT_SECONDARY=1 and PROJECT_FOLDER_E2E=1. The suite seeds a disposable checkout with a text fixture and an excluded filename. It checks recursive search, preview and rejection of parent paths, then renames, archives and restores a native worker. For a live stop test, use an isolated disposable worker with a text-only task. Confirm Stopped in the destination transcript before renaming or archiving. Verify revocation from the source and leave both grants off.

## Chat actions

Set PROJECT_SECONDARY=1 and use the isolated package lab on port 8917. Run node scripts/lab.mjs project .review/release-070/package, then node scripts/lab.mjs provider and node scripts/lab.mjs hide-seed in that lab. Start with node scripts/lab.mjs start. Run node scripts/chat-e2e.mjs and stop the lab with node scripts/lab.mjs stop. This regression uses a deterministic model and actual folder access, permissions, chat and state. See E2E-REPORT.md for the separate live model run.

## Closed-page regression

Use Node 26.15.1 with PROJECT_SECONDARY=1 and PROJECT_FRESH unset. In the secondary lab install the extracted 0.8.0 package with node scripts/lab.mjs project .review/release-080/package, then run node scripts/lab.mjs provider, node scripts/lab.mjs hide-seed and node scripts/lab.mjs start. Run node scripts/background-e2e.mjs and node scripts/chat-e2e.mjs sequentially. Always finish with node scripts/lab.mjs stop. The first test closes the only browser page before a delayed response and requires the recorded delivery time to fall strictly between the close and reopen times. It checks pause persistence, no mutation while waiting for consent and completion after explicit confirmation with the source page closed.

## Timed regression for 0.9.0

Use a disposable secondary Pi on port 8917. With PROJECT_SECONDARY=1, run node scripts/lab.mjs project .review/release-090/package, then the provider, hide-seed and start actions. Run node scripts/v9-e2e.mjs and node scripts/background-e2e.mjs separately. Stop the lab with node scripts/lab.mjs stop. The timed regression waits for a real minute boundary and checks completion against the browser closure interval. Do not substitute the default Pi for the secondary lab.

## Coordinator suite

Use Node 26.15.1 with PROJECT_SECONDARY=1 and PROJECT_RESTART=1 in a disposable secondary lab only. Run node scripts/lab.mjs project .review/final-100/package, then the provider, hide-seed and start actions. Run node scripts/v10-e2e.mjs. This suite restarts the secondary Pi while work is pending. It checks the number of threads, downstream evidence, summary, follow-up routing, review gates and scoped stop. Run node scripts/v9-e2e.mjs separately for the real minute boundary. Stop the lab after verification. Never use a live user instance for the restart fixture.

## Worktree verification · 0.11.0

Set PROJECT_SECONDARY=1, use node scripts/lab.mjs project .review/final-110/package, then run the provider, hide-seed and start actions. Run npm run test:worktrees. This creates a disposable local Git repository with a committed test file, a dirty source, an untracked file and a hook marker. It checks separate writes, diff review, line overlap, branch mismatch and archive recovery. Run the coordinator suite with PROJECT_RESTART=1. Stop the secondary lab with node scripts/lab.mjs stop. Never point the fixture at a working repository. The test preserves local files for inspection.

## GitHub browser suite · 0.12.0

With PROJECT_SECONDARY=1 use scripts/lab.mjs to install .review/final12/package and the lab provider, hide the seed and start the secondary Pi on 8917. GitHub CLI must be authenticated on the machine. Provide a disposable cli/cli checkout at .review/live/v12-cli and run npm run test:github. For branch discovery use PROJECT_PR_BRANCH=1 and a separate .review/live/v12-branch checkout of bagtoad/release-error-propagation. The public test PR 15384 must still exist with accessible checks and a text patch. Select another public test fixture if its state changes. Stop the secondary lab when done. Do not post or merge anything.

## 0.14.1 checks

Use the secondary lab on 8917. Set PROJECT_SECONDARY=1. Run scripts/buttons-e2e.mjs after --seed once to create the sample board. Then run scripts/sidebar-e2e.mjs and scripts/header-e2e.mjs. The latter expects an unpinned sample and restores it after the check.

For scripts/forms-e2e.mjs, create a Coding project in the lab so Suggested projects has a row. Provide .review/cedar-demo/example.ts with the text "export const fixtureCode = 428;". Run node scripts/forms-e2e.mjs before --seed on the previous form layout to record a sample target. Run node scripts/forms-e2e.mjs after on the release with the same lab. The search and file checks run in both Context and Project messages. Reuse the fixture with beforestock and stock to compare without Inkwell. No private credentials or session state belong in the repository.
