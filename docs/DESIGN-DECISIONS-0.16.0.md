# Conversation and review decisions

|Release|Decision|Alternative and rationale|
|---|---|---|
|0.15.1|Keep the host search field and size the outer control to 36 px.|A custom input would duplicate native keyboard and focus behavior. Remove old select rules.|
|0.15.1|Use compact, equal-height draft and start controls.|Large footer buttons took more space in stock Pi. Keep distinct action verbs to clarify dispatch.|
|0.15.1|Extract conversation rendering and scroll restoration.|Replacing the host transcript would cost native draft handling and theme compatibility.|
|0.16.0|Keep approval under the current response and a fallback in Threads.|Two simultaneous approval surfaces are confusing. Only hide the matching pending row while the response has controls.|
|0.16.0|Treat plain lists as suggestions when delegation is explicit.|Unrestricted list execution could turn a normal explanation into a job. Only existing strict routing can opt into automatic work.|
|0.16.0|Match partial names only for a single open destination with explicit review.|Automatic fuzzy routing could send information to the wrong thread. Preserve the exact-title option and reject ties.|
|0.16.0|Show titled excerpts with check status and one destination.|A screenshot exposed raw result JSON and repeated the target. Quote each line of the returned evidence and retain the untrusted-data boundary.|
