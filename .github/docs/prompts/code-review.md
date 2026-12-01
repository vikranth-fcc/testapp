# X++ Code Review Prompt

Use this prompt for a senior-level review of X++ changes in `FCC_KFASCustomization`. The review gate is in [engineering rules](../standards/engineering.md#code-review-checklist).

## Prompt

```text
Review the following X++ change as a senior D365 Finance & Operations developer.

Change: [code or diff]
Purpose: [requirement / defect link]
Objects touched: [classes, tables, forms, entities]

Check, in this order:

1. Extensibility – extensions only, no overlayering; correct [ExtensionOf] target;
   Chain of Command calls next() exactly once on every path; no reliance on
   internal/private APIs.
2. Correctness – business logic, null and empty handling, cross-company behavior
   (changecompany, DataAreaId), currency and rounding, date/time zones.
3. Data access – no direct SQL; select only the fields needed; firstonly where
   appropriate; set-based operations; indexes that support the where-clauses;
   no queries inside loops.
4. Transactions – ttsbegin/ttscommit balanced and bounded; no external calls or
   user interaction inside a transaction; correct optimistic concurrency.
5. Exceptions – specific exception handling; retry for UpdateConflict and Deadlock;
   no swallowed errors; actionable messages without sensitive data.
6. Security – new menu items, entities, and services covered by privileges;
   no hard-coded user, company, or environment values.
7. Batch – long-running logic uses SysOperation; restartable and idempotent.
8. Standards – naming prefix, labels for all user text, access modifiers, XML docs,
   Best Practice / App Checker clean.
9. Tests – SysTest coverage for success, failure, security, and regression.

Return findings as a table: Severity (Blocker | Major | Minor | Nit) | File/method |
Finding | Why it matters | Fix | Test to add.

State explicitly when no issue is found in a category. End with residual risks.
```

## Severity guide

| Severity | Meaning | Merge? |
|---|---|---|
| Blocker | Data corruption, security hole, overlayering, direct SQL, failing build | No |
| Major | Wrong behavior in a realistic case, a performance problem at production volume | Fix before merge |
| Minor | Maintainability, missing label, incomplete test | Fix or log follow-up |
| Nit | Style | Optional |
