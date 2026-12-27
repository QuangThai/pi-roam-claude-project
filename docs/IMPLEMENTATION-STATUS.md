# Implementation checkpoint 0.16.0

0.15.1 extracts conversation rendering and normalizes search and proposal controls. 0.16.0 adds inline approval, review-only natural lists and confirmation for partial destinations. No storage migration is required. See [decisions](DESIGN-DECISIONS-0.16.0.md), [verification](E2E-REPORT.md) and [limits](KNOWN-LIMITATIONS.md). Distribution archives are in dist. The local comparison gallery is under .review/v16.

# Implementation checkpoint 0.15.0

See [release verification](E2E-REPORT.md) and [decisions](DESIGN-DECISIONS-0.15.0.md). The versioned sections below are historical.

# Implementation checkpoint · 0.14.0

The default Pi runs the native control migration alongside Inkwell. Read [audit](UI-COMPONENT-AUDIT.md) for the component inventory, [verification](E2E-REPORT.md) for coverage, and [installation](INSTALLATION.md) for the distribution.

## Implementation checkpoint · 0.13.0

The default Pi runs the reviewed workflow release alongside Inkwell. Both the live three-project test and isolated restart regression passed. See [E2E evidence](E2E-REPORT.md) and [release boundaries](KNOWN-LIMITATIONS.md).

## Implementation checkpoint · 0.12.0

0.12.0 is installed on the default Pi alongside Inkwell. The 25 Node tests, TypeScript, Biome lint and native package validation passed. Live GitHub tests used three public pull requests. The default Pi produced a real coordinator review and refreshed a failing PR while its browser was closed. The sample watch was paused. No GitHub mutation was made. Read E2E-REPORT.md for timing, TESTING.md for the lab flow and INSTALLATION.md for the archive digest.

Version 0.11.0 is installed alongside Inkwell on the default Pi. The packaged worktree and coordinator suites passed on the secondary Pi. A separate live-model batch modified the same README heading concurrently in two retained worktrees. See E2E-REPORT.md for independent Git verification, TESTING.md for reruns and INSTALLATION.md for the package digest. Restart with pi-roam restart --pi default --port 8799 after active work ends if a full reload is needed.

The 0.10.0 release adds opt-in task dispatch, ordered dependencies, worker reporting, named follow-ups, memory and schedule review, scoped stop and repository overview. TypeScript, Biome, package validation and 18 tests passed. Use the commands in TESTING.md for the restart suite. The live check used a separate local clone of pi-roam-theme and the configured GPT-6.3 Astra provider. No recurring task was activated on the default server.

The default Pi is running quangthai.project 0.12.0 alongside quangthai.theme. The package passed TypeScript, Biome, native plugin validation and 25 Node tests. See E2E-REPORT.md for the live Run now and closed-browser timed run. After a source change, build the package again, check the intended plugin directory, run pi-roam apply --pi default and reload the browser. If the server is stopped, use pi-roam start --pi default --port 8799. The background runner requires a valid sign-in.

The native plugin is packaged in dist/pi-roam-project-0.12.0.tgz. The server provisions private sessions in a selected folder or isolated scratch locations under the user's own permissions, binds the folder, restricts messaging tools, stores approved inputs, and submits admitted work after explicit approval. ROUTE suggestions allow reviewed follow-ups to existing workers. Archive and restore preserve board data. The original board and reservation schemas are migrated without auto-running legacy data.

The twenty-five automated tests and the browser suites ran under Node 26.15.1, Chrome and Pi Roam 1.11.0. See [E2E report](E2E-REPORT.md), [feature matrix](FEATURE-PARITY.md) and [limitations](KNOWN-LIMITATIONS.md). The SDK provider supplies scripted responses. A separate live test used GPT-6.3 Astra with a local clone and two workers. A real provider still needs normal user configuration.

## Lab handoff

All labs use explicit directories under LOCALAPPDATA/Pi. project-lab-8126 on 8916 holds the original baseline, project-lab-package-8126 on 8917 holds theme-first and migration fixtures, project-lab-clean-8126 is the earlier stock lab, and project-lab-release030-8126 on 8918 holds the clean 0.5.0 installation. All were stopped after verification. Browser state and isolated Git fixtures stay in their respective local directories. These lab commands target isolated instances. The separately authorized live run installed the plugin on the default Pi.

Use [testing](TESTING.md) for repeatable commands and [installation](INSTALLATION.md) for the archive. The local review gallery is .review/index.html. The data and host grants in the lab are disposable. Do not deploy a lab provider into a real Pi.

## Technical boundaries

Use the resolved root ID for links and PI_WORKSPACE only for lookup. Keep assignment controls and conversations keyed separately. The descending transcript query returns a chronological result window. The delivery baseline belongs to the worker's prior answer. Do not infer success from idle. Avoid the heavy SDK page stand-in test on this Windows workstation. Real host browser tests supersede it for current verification.

Future work includes managing shared repository worktrees, fully unattended recovery during partial batch creation, cost aggregation and provider-specific validation. Keep native session permissions in effect and maintain explicit approval for any new automatic dispatch.

The 0.5.0 clean installation also used port 8919 in project-lab-pristine031-8126. The final report and folder checks are documented under Final 0.5.0 archive. The source directory is not a Git checkout. Release archives remain in dist/.

The final packaged reading fix passed the 200 px transcript and independent draft regression test. SHA-256 is recorded in INSTALLATION.md. Gallery generation and local viewer checks passed.

0.5.0 adds reviewed project messages, paired approvals, proposal handoff and controlled context import. Live tests used two new coordinators and synthetic data. See the release boundaries for existing sessions.

The 0.6.0 package adds separately authorized repository browsing and thread lifecycle controls. Testing used an isolated Git clone and a disposable worker on the default Pi. The package keeps the tested visual baseline while the checkout contains concurrent toolbar and sidebar edits.

0.7.0 adds natural language actions to the native coordinator chat. See the 0.7.0 live run in E2E-REPORT.md.

0.8.0 runs chat actions and collects replies on the server after an authenticated coordinator visit. Live checks verified two server delivery timestamps while the source tab was closed.
