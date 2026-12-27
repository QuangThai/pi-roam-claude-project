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

The check command runs TypeScript and the Pi Roam plugin checker. On Windows the checker uses a temporary junction. The page test uses SDK stand-ins. Use the browser tests to verify the installed plugin.

## Isolated browser tests on Windows

Install Chrome. The lab uses the SDK test provider and creates disposable projects, files and sessions. Never install the test provider on a personal Pi. The commands below target port 8917 and the folder `Pi/project-lab-package-8126` under `LOCALAPPDATA`. Make sure both are reserved for testing.

For a new lab, place the optional Inkwell checkout at `../pi-roam-theme` for the themed tests. The plugin itself works without it.

```powershell
Remove-Item Env:PROJECT_FRESH -ErrorAction SilentlyContinue
$env:PROJECT_SECONDARY = "1"
New-Item -ItemType Directory -Force .review/after, .review/live
node scripts/lab.mjs theme
node scripts/lab.mjs provider
node scripts/lab.mjs start
node --input-type=module -e "import {run} from './scripts/browser.mjs'; await run(async p=>{await p.getByText('Seed provider').click();await p.getByText('faux-1').first().waitFor()})"
node scripts/lab.mjs stop
node scripts/lab.mjs hide-seed
node scripts/lab.mjs project
node scripts/lab.mjs start
```

For an existing secondary lab, set the same environment variables, install the current project and start the lab. Choose the light palette with ID `nightowl` and dark palette Ink in Pi preferences for theme checks.

| Command | Coverage |
| --- | --- |
| `npm run test:e2e` | Project creation, review, queue, permissions and messaging |
| `npm run test:conversation` | Natural lists, inline approval and follow-up routing |
| `npm run test:coordinator` | Delegation, dependencies, summaries and stop confirmation |
| `npm run test:workflows` | Cross-project work and revocation |
| `npm run test:worktrees` | Git worktree isolation and conflict review |
| `node scripts/v9-e2e.mjs` | Memory, file uploads and scheduled delivery |

Set `PROJECT_FOLDER_E2E=1` for repository checks in the main suite. Set `PROJECT_RESTART=1` only for a standalone recovery run, since it restarts the lab.

## Visual and keyboard checks

Run `node scripts/choices-e2e.mjs` before `npm run test:components`. Run `npm run test:controls` to seed the Atlas sample before `npm run test:session-drafts` and `npm run test:layout`. The layout suite checks seven widths at 100% and 125% Chrome zoom. To compare stock Pi Roam, run the following in the same secondary lab.

```powershell
node scripts/lab.mjs off quangthai.theme
try {
    node scripts/v16-layout.mjs stock
} finally {
    node scripts/lab.mjs on quangthai.theme
}
```

Stop the secondary lab with `node scripts/lab.mjs stop`. Keep screenshots, browser state and reports local. Record live provider results separately from scripted responses.
