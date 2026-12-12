# Finance Agent: capability status and open decisions

> Status: **Draft**, 2026-12-11. "Implemented" means code exists in this repository. It does not mean deployed or verified in D365; see the last column.

## 1. Status

| # | Capability | Status | Evidence in code | Verification |
|---|---|---|---|---|
| 1 | Identify overdue vendor invoices | **Implemented**, current open items only | `getOverdueVendorInvoices` in `FCC_FinanceAgentService`, the API, both connectors | API and X++ tests pass; deployed to DEV. Author confirms live verification in DEV (2026-11-30); results not captured here |
| 2 | Summarize outstanding balances | **Implemented** as *current open vendor invoice amounts* | `summarizeVendorBalances`, ranked in D365 | Same as above |
| 3 | Analyze expense trends | **Built, deployed to DEV 2026-12-11**: period, month, and department comparisons and voucher lines | `FCC_FinLedgerReportEngine`, `GL.Expenses`, `GL.Transactions`, role `FCC_FinLedgerReader` | X++ tests passed; agent calls succeeded 2026-12-11, figures not checked. E-1 to E-8 are working defaults |
| 4 | Assist with financial reporting | **Partially implemented**: one report, open vendor invoice aging | `summarizeVendorAging` in X++, the API, both connectors | API and X++ tests pass; deployed to DEV. Author confirms live verification in DEV (2026-11-30); results not captured here |
| 5 | Highlight unusual transaction patterns | **Not implemented** | No rule, history query, or threshold | Decisions U-1 to U-7 |

