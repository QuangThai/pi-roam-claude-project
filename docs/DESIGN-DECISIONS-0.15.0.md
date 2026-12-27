# Design decisions · 2026-12-27 · approved direction

Local research and captures are under .review/audit-015. The following choices were approved for implementation.

|Pass|Question|Alternatives|Proposal and rationale|
|---|---|---|---|
|Discovery|Starting point|Dashboard, six tabs, existing conversation|Keep the host conversation and two Overview tabs. Claude documents this entry point and Pi already implements it.|
|Discovery|Look and feel|New palette, themed fork, inherited host|Keep Pi and Elanor typography, semantic colors, thin dividers, native focus and composer. Inkwell is optional. A review sample can reuse the actual shell.|
|Discovery|Project access|Flat grid, another navigation level, compact list|Keep the current picker for this release. Revisit a list only after testing long names and recent projects. Remove the duplicate create affordance inside empty Threads first.|
|Observation|Thread reply|Two live inputs, a movable shared input, one native session at a time|Switch the active conversation in place with a named return action. Preserve separate session drafts, position and approval ownership. A shared draft risks sending to the wrong party. This gives up simultaneous reading.|
|Observation|Delegation|Always run, mandatory multiline editor, contextual review|Show target and work once when review is needed. Expand only for changes or transfers. Keep existing consent, start preferences and ambiguous-target clarification.|
|Observation|Other projects|Five-mode form, automatic sharing, conversational request|Use a named request and scoped confirmation. Keep revocation discoverable and retain the manual fallback until routing works reliably.|
|Observation|Resources|Two browsers, no browser, one on-demand inspection path|Keep working-folder selection in Context. Separate links from readable files and open the existing browser only on demand. Preserve file scope and permission checks.|
|Observation|Preferences|Six equal categories, merged master switch, progressive disclosure|Group related controls by consequence. Never combine grants. Keep pause and revoke easy to find, defer uncommon tuning.|
|Observation|Memory and schedule|Permanent tabs, settings only, existing plus menu|Keep the plus menu and one memory editor. Show scheduling details on review so cadence, time zone and execution cost are visible.|
|Observation|Artifacts|Repeated lists, Context only, canonical Context plus links|Keep outputs in Context with direct links from the relevant result. Prevent a repeated global list from pushing down pending work.|
|Study|Recipient labels|Two blank inputs, hidden selection, named header and placeholder|Show the selected recipient twice at points of attention. Use fixture letters only for this comparison. Test real names and long names before release.|
|Study|Technical text|Delete, render everything, collapse attributed details|Leave the assignment visible and preserve its original instructions under a disclosure. Attribution must be reliable before shipping.|
|Study|Overview navigation|Keep narrow third tabs, expand a menu, add another rail|Test More as a labeled entry on small screens. Keep Threads and Context visible. Compare settings discovery with the existing gear before adopting it.|
|Study|Search dimensions|Force the suggested 36 px, keep measured 41 px|Use 36 px in the mock and retain native sizing in the product pending focus and touch checks. Do not introduce a special override.|
|Study|Comparison method|Rebuild both versions, change the running plugin, reuse captures|Use installed captures as the baseline and retain the real dark shell for the interactive proposal. Use Preview reply to avoid implying that any request goes to a model.|
|Review|Desktop toolbar|An Overview link on all widths or mobile only|Remove the redundant link when the panel is already visible. Keep return navigation on mobile.|
|Implementation|Worker layout|Unmount coordinator, reuse its session, keep it inactive|Keep the native coordinator mounted and inert while a worker is visible. This preserves drafts and scopes approvals. Desktop retains the thread list.|
|Implementation|Start control|Checkbox plus changing submit label, two explicit actions|Save draft and Start name the consequences. Enter defaults to the first, non-dispatch action. Keep manual multiline input for fallback.|
|Implementation|Historical text|Rewrite messages, hide any keyword, preserve history|Leave recorded messages intact. Only reformat the current exact model suggestion with a reversible disclosure. Keep other text visible.|
|Implementation|Settings shortcuts|Duplicate editors, discard unsaved values, require saving first|Disable outbound shortcuts during edits. Keep the project header gear and existing tabs. Use the established plus menu instead of adding More.|
|Implementation|Automation|Merge permissions, retain all switches on view, fold tuning|Leave scope grants visible. Put automation under one disclosure with the enabled count. Keep background pause visible.|
|Implementation|Visual density|Replace the host search component or retain it|Keep native search and focus behavior. Use 8 px between filter controls and compact proposal buttons.|
