# Finance Agent: capability status and open decisions

> Status: **Draft**, 2026-12-10. "Implemented" means code exists in this repository. It does not mean deployed or verified in D365; see the last column.

## 1. Status

| # | Capability | Status | Evidence in code | Verification |
|---|---|---|---|---|
| 1 | Identify overdue vendor invoices | **Implemented**, current open items only | `getOverdueVendorInvoices` in `FCC_FinanceAgentService`, the API, both connectors | API and X++ tests pass; deployed to DEV. Author confirms live verification in DEV (2026-11-30); results not captured here |
| 2 | Summarize outstanding balances | **Implemented** as *current open vendor invoice amounts* | `summarizeVendorBalances`, ranked in D365 | Same as above |
| 3 | Analyze expense trends | **Not implemented** | No tool, query, security object, or approved source | Decisions E-1 to E-8 |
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

## 3. Expense trends: decisions needed

Vendor invoice balances are **not** expenses and must not be used for trends. A trend needs posted ledger amounts for explicit periods.

| ID | Decision | Why it matters | Owner |
|---|---|---|---|
| E-1 | Approved source: general ledger tables through a new service, or a standard entity or financial report | Determines security and reconciliation | Solution architect, finance |
| E-2 | Which main accounts are expense: an explicit account or category list per chart of accounts | The main account **type** alone is not enough where accounts are typed as profit and loss. Names must not be used | Finance owner |
| E-3 | Posting layers, and whether opening, closing, and adjustment entries count | Changes totals materially | Finance owner |
| E-4 | Accounting or reporting currency, and sign convention | Comparability across periods | Finance owner |
| E-5 | Fiscal calendar and period identifiers; treatment of partial and unclosed periods | Calendar months may not be fiscal periods | Finance owner |
| E-6 | Comparison baseline: previous period, same period last year, or budget; maximum periods per request | Defines "trend" | Finance owner |
| E-7 | Dimension scope allowed in filters and output | Data exposure | Finance, security |
| E-8 | Separate security role and privilege for ledger data, and the company check | Ledger access is wider than vendor inquiry; the current role must not silently gain it | Security owner |

Required behavior once decided: explicit periods (at least two) in each request; amounts, differences, and basis per period; a period without data is reported as such, not as zero; a missing or incomplete configuration refuses the request.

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

Trial balance, profit and loss, balance sheet, cash flow, and other statements are not provided. Use D365 Financial reporting. Adding one needs its definition, source, controls, and security decisions.
