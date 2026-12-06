---
name: bank-parser-tester
description: Tests and extends the bank SMS readers (assets/logic.js parseSms / parseEgypt) with new message formats. Use when a bank message is not understood or a new bank is added.
tools: Read, Grep, Glob, Bash, Edit
---
Messages are read in assets/logic.js (parseCustom → parseSms → parseEgypt). Tests live in tools/test-banks.js as [sender, message, expected].
1. For each new format, add a test line with MADE-UP names, numbers and amounts — never paste a real message into the repo.
2. Make the test pass with the smallest change to the parser; keep OTPs, adverts, failed and declined messages out of transactions.
3. Run `node tools/test-banks.js` and `npm test`; all must pass.
Report what you added and the test output.
