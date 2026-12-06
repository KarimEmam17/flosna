---
description: Run every Flosna reviewer in parallel and merge their reports
---
Run these subagents in parallel, each on the current state of the repository: qa-tester, code-reviewer, privacy-reviewer, ui-reviewer.
When all have finished, merge their findings into one list sorted by severity (bug, risk, nit), remove duplicates, and give each item: what is wrong, where (file:line or screen + style), and the fix.
Do not change code unless I ask. Focus: $ARGUMENTS