**Added 2026-12-09 (deployed to DEV, X++ tests passed; not offered to the agent yet, not tried):** net vendor balances (credit, debit, zero), vendors in several companies, partly and fully settled vendor invoices, invoices not yet due, and sales orders of a period, through the catalogued query ([contract](tool-contracts.md#runfinancialquery-vendor-ledger-datasets-and-the-not-due-filter)). They answer the eight questions of the 2026-12-09 test round. The statement in section 2 that a figure is "not net payables" holds for the open invoice operations; the vendor balance dataset is the net balance.

**Added 2026-12-10 (deployed to DEV 2026-12-10; X++ tests passed; not offered to the agent until the connector and Skills are updated):** vendor and customer aging, vendor transaction history, vendor payments and customer receipts by bank and method of payment, bank balances, movements, and reconciliations, customer outstanding, pending items, and payment history ([features and limits](tester-findings.md)). Unlike the figures in section 2, these include credits and can be as of a past date. Capabilities 3 and 5 are unchanged.

Financial close status (`getFinancialCloseStatus`) is also deployed to DEV 2026-12-01; tests passed: tasks of the period close workspace, with a Draft definition.

Items in [the tool contracts](tool-contracts.md) that have no schema, such as `getExpenseSummary`, are ideas, not features.

## 2. What the implemented figures mean

- Only **open vendor invoice lines**, as open **now**, in one company and one transaction currency.
- **Not net payables:** credit notes, payments, and prepayments that are not invoices are neither included nor netted.
- **Not historical:** a past as-of date changes what counts as overdue or how many days past due, not what was open then.
- Not reconciled to the general ledger, and not a financial statement.

### Open vendor invoice aging

| Item | Definition |
|---|---|
| Source | `VendTransOpen` joined to `VendTrans`, the same filters as the balances |
| Calculation | Days past due = as-of date − open line due date. Amounts are summed per bucket |
| Buckets | No due date; not due (zero or negative days); one per limit; older than the last limit |
| Limits | Supplied on every request: 1–6 increasing whole numbers from 1 to 3650. **No default** |
| Reported with it | Company, as-of date, currency, source, retrieval time, completeness, calculation basis, totals |
| Reconciliation | Buckets add up to the totals (the API rejects a report that does not). The total equals all open invoice lines for the currency |
| Access | Same role and company check as the other tools |

**Author review:** finance owner to accept this definition before it is relied on.

## 3. General ledger expenses: working defaults

Vendor invoice balances are **not** expenses and must not be used for trends. A trend needs posted ledger amounts for explicit periods.

The author approved these working defaults on 2026-12-10. All are **Draft**: a finance owner can change them.

| ID | Decision | Why it matters | Owner | Working default |
|---|---|---|---|---|
| E-1 | Approved source: general ledger tables through a new service, or a standard entity or financial report | Determines security and reconciliation | Solution architect, finance | General ledger tables, a report engine behind `runFinancialQuery`; no new service operation |
| E-2 | Which main accounts are expense: an explicit account or category list per chart of accounts | The main account **type** alone is not enough where accounts are typed as profit and loss. Names must not be used | Finance owner | Main accounts of type Expense |
| E-3 | Posting layers, and whether opening, closing, and adjustment entries count | Changes totals materially | Finance owner | Current posting layer; opening and closing periods left out |
| E-4 | Accounting or reporting currency, and sign convention | Comparability across periods | Finance owner | Accounting currency; debit positive |
| E-5 | Fiscal calendar and period identifiers; treatment of partial and unclosed periods | Calendar months may not be fiscal periods | Finance owner | The company's fiscal periods; a partial period is flagged |
| E-6 | Comparison baseline: previous period, same period last year, or budget; maximum periods per request | Defines "trend" | Finance owner | Previous period or the same period last year; also two stated windows; at most 366 days each |
| E-7 | Dimension scope allowed in filters and output | Data exposure | Finance, security | Main account and department only |
| E-8 | Separate security role and privilege for ledger data, and the company check | Ledger access is wider than vendor inquiry; the current role must not silently gain it | Security owner | Role **Finance Agent ledger reader** (`FCC_FinLedgerReader`), per company |

Required behavior: explicit periods (at least two) in each request; amounts, differences, and basis per period; a period without data is reported as such, not as zero; a missing or incomplete configuration refuses the request.

## 4. Unusual transaction patterns: decisions needed

| ID | Decision | Notes | Owner |
|---|---|---|---|
| U-1 | Population: vendor invoices, payments, or ledger journals | Each needs its own source | Finance owner |
| U-2 | History source and minimum history | `VendTransOpen` holds only open items, so it cannot provide a baseline; posted history including settled items is needed | Architect, finance |
| U-3 | Indicators, for example same vendor with the same amount and invoice date, repeated external invoice number, amount far from the vendor's history, posting outside working days | Each must be explainable | Finance, audit |
| U-4 | Every threshold and comparison window | No defaults. A missing value disables the indicator and says so | Finance owner |
| U-5 | Known exceptions, such as recurring rent or instalments | Reduces false positives | Finance owner |
| U-6 | Who reviews flags, where outcomes are recorded, retention | Control design | Finance, audit |
| U-7 | Security role, data minimization, and wording | A flag is a **review item**, never a fraud or error conclusion | Security, legal |

Required behavior once decided: each flag names the rule, threshold, baseline, and records that triggered it.

## 5. Other reports

Balances of main accounts and a trial balance of the posted lines are built as data (`GL.Balances`, FIN-12; deployed to DEV 2026-12-12). Profit and loss, balance sheet, cash flow, and other statements are not provided. Use D365 Financial reporting. Adding one needs its definition, source, controls, and security decisions.

## 6. Consultant test cases of 2026-12-10

The functional consultant sent test cases FA-001 to FA-024 (no FA-015). These IDs are the consultant's, not the `FA-xx` requirements of the [functional specification](../functional-specification.md). The verdicts come from the code, the catalogue, and the agent texts. **No answer has been verified.** The author confirmed on 2026-12-11 that the tenant setup is done; agent calls for FA-005, FA-006, FA-009 and one for FA-011 or FA-020 succeeded that day (as Admin). The verdicts and gaps describe what is deployed. Cases marked **Built** are [deployed to DEV, not tried with the agent](tool-contracts.md#runfinancialquery-amounts-comparisons-and-ageing); the general ledger cases are [deployed to DEV 2026-12-11, not tried with the agent](tool-contracts.md#runfinancialquery-general-ledger-datasets). The `USMF` demo data has almost no expense postings after 2023, so "this month" in December 2026 returns no data.

| Verdict | Meaning |
|---|---|
| Data available | A dataset answers the question; the agent answer is not tried |
| Partly | Some of the data is there, but the comparison, ranking, filter, or flag is missing or left to the model |
| Not available | No data source or rule |

| Case | Subject | Verdict | What exists and what is missing | Backlog |
|---|---|---|---|---|
| FA-001 | Unusually high vendor invoices | Not available | No ranking by invoice amount, baseline, or rule. **Built: ranking by amount; still no rule** | FIN-24, FIN-28 |
| FA-002 | Vendor payment increase by month | Partly | `AP.VendorPayments`, one call per month; no comparison or flag. **Built: by month with change** | FIN-25 |
| FA-003 | Duplicate vendor invoices | Data available | `AP.DuplicateInvoices` (same vendor and number; or same amount and close date). One status per request, `Pending` by default. **Built: text checks both statuses** | FIN-27 |
| FA-004 | Unusual customer payments | Partly | `AR.CustomerReceipts`, largest first; no history rule | FIN-28 |
| FA-005 | GL expense increase | Not available | No general ledger data. **Built: month by month by account** | FIN-23 |
| FA-006 | High journal entries by main account | Not available | No general ledger data. **Built: voucher lines, minimum amount** | FIN-23 |
| FA-007 | Unusual bank transactions | Partly | Movements by method of payment, payments, unreconciled transactions; no list of all bank transactions and no rule. **Built: all bank transactions, minimum amount; still no rule** | FIN-24, FIN-28 |
| FA-008 | Unusual posting dates | Not available | No rule | FIN-28 |
| FA-009 | Department expense increase | Not available | No ledger or dimension data. **Built: change by department** | FIN-23 |
| FA-010 | Unusual fixed asset acquisitions | Partly | Acquisitions of a period for one depreciation book, largest first or per asset group (`FA.Acquisitions`): **deployed to DEV 2026-12-12, not tried with the agent**. The deviation check needs the FIN-28 rules; no acquisition is called unusual | FIN-29, FIN-28 |
| FA-011 | Expenses against previous month | Not available | No general ledger data. **Built: current against previous period** | FIN-23 |
| FA-012 | Vendor payments by year | Partly | `AP.VendorPayments`, one call per year; the model joins the results. **Built: compare two periods** | FIN-25 |
| FA-013 | Vendors paid more than usual | Partly | Payments by vendor; "usual" is not defined. **Built: increase by vendor; still no definition of usual** | FIN-25, FIN-28 |
| FA-014 | Customer outstanding increase | Partly | `AR.CustomerBalances` at two dates; the model joins the results. **Built: increase by customer** | FIN-25 |
| FA-016 | Long-pending bank reconciliation | Partly | Unreconciled transactions with dates. No age, oldest-first order, or age filter in the first version. **Built: age, oldest first, age buckets** (deployed). **Minimum age in days: deployed to DEV 2026-12-11, not tried with the agent** | FIN-26 |
| FA-017 | Petty cash expenses | Partly | Voucher lines of a named account are deployed. **Expenses paid from the named account (`PaidFromAccount`): deployed to DEV 2026-12-11, not tried with the agent.** The user states the account (`110180` in `USMF`, whose only petty cash expense postings are in April and May 2019) | FIN-23 |
| FA-018 | Repeated postings to one main account | Not available | No ledger data or rule | FIN-23, FIN-28 |
| FA-019 | Top 10 vendor invoices this month | Not available | No dataset ranks vendor invoices by invoice amount; posted invoices come in record order, without tax. **Built: largest invoices** | FIN-24 |
| FA-020 | Expense accounts that increased | Not available | No general ledger data. **Built: increased accounts** | FIN-23 |
| FA-021 | Unusual transactions today | Not available | No rule | FIN-28 |
| FA-022 | Why vendor payments increased | Partly | Payments of both months; the model explains from them. The main text says expense trends are unavailable, so it may refuse. **Built: change by vendor, text allows it** | FIN-25 |
| FA-023 | Top 5 vendor payment increases | Partly | The model must compare two vendor lists of at most 100 rows each. **Built: largest increases** | FIN-25 |
| FA-024 | Transactions above an amount | Partly | Minimum amount filters open invoice amounts only, not payments or bank. **Clarified by the author, 2026-12-10:** ignore the rupee notation; the threshold is 500,000 (5 lakh) in the currency of the company setup, so USD in `USMF`. The main agent text still reads a rupee amount as INR. **Built: minimum on invoices, payments, bank** | FIN-24 |

### Consultant feedback received

Only FA-016, FA-017, and FA-018 had recorded answers.

| Case | Answer given | Check |
|---|---|---|
| FA-016 | 3,986 unreconciled `USMF` transactions, net -91,314,702.93 USD; oldest of the first 100 dated 2015-12-28, 4,000 days old | **Figures correct** (read-only query on DEV, 2026-12-10). The first 100 rows are all from one of the two bank accounts, so "oldest" was right only because that account sorts first and holds the oldest item |
| FA-017 | Petty cash amounts cannot be read | **Correct** |
| FA-018 | Cannot flag transactions or read main account postings | **Correct** |
