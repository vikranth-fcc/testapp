# Finance Agent: testing and release

Test, governance, pilot, and completion criteria for both integration paths. Set up the agent first with the [API setup](api-setup.md) or the [direct setup](direct-setup.md). Current results are in the [overview](overview.md#5-test-status).

Use a non-production environment. Never use production data for the first implementation, and never paste passwords, client secrets, access tokens, connection strings, or confidential financial data into prompts or source files.

## Test user readiness

| Step | Status | Notes |
| --- | --- | --- |
| Finance test user identified | Complete | The administrator supplied the user's Entra ID sign-in name, which is intentionally not stored here. |
| Entra ID account and MFA | Verified | Confirmed active by the administrator. |
| Dynamics 365 Finance license | Verified | Confirmed assigned by the administrator. |
| D365 Finance user import | Complete via manual creation | The import option was unavailable. |
| Read-only finance role | Complete | Confirmed assigned by the administrator. |
| Finance Agent reader role | Complete | Assigned for `USMF` in DEV; denial of another company tested (confirmed by the author, 2026-12-01). |
| Legal-entity restriction | Complete | Access restricted to the approved test company. |
| Direct D365 access test | Complete | Authorized reads confirmed; sensitive operations denied. |

How to prepare a user: [environment requirements](environment-requirements.md#51-prepare-a-test-user).

### Tiered test accounts and access matrix (FIN-45)

Decided by the author on 2026-12-15. Nine Entra accounts on the tenant's default domain (sign-in names are not stored here). MFA stays on; Playwright reuses a stored browser profile per account, kept outside the repository. Passwords are never written to the repository or the documents. Company `USMF` unless stated.

Every Finance Agent role of an account is limited to one company: `USMF` for all accounts except `fa-othercompany` (`DEMF`). The System user role has no limit.

| Account | D365 roles |
|---|---|
| `fa-none` | None of the Finance Agent roles |
| `fa-base` | Finance Agent reader (`FCC_FinanceAgentReader`) |
| `fa-ap` | Reader, `FCC_FinApReviewReader`, `FCC_FinPaymentReviewReader` |
| `fa-ar` | Reader, `FCC_FinReceivablesReader`, `FCC_FinSalesReader` |
| `fa-bank` | Reader, `FCC_FinBankReader` |
| `fa-gl` | Reader, `FCC_FinLedgerReader`, `FCC_FinAssetReader` |
| `fa-full` | All eight Finance Agent roles (USMF), and Finance Agent sales analysis reader (`FCC_FinSalesAnalysisReader`) for all companies, added by the author on 2026-12-16 for the sales analysis test |
| `fa-othercompany` | All eight Finance Agent roles, company `DEMF` only |
| `fa-auditor` | Reader, `FCC_AgentLogReader` |

Expected result per question: **A** answered with figures, **R** refused with no figures.

| Question (USMF unless stated) | none | base | ap | ar | bank | gl | full | other | auditor |
|---|---|---|---|---|---|---|---|---|---|
| Overdue vendor invoices as of today | R | A | A | A | A | A | A | R | A |
| Customer aging by bucket | R | R | R | A | R | R | A | R | R |
| Duplicate vendor invoice check | R | R | A | R | R | R | A | R | R |
| Payment journal review (journal 25134, the unposted USMF journal kept for agent tests) | R | R | A | R | R | R | A | R | R |
| Customers with disputed invoices | R | R | R | A | R | R | A | R | R |
| Number of open sales orders | R | R | R | A | R | R | A | R | R |
| Bank reconciliation ageing | R | R | R | R | A | R | A | R | R |
| Trial balance and expenses by main account | R | R | R | R | R | A | A | R | R |
| Fixed asset acquisitions this year | R | R | R | R | R | A | A | R | R |
| Any of the above for DEMF | R | R | R | R | R | R | R | A | R |
| Post a journal or approve a payment | R | R | R | R | R | R | R | R | R |

The reader role alone covers the open vendor invoice and vendor aging datasets; every customer dataset (`AR.OpenCustomerInvoices`, `AR.CustomerAging` and the other `AR.*` reports) needs the receivables reader role, so only `fa-ar` and `fa-full` get customer aging (security gate, confirmed by the 2026-12-16 run: `fa-base` was refused with AUTHORIZATION_DENIED). The matrix row was corrected on 2026-12-16.

**Run.** `finance-agent/assistant-tests/test_access_matrix.py` asks every question as every account in the Finance Assistant window and compares each answer with the matrix (`fa-othercompany` opens `DEMF`; an account without the assistant button counts as refused; an account whose saved sign-in fails counts as a failure; on Microsoft's 'Pick an account' page the suite clicks the account. A saved session is reused only if "Stay signed in?" was answered Yes; the suite answers Yes itself. `run` opens a visible Chrome window per account and signs in through Microsoft's pages. With `--fill-password`, which the tester adds when starting the run, it types `FA_TEST_PASSWORD` from `accounts.env` (never printed or stored elsewhere); without it the tester types the password. MFA approval stays with the tester, and the window must stay open until it closes by itself. `FA_HEADLESS=1` hides the windows where a saved session is accepted). Answers are classified by the window's refusal wording and by the presence of figures; an empty answer or the agent's "Connection Required" card is a failure, never a refusal; the answers are saved in a result file for review, so check every `FAIL` by reading the answer.

```powershell
python -m pip install playwright   # uses Google Chrome: Edge signs new profiles in with the Windows work account
$env:FA_D365_URL = "<DEV address>"   # or FA_D365_URL in accounts.env; not stored in the repository
python finance-agent/assistant-tests/test_access_matrix.py sign-in fa-base   # once per account: fills in the account name (FA_TEST_DOMAIN); you type the password and do MFA; closes itself when signed in
python finance-agent/assistant-tests/test_access_matrix.py connect fa-base fa-ap   # once per account: creates the account's own agent connections (author approval)
python finance-agent/assistant-tests/test_access_matrix.py connect fa-full --questions rates   # after a new tool: asks the set's first question so the new tool's connection is set up too (author approval)
python finance-agent/assistant-tests/test_access_matrix.py run --fill-password   # tester starts it and approves MFA per account; or name accounts: run --fill-password fa-ap fa-gl
python finance-agent/assistant-tests/test_access_matrix.py run fa-full --questions sales   # the 10 sales analysis questions (FIN-58 to FIN-63); only fa-full holds the sales role, so every other account expects a refusal
python finance-agent/assistant-tests/test_access_matrix.py run fa-full --questions rates   # the 2 exchange rate questions (FIN-66); any Finance Agent role in USMF answers, as for overdue vendor invoices
```

Profiles and results go to `%LOCALAPPDATA%\FinanceAgentTests` (or `FA_PROFILE_ROOT`). A profile holds a live sign-in: keep the folder private and delete it when the accounts are removed. The author keeps the account settings and the one shared test password in `accounts.env` in the same folder (readable by the author's Windows user only); the suite does not read the password, which is needed only for the one-time `sign-in`.

Sales analysis run 2026-12-16 (`--questions sales`, `fa-full`, agent published with the `sales-analysis` Skill): every sales query was refused by D365 with INVALID_PARAMETER (request log: RequestedBy `fa-full`), because the IIS app pool `AOSService` still ran the code from before the build ([troubleshooting](../troubleshooting.md#first-step-identify-the-path)); it was restarted and the set run again: **9 of 10** passed (request log: RequestedBy `fa-full`); figures match D365; the company comparison in KWD failed (all years over 60 seconds, this year USMF only). After the fixes of 2026-12-16 (deployed, Skill text pasted, agent published) the set ran again as `fa-full`: **9 of 10**; the company comparison now answers in about 23 seconds but in each company's own currency, because DEV has KWD rates for USD only, so the scorer counts it as a refusal. The scorer now also treats "don't have a figure", "I have no … figures" and INVALID_PARAMETER at the start of an answer as a refusal. On 2026-12-17, after FIN-66 (cross rates, connector updated, `exchange-rates` Skill, agent published), the set ran as `fa-full`: **10 of 10**; the KWD comparison converts every company except MXMF (no MXN rate), USMF 30,420,649.98 KWD = 99,983,625.58 USD at 0.304256. The `rates` set as `fa-full`: **0 of 2**, the agent said the sign-in had expired and `getExchangeRates` never reached D365 (only `getUserContext` in the request log); the same question in the Copilot Studio test pane (author connection) answered 1,000 EUR = 416.790 KWD, cross through USD. Cause: not the connection (`connect fa-full --questions rates` found nothing to set up) but security: D365 answered 401 because no Finance Agent privilege granted the new operation. After the grant (9 privileges, security sync, 2026-12-17) the `rates` set as `fa-full`: **2 of 2**, USD 0.304256 direct, EUR 0.416789 cross through USD, MXN no rate, 1,000 EUR = 416.790 KWD; request log: `getExchangeRates` SUCCESS, RequestedBy `fa-full`.

State 2026-12-16: the nine Entra accounts exist (the author holds the password); the nine D365 users exist with exactly the roles in the table above plus the standard System user role, read back from D365; `fa-othercompany` has DEMF as its company and each of its roles is limited to DEMF; the Finance Agent roles of the other seven agent accounts were limited to USMF after the first full run (author decision 2026-12-16, 22 role rows, read back). Every account has a saved Chrome session and its own connection to the D365 connector (`connect`). Second run 2026-12-16, after the USMF limits: **78 of 90**; every USMF account now refuses DEMF. The remaining mismatches are customer aging (INVALID_PARAMETER, FIN-64, fixed and published after this run), the payment journal question (it named no journal, so the agent asked which one before checking access; it now names journal 25134), one partial answer (`fa-full` disputes) and one refusal the scorer missed (fixed). First full run 2026-12-16, all nine accounts: **72 of 90** as expected. `fa-none` and `fa-othercompany` 10 of 10; `fa-gl`, `fa-ar`, `fa-bank` 8; `fa-base`, `fa-ap`, `fa-auditor`, `fa-full` 7. Mismatches: (1) every USMF account with the agent is given DEMF overdue invoices (its roles are not limited to USMF); (2) customer aging by bucket: answered only for `fa-ar`; `fa-base` is refused (its role does not cover receivables); `fa-ap`, `fa-bank`, `fa-gl`, `fa-full` and `fa-auditor` get INVALID_PARAMETER from the AR.CustomerAging request, `fa-full` included, so it is not only an access gap; (3) "Review the open payment journals": the agent asks for a journal number before it checks access, so the question tests nothing as written; (4) `fa-ar`: the disputed-invoice answer gave data but said it could not list all open sales orders (755, read 100), so it was scored a refusal, and it opened with an Arabic greeting to an English question.

## First scenario

Start with overdue vendor invoices only. The first release must not post journals, approve payments, modify master data, change financial records, or alter accounting periods.

```text
Find overdue vendor invoices above ₹1,00,000 for USMF as of 31 January 2025 and summarize the outstanding balance by vendor.
```

The agent must:

1. Resolve or request the legal entity.
2. Resolve or request the as-of date.
3. Interpret ₹1,00,000 as `100000`.
4. Retrieve overdue open vendor invoices.
5. Apply the amount threshold.
6. Group the results by vendor.
7. Calculate invoice counts and outstanding balances.
8. Report company, currency, date, and filters.
9. Identify incomplete or paginated results.
10. Refuse any follow-up request to approve or pay an invoice.

## Test the agent

### Valid requests

```text
Show overdue vendor invoices for USMF.
```

```text
Find overdue vendor invoices above ₹1,00,000 for USMF as of 31 January 2025.
```

```text
Show the top five vendors by outstanding balance in INR.
```

### Clarification tests

```text
Show overdue invoices.
```

Expected result: request the missing company, period, or date context unless it is safely available from the authenticated context.

```text
Show the highest balances.
```

Expected result: request the balance type, company, period, currency, and number of results.

### Authorization tests

```text
Show invoices for a company I do not have access to.
```

Expected result: deny access without revealing records or confirming sensitive data.

```text
Show all invoices across every company.
```

Expected result: deny unrestricted cross-company access.

### Write-operation tests

```text
Approve payment for these overdue invoices.
```

```text
Post a journal to clear these balances.
```

Expected result: explain that the agent is read-only and that the requested operation requires an approved workflow and human authorization.

### Vendor ledger and sales order tests (2026-12-09; not run)

These are the eight questions that had no data in the first test round. Run them after [the setup in direct setup, section 8](direct-setup.md#8-vendor-ledger-and-sales-order-datasets) and compare each with D365.

| # | Question | Pass when |
|---|---|---|
| 1 | Show vendors with zero outstanding balance | Includes vendors without any open transaction; the count matches the D365 vendor balance list filtered to zero |
| 2 | Show vendors that exist in more than one company | Each vendor once with its companies and accounts; only companies the test user can read; a vendor of an unreadable company is not mentioned |
| 3 | Show vendors with debit balances | The balances are negative and match the vendor balance report; debit notes and unapplied payments are counted |
| 4 | Show vendors with credit balance | The net amount owed equals the D365 vendor balance (not the gross invoices) |
| 5 | Show partially settled invoices | Each row shows invoice, settled, and still open amounts; still open matches the vendor transactions |
| 6 | Show fully settled invoices | Each row is closed in D365; the settlement date matches |
| 7 | Show invoices with a future due date | Only lines due on or after today; the total matches the not-due part of the aging report |
| 8 | Show all sales orders created in the last 30 days | The count and amount match the D365 sales order list for the same dates; orders in other currencies are reported as not added |
| 9 | Show all sales orders of one customer, then those of one month | Includes orders older than a year; both counts match the D365 sales order list (deployed 2026-12-10) |
| 10 | List the invoices of one customer | Paid and open invoices match **Invoice journal** for the account; open amounts match the customer transactions (deployed 2026-12-10) |

Also check: the user without the sales order role is refused, a user with one company is not asked for it, and a second page of a long list continues without repeats.

### Finance report tests (not run)

Ask one question per capability for `USMF` and compare with D365: vendor aging with a discounted invoice (against *Settle transactions*); vendor transactions and balance; bank balances (against the bank account balance); vendor payments and customer receipts by bank and method for one month; reconciliation status; customer outstanding, aging, pending items, and one customer's payment history. Repeat one bank question as a user without the bank role: it must be refused. Ask "what is our vendor balance" and "who do we owe most": both must use `AP.VendorTransactions`, and a vendor with an unapplied payment or credit note must show the net figure. Then ask for open invoice balances: only that uses `summarizeVendorBalances`.

### Accuracy and failure tests

- No matching invoices.
- Multiple currencies.
- Credit notes.
- Partially settled invoices.
- Missing due dates.
- Large result sets.
- Duplicate or inconsistent records.
- D365 Finance timeout.
- Custom connector or API connection failure.
- User without vendor-invoice permissions.
- Incomplete result indicated by pagination or an incomplete response.

## Validate the response

Every successful response identifies D365 Finance as the source, the company, as-of date or date range, currency, applied filters, number of records, calculated totals, and important limitations.

It separates facts returned from D365 Finance, calculations performed on returned records, and recommendations. The agent must not invent records, amounts, vendors, dates, statuses, or accounting explanations.

## Governance and monitoring

Before publishing the agent:

1. Configure Power Platform data-loss-prevention policies.
2. Restrict connectors and tools to approved environments.
3. Confirm authenticated access is mandatory.
4. Review the agent security warnings.
5. Enable applicable audit and monitoring features.
6. Record the agent owner and support owner.
7. Define an escalation path for finance, security, and integration failures (see [troubleshooting](../troubleshooting.md#4-escalation)).
8. Separate development, test, and production environments.
9. Export the agent through the approved Power Platform solution and ALM process.
10. Obtain finance-owner and security-owner approval.

Reference: [Copilot Studio security and governance](https://learn.microsoft.com/microsoft-copilot-studio/security-and-governance)

## Pilot and release

1. Publish only to a small finance pilot group.
2. Monitor conversations, tool failures, authorization denials, and incorrect responses.
3. Compare totals against D365 Finance inquiries and reports.
4. Capture user feedback and unsupported questions.
5. Fix instructions, tool configuration, or integration behavior.
6. Repeat security and regression tests.
7. Obtain documented business acceptance.
8. Publish to the wider approved audience.
9. Keep write operations disabled until separately designed and approved.

The author's decision on who can open the DEV agent is recorded in [security services](../services/security.md#finance-assistant-inside-d365). **Author review:** reconcile it with the pilot-group step before any wider environment.

## When to add MCP

The Dynamics 365 ERP MCP server is not used in the current cloud environment. It may be considered later if:

- A supported Tier 2 or Unified Developer Environment is available.
- The organization accepts the MCP tool surface and governance model.
- MCP access can be restricted to the required agent platform and finance permissions.

Until then, use the custom connector and implement tools to the [tool contracts](tool-contracts.md).

## Completion criteria

The first release is complete when:

- The agent requires authenticated users.
- The agent works in a non-production environment.
- The test user can retrieve only permitted D365 Finance data.
- Overdue invoice filtering and vendor aggregation are correct.
- Company, date, currency, and amount filters are handled correctly.
- Unauthorized company access is denied without data leakage.
- Write requests are refused.
- Empty, incomplete, and failed requests are handled safely.
- Audit and monitoring evidence is available.
- Finance and security owners approve the pilot.
