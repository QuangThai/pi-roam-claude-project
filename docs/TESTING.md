# Testing Pi Roam Project

Use Node.js 26.15.1 or later. Run commands from the repository root.

## Local checks

```sh
npm ci
npm run check
npm run lint
npm test
npm run test:page
```

GitHub Actions runs these checks on pushes to main and on pull requests. It also checks package contents with a dry run. Browser and live provider checks run separately.

The check command runs TypeScript and the Pi Roam plugin checker. On Windows the checker uses a temporary junction. The page test uses SDK stand-ins. Use the browser tests to verify the installed plugin.

## Isolated browser tests on Windows

Install Chrome. The lab uses the SDK test provider and creates disposable projects, files and sessions. Never install the test provider on a personal Pi. The commands below target port 8917 and the folder `Pi/project-lab-package-8126` under `LOCALAPPDATA`. Make sure both are reserved for testing.

For a new lab, place the optional Inkwell checkout at `../pi-roam-theme` for the themed tests. The plugin itself works without it.

```powershell
Remove-Item Env:PROJECT_FRESH -ErrorAction SilentlyContinue
$env:PROJECT_SECONDARY = "1"
New-Item -ItemType Directory -Force .review/after, .review/live
node scripts/e2e/lab.mjs theme
node scripts/e2e/lab.mjs provider
node scripts/e2e/lab.mjs start
node --input-type=module -e "import {run} from './scripts/e2e/browser.mjs'; await run(async p=>{await p.getByText('Seed provider').click();await p.getByText('faux-1').first().waitFor()})"
node scripts/e2e/lab.mjs stop
node scripts/e2e/lab.mjs hide-seed
node scripts/e2e/lab.mjs project
node scripts/e2e/lab.mjs start
```

For an existing secondary lab, set the same environment variables, install the current project and start the lab. Create one disposable Coding project for the suggested-source row check. Choose the light palette with ID `nightowl` and dark palette Ink in Pi preferences for theme checks.

| Command | Coverage |
| --- | --- |
| `npm run test:e2e` | Project creation, review, queue, permissions and messaging |
| `npm run test:conversation` | Natural lists, inline approval and follow-up routing |
| `npm run test:coordinator` | Delegation, dependencies, summaries and stop confirmation |
| `npm run test:workflows` | Cross-project work and revocation |
| `npm run test:worktrees` | Git worktree isolation and conflict review |
| `npm run test:library` | Memory, file uploads and scheduled delivery |
| `npm run test:background` | Closed tabs, consent and messages |
| `npm run test:session-drafts` | Independent conversation drafts |

Set `PROJECT_FOLDER_E2E=1` for repository checks in the main suite. Set `PROJECT_RESTART=1` only for an isolated coordinator or workflow run. The test restarts the lab. Use a separate disposable lab on port 8918 with `PROJECT_FRESH=1` and its own seeded provider for restart tests. Refresh the isolated test provider with the current lab script before running pendingInput. The history case verifies a report after renaming its worker, eleven more turns and a reload. The pendingInput case checks that a scheduled worker waits for a reply before completion. The large batch case verifies all 32 attachments after reload and checks the downloaded bytes. Both coordinator commands stop and restart that lab. The first checks that a queued task retains its original instructions. The second keeps a tab open and verifies that a pending proposal still requires approval and creates exactly two threads.

```powershell
$env:PROJECT_FRESH = "1"
try {
    npm run test:library -- largeBatch pendingInput longPendingInput
    npm run test:conversation -- instructions history
    npm run test:library -- navigation groups
    npm run test:coordinator -- recovery
    npm run test:coordinator -- reconnect
} finally {
    Remove-Item Env:PROJECT_FRESH
}
```

Choose individual scenarios by passing their names after `--`, for example `npm run test:library -- preferences draft` or `npm run test:controls -- forms`. The optional `sources` scenario in the library suite tests local file and folder selection. Use `npm run test:github` only with GitHub CLI access. It creates a disposable Git checkout and reads a public pull request.

## Visual and keyboard checks

Run `npm run test:components` for menus and tabs. Run `npm run test:controls` for a new Atlas sample, form spacing and navigation. The session draft and layout suites reuse the local Atlas URL or create a sample when missing. The layout suite checks seven widths at 100% and 125% Chrome zoom. `npm run test:visual` is an alias for that suite. To compare stock Pi Roam, run the following in the same secondary lab.

```powershell
node scripts/e2e/lab.mjs off quangthai.theme
try {
    npm run test:layout -- --stock
} finally {
    node scripts/e2e/lab.mjs on quangthai.theme
}
```

Stop the secondary lab with `node scripts/e2e/lab.mjs stop`. Keep screenshots, browser state and reports local. Record live provider results separately from scripted responses.

## Project list benchmark

Use a stopped disposable lab on port 8918 with the sample provider and several existing sample boards. Pass an extracted release directory to the fixture builder. It copies the package to a temporary directory and repeats existing summaries with unique card keys and alternating search labels. These timings cover reload to first card, filtering and clearing across 100, 300 and 500 simulated cards. They do not measure 500 independent server subscriptions. Run on an idle machine and compare multiple passes.

~~~powershell
$env:PROJECT_FRESH = "1"
$fixture = node scripts/e2e/benchmark.mjs fixture $package
if ($LASTEXITCODE) { throw "Cannot prepare fixture" }
try {
  node scripts/e2e/lab.mjs project $fixture
  node scripts/e2e/lab.mjs start
  node scripts/e2e/benchmark.mjs
} finally {
  node scripts/e2e/lab.mjs stop
  node scripts/e2e/lab.mjs project $package
}
~~~

### Responsive geometry

Run `node scripts/e2e/geometry.mjs` with PROJECT_FRESH=1 on an isolated 8918 lab containing sample projects and the deterministic provider. Repeat with Inkwell enabled and disabled. The suite creates a disposable project, checks the picker header and hover alignment, validates creation and settings rows, and measures the note editor before typing, during editing and after clearing at 12 widths. The 844 px case uses a 390 px height. Measure only after the browser has scrolled the editor into view.

### Short panels and validation

With PROJECT_FRESH=1, run `node scripts/e2e/geometry.mjs` and `node scripts/e2e/conversation.mjs approval` on the disposable 8918 lab. Geometry covers open search, keyboard traversal, narrow Scheduled tabs, cross-section validation and editor visibility at heights from 320 to 450 px. Approval checks that the worker draft remains visible on short screens, details return after resizing, and switching views preserves the conversation.
