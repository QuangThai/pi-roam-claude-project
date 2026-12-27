# Pi Roam Project 0.14.0 · Visual review

> Release follow-up · These findings describe the pre-fix build. The library lived under the sidebar, which unmounted on resize. The release hosts the draft at page level. See [release verification](E2E-REPORT.md) and [design decisions](DESIGN-DECISIONS-0.14.1.md) for the 0.14.1 outcomes.

Reviewed on 2026-12-27 after removal of the redundant overview underline. This audit makes no changes to the plugin. Screenshots are stored locally in .review/ux-audit.html and contain lab data.

## Reproduced issues

| Priority | Observation | Location and verification target |
| --- | --- | --- |
| High | **New project loses draft on resize.** At 1280 px enter a name without submitting, resize to 390 px and back to 1280 px. The dialog is gone at both sizes. Opening New project again yields an empty name. This concerns an unsaved draft. | [LibraryPage](../src/ui/rail.tsx#L871) owns the form and [local state](../src/ui/rail.tsx#L958). Trace component lifetime across layout changes. Ensure the draft survives the breakpoint and explicit Cancel still clears it. |
| High | **An invisible Close tab action.** Open Scheduled tasks or Memory. At 1101 px the SVG is 16 px wide. At 1100 px and 390 px it is hidden. The 24 × 32 button still takes space beside New tab. Both themes reproduced this at 390 px. | The positional [mobile selector](../src/ui/board.css#L2338) matches [Close tab](../web.tsx#L2043) following the addition of a tablist wrapper. Scope icon hiding to decorative icons. Assert the close glyph has a visible bounding box and closes only the extra tab. |
| High | **Thread and dialog icons collapse.** Inkwell Back to threads and Thread controls show 10 × 16 px SVG boxes at 1280 px and 6 × 16 at 390 px. The visible glyphs are even smaller. Projects and New project have an affected close button. Stock Pi also reproduced the compression. | [Button padding](../src/ui/board.css#L400) consumes 18 px of a 24–28 px button. The [toolbar exception](../src/ui/board.css#L4188) omits the worker header and library close action. Test normal, report and details states. |
| Medium | **The selected Scheduled tab is clipped.** Its tablist overflows by 51 px at 320, 10 px at 1100 and 12 px at 1101. At 390 the label fits. | [Tab list](../src/ui/board.css#L3981) scrolls horizontally with no scrollbar. Reveal the selected tab on activation and resize, without covering the close action. |
| Medium | **Project search has two outlines.** The project library draws an outer field with a second inset search field. The top and bottom edges are 4 px apart in the desktop sample. Both themes exhibit this. | [Search wrapper](../src/ui/rail.tsx#L1135) and [its CSS](../src/ui/board.css#L2892) duplicate Elanor Search chrome. Retain a single field boundary, visible keyboard focus and a working clear action. |
| Medium | **Context actions are unusually compact.** At 390 px the pinned document, Unpin, Unlink, Unlink folder and Manage in project settings controls measure 20 px high. At 1280 px the actual gap between Review proposals and Project messages is 2 px. | [Pinned actions](../src/ui/board.css#L1689), [folder controls](../web.tsx#L2345) and [activity bar](../src/ui/board.css#L493). Check rendered hit areas and margins in both themes before changing control density. |

## Mobile follow-up

Opening Projects from the mobile sidebar confirmed a horizontal overflow of **26 px** at 320 px in light mode. The dialog had a 325 px scroll width and a 299 px client width. Long sample titles ran through the card edge and into the overflow menu area. At 390 px in dark mode both widths were 365 px. Search, New project, the icon palette and the context picker opened at both widths with no horizontal dialog overflow. These checks used direct mobile entry, separate from the draft-loss reproduction. Local captures are under .review/live/resume-*.png.

## Visual decisions to review

The project grid places a framed button inside each card. Long sample names extend toward the overflow menu at 390 px. Check truncation and preserve access to the complete title. In light mode the disabled Create project and Approve schedule labels are very faint. Evaluate their disabled styling separately from enabled controls. At 320 px the Project messages launcher wraps onto a second row. It remains reachable. These observations do not establish a blocked interaction.

## Coverage and limits

The current board CSS and UI source matched the default installation. Chrome exercised a disposable Pi Roam lab with existing sample projects, Inkwell dark at 1280 and 390, Inkwell light at 1440 and 320, and targeted 1100/1101 breakpoint tests. Targeted stock-theme checks covered tabs, project search and compressed icons. The lab theme was restored and the secondary server stopped. No real project or setting was edited.

The walkthrough covered the project library, creation, icons and sources, coordinator, messages and a two-task workflow draft, Threads, filters, new thread, worker header, controls and details, Context, document search and menus, Memory, schedules, all six Settings sections and long-form scrolling. The library was also opened using the mobile sidebar at 390 px. A resize that unmounted the library was tested separately from direct mobile navigation.

Measurements were compared with actual screenshots. Rectangles of hidden details, overlapping menus and content beneath sticky footers were excluded from the defect list without visible evidence. No recurrence of the original overview underline was found. This is a browser-based visual review, not a physical-device or screen-reader certification. It excludes external login, live GitHub failure and permission escalation flows. The precise draft-loss mechanism remains to be traced.
