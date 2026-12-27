# Pi Roam Project UI component audit

## 0.14.0 follow-up

The inventory below documents the pre-migration baseline. The release now uses Pi Menu and Popover, Elanor Modal, Tabs, Button, IconButton, Tooltip, Search, Input, TextArea, Switch, Checkbox and Meter. The project library no longer queries other dialogs to coordinate location picking. Native inputs remain for number, file, and local date-time entry. The remaining plain buttons are a thread row and two repository result templates. The project icon palette and source selection workflow retain project-specific layout and keyboard behavior. Numeric progress and disclosure elements remain semantic HTML. The theme is optional.


Reviewed the eight shipped TSX files in the 0.13.0 checkout and board.css against the local Pi Roam 1.11.0 and Elanor 0.3.0 packages. The initial comparison matched the default installation. Concurrent edits to web.tsx, autonomy.tsx and board.css appeared during the review. A second count confirmed the same inventory. The live checks refer to the installed build. Counts are source locations, including conditional and repeated templates. They do not measure rendered instances or defects. The inventory uses the package file list and cross-checks opening-tag totals against esbuild's JSX transform. It excludes samples, scripts, tests and controls rendered inside host components.

## Findings in priority order

| Priority | Surface and evidence | Recommended treatment |
| --- | --- | --- |
| High | Project actions in [web.tsx](../web.tsx#L1676) opens a section of ordinary buttons. View options at [2647](../web.tsx#L2647) uses details and nested buttons. On the default Pi, ArrowDown after a pointer open kept focus on each trigger. Escape closed View options. | Use Pi Menu with usePopup for action menus, including checked items and submenus. Use Popover for panels containing a form. Test first-item focus, arrow navigation, Escape, outside click and focus restoration. |
| High | Similar custom menus exist in the project library sort and item actions (rail.tsx 1229, 1433), New tab and thread actions (web.tsx 1981, 2303), document actions (web.tsx 3889, 3983), and file and folder actions (modules.tsx 865, 1068). | Reuse the same menu pattern. Keep file previews and multi-control panels distinct from menus. Verify long names, edge placement and touch targets on narrow screens. |
| High | [Overview](../web.tsx#L1912) switches Threads and Context using pressed buttons. Memory and Scheduled tasks can become an additional tab. The custom header has no tablist, tab or tabpanel roles. | Follow the Coding session strip's Tabs implementation. Keep Add, expand and close outside the tab group. Preserve drafts, worker selection and mounting behavior. Test arrows, Home, End and mobile overlay dismissal. |
| High, migrate separately | [Project library](../src/ui/rail.tsx#L1618) and [Settings](../web.tsx#L3000) use native dialogs. Settings cycles Tab manually. [Location handoff](../src/ui/rail.tsx#L859) closes the library dialog, watches the page for another dialog containing a combobox and uses a 1.8 s fallback. This is a maintenance risk. No lost draft was established. | Evaluate Pi sheet or Modal ownership of focus. Verify nested folder picker, cancellation, Escape, retained form data and return focus before replacing either dialog. |
| Medium | Notifications uses checkboxes drawn as switches (web.tsx 3271, 3281 and board.css 2722). The same pattern appears in Memory (modules.tsx 49, 66) and automation (autonomy.tsx 36). On the default Pi the notification toggles expose checkbox semantics. | Use Switch for on/off preferences. Preserve Checkbox for selections, consent and task completion. Keep save timing and disabled states unchanged. |
| Medium | Search fields include projects, icons and sources (rail.tsx 473, 1158, 1982), threads, documents, folders and repository search (web.tsx 2626, 4041, 4430, 5012), and memory (modules.tsx 100). | Use Search. Use Input and TextArea for ordinary fields. Preserve clear behavior, validation, limits, IME, and Enter versus multiline input. Keep file and date-time pickers native unless an equivalent host control exists. |
| Medium | Buttons span all seven feature files. [Workflow actions](../src/ui/workflow-panel.tsx#L166), thread tools and project forms use local rules. The [base stylesheet](../src/ui/board.css#L10) styles arbitrary nested buttons. The workflow rules already need a dropdown exception. | Start with Button, IconButton and Tooltip on command bars and confirmations. Scope legacy styles before migration. Preserve composite rows that have intentional row-level interaction and test hover, disabled, busy and focus-visible states. |
| Lower | 25 details blocks include both genuine disclosures and command menus. There are 13 inline SVG sites and three native progress elements. Task progress and upload progress represent different operations. | Keep semantic disclosures and progress when appropriate. Prefer existing Pi icons for exact matches. Review Meter for storage utilization only. Avoid replacing basic links, forms and native file inputs just to reduce a count. |

## Already using host components

All eleven selection controls route through [Choice](../src/ui/choice.tsx) with Elanor Dropdown and Pi usePopup. No select or option tags remain in shipped TSX. Other integrations include SessionFrame, ModelPicker, LocationPicker, ErrorLine and Pi icons. Project-specific icon selection is still a custom popup (rail.tsx 418). Native conversation styling has overrides in board.css 1223–1256 and 1686–1692. Recheck them on host upgrades.

## Local references

- Pi Roam plugins/coding/rail-menu.tsx 494–545 and rail-icon-button.tsx 22 for menu and toolbar conventions.
- Pi Roam plugins/coding/session-strip.tsx 18 for tabs. plugins/things/rows.tsx 186–268, 401–436 and 703–705 for switch, checkbox, dropdown and search.
- Pi Roam plugins/things/sheet-frame.tsx 176–194 for modal ownership. Elanor dist/index.d.ts for available exports.
- Inkwell styles/touches.css 689–720 and 813 for combobox and listbox styling. Matching visual tokens alone does not provide component behavior.

## Source inventory

| File | Buttons | Search | Checkboxes | Text areas | Dialogs | Details | Choice | SVG | Progress |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [web.tsx](../web.tsx) | 143 | 4 | 10 | 11 | 1 | 12 | 8 | 10 | 1 |
| [rail.tsx](../src/ui/rail.tsx) | 44 | 3 | 0 | 1 | 1 | 0 | 0 | 2 | 0 |
| [modules.tsx](../src/ui/modules.tsx) | 34 | 1 | 2 | 3 | 0 | 4 | 1 | 1 | 2 |
| [autonomy.tsx](../src/ui/autonomy.tsx) | 9 | 0 | 1 | 0 | 0 | 2 | 0 | 0 | 0 |
| [review.tsx](../src/ui/review.tsx) | 1 | 0 | 0 | 0 | 0 | 2 | 0 | 0 | 0 |
| [pull-panel.tsx](../src/ui/pull-panel.tsx) | 8 | 0 | 0 | 0 | 0 | 4 | 0 | 0 | 0 |
| [workflow-panel.tsx](../src/ui/workflow-panel.tsx) | 10 | 0 | 0 | 1 | 0 | 1 | 2 | 0 | 0 |
| [choice.tsx](../src/ui/choice.tsx) | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Total | 249 | 8 | 13 | 16 | 2 | 25 | 11 | 13 | 3 |

Additional input sites include 18 plain text, one URL, one number, one local date-time and three file fields.

## Verification scope

This is a review only. The desktop checks covered Project actions, View options and Notifications on the default Pi with Inkwell. Other findings are based on source inspection. No comprehensive keyboard, screen reader, mobile or cross-theme regression was run for this audit. No runtime files or settings were changed.
