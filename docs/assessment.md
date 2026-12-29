# CampusCare assessment checklist

This is a planning record. Only mark tests passed after observing them on AWS.

| Task | Suggested words | Evidence to collect |
|---|---:|---|
| Summary and introduction |200|Problem, scope and measured outcome|
| 1 |350|Rendered README diagram, functional requirements, data flow|
| 2 |400|Amplify build and URL, API routes, Lambda configuration, DynamoDB keys|
| 3 |250|Completed test table and numbered evidence|
| 4 |450|Compare the same demand on AWS and hypothetical VMware across all six criteria|
| 5 |300|Alternatives and observed trade-offs for each service|
| 6 |250|Role, table encryption and recovery, log retention, CORS, throttling, CI and deployment history|
| 7 |200|Personal troubleshooting notes, consent, privacy and retention|
| Conclusion |100|Outcome and limitations|

## Task 3 • Live tests

Record the date, commit, region and URL. Capture redacted evidence with matching IDs. Never show access keys, request headers, browser storage, student details or account identifiers.

| ID | Action | Expected | Actual / evidence |
|---|---|---|---|
| T1 | Create B12, Lamp flickers | 201 and Open row in DynamoDB | Pending |
| T2 | Refresh same browser | 200 and same record | Pending |
| T3 | Change to B14 and Resolved | Same ID, updated database fields | Pending |
| T4 | Filter Open then Resolved | Hidden then visible | Pending |
| T5 | Submit spaces | Validation message and no new row | Pending |
| T6 | Open private window | Original report absent | Pending |
| T7 | Delete original and refresh | Row absent in UI and database | Pending |
| T8 | Inspect function logs after requests | Invocations visible without feedback content | Pending |
| T9 | Push a small frontend revision | Amplify deploys matching commit | Pending |

## Submission

Individual Word report via Canvas / Turnitin. Deadline TBC. Use Arial 12, double spacing, numbered pages, title details and final word count. Target 2,500 words ±10%, excluding cover, references, figures, tables and appendices. Include Harvard citations and references, architecture, commented code, deployment screenshots or screencast, testing and software declaration. Confirm permitted AI use, file packaging and tutor access. Keep personal evidence outside Git. Record genuine class participation in weeks 9–14 separately.

For each weekly note record date, class activity, what you personally tried, result, supporting evidence and next step. Do not backdate entries.
