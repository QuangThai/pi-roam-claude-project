# Interface decisions · 0.14.1

| Area | Decision and reason | Other options considered |
| --- | --- | --- |
| Draft | Keep the open form in page memory when the sidebar disappears. Files and unfinished fields stay together. | Cache text in session storage or reopen an empty form. |
| Narrow tabs | Keep full names. Below 386 px of panel width with a third tab, group actions on a second row. Reveal the selected tab if the list still overflows. | Abbreviate labels, use icons only or rely entirely on horizontal scrolling. |
| Icon buttons | Reserve a consistent 32 px target and 16 px glyph for compact controls. | Enlarge every toolbar or reduce padding alone. |
| Search | Let Elanor draw the field and focus ring. | Restyle the outer frame and strip the inner field. |
| Cards | Keep one card surface. Wrap titles so similar project names remain distinguishable. | Single-line ellipsis or smaller type. |
| Action spacing | Separate adjacent actions by 8 px and retain compact inline controls. | Enlarge every button or put secondary actions in menus. |
| Action hierarchy | Use 36 px for form footer actions and 32 px for compact controls. Preserve host composer controls and swatches. | Apply one fixed size to every control. |
| Disabled controls | Keep muted labels legible against the field surface. | Reduce opacity across the entire button. |
| Threads | Use a 12 px outer inset and a separate 16 px leading icon column. Move PR metadata below the title in tight panels. | Keep independent offsets or hide the date. |
| Artifacts | Preserve the start of each title with trailing ellipsis. Expose the complete label on hover, keyboard focus and in the opened thread. | Middle truncation or permanently expanded rows. |
| Thread commands | Use a host menu and a separate rename dialog so keyboard navigation and text entry stay independent. | Inline form within a menu or framed popover buttons. |
| Sidebar | Separate New and Projects by 4 px and align their 16 px icons. Reserve 32 px for Add and 18 px for its glyph. The pin count uses a 15 px icon. | Hover-only actions, a larger rail or a separate create row. |
| Page heading | Use the host sans serif at 22 px. Label Pinned and Archived groups only. | Keep the 28 px serif heading or repeat Projects over the ordinary list. |
| Title bar | Fill the empty shared desktop title slot with Projects and the active name. Yield to Pi when its title appears. The Projects action opens the existing picker. | A second global title-bar replacement, a decorative heading or hiding the host bar. |
| Composer | Leave Pi's composer in charge of the draft. Place one review control on the matching finished answer. Edits happen in the approval form. | A second input, a fixed toolbar or a parallel set of editable suggestion cards. |
| Messages | Use Project actions for Messages and Workflows. Keep the panel near the top and the waiting state on the project trigger. | Modify Pi's attachment menu or keep a permanent footer. |
| Suggested projects | Use symmetric 12 px insets, 40 px minimum height and an 8 px hover radius. Preserve both icons and truncate long names with a title. | Square edge-to-edge rows, multiline rows or hiding the add icon. |
| Repository forms | Stack path and search even on desktop because panel width varies. Use 36 px fields, 32 px controls, 8 px between buttons, 12 px between fields and 16 px before actions. | Fit everything on one line or let flex wrapping choose each row. |
| Density exceptions | Keep Pi's composer, text areas, swatches, list rows, mobile name entry and dialog footers at their native or content-based sizes. Search heights refer to the whole field. | Force every input and button to the same height, including multiline and touch controls. |
