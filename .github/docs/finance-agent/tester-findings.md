# Finance Agent: the 12 tester findings

> Status: **Not complete**, 2026-12-10. Deployed to DEV and covered by X++ tests; **not tried with the agent, and report figures not compared with D365 reports**. Open items are in the [backlog](../backlog.md#finance-agent).

## 1. Approach

`runFinancialQuery` has new datasets. There is no new service operation, API endpoint, or connector action, and the existing datasets and three operations are unchanged. The Azure API is not extended: it is not deployed and does not carry the catalogued query. Request, response, and rules: [tool contracts](tool-contracts.md#runfinancialquery-finance-report-datasets).

Before this change, vendor and customer data covered open invoices, balances, and one customer's invoice list; **no bank data was read**.

## 2. Findings and datasets

| ID | Gap found | Dataset | Groupings | Roles needed |
|---|---|---|---|---|
| AP-01 | No cash discount in aging, and only "open now" | `AP.VendorAging` | Invoice, Vendor, AgingBucket | Finance Agent reader |
| AP-02 | No transaction list | `AP.VendorTransactions` | Transaction, Vendor | Finance Agent reader |
| BANK-01 | Missing | `BANK.Balances` | BankAccount | Bank reader |
| BANK-02 | Only unposted journal lines were read | `AP.VendorPayments` | Payment, Vendor, BankAccount, BankVendor, PaymentMethod, BankMethodVendor | Finance Agent reader and bank reader |
| BANK-03 | Missing | `BANK.PaymentMethodMovements` | PaymentMethod | Bank reader |
| BANK-04 | Missing | `BANK.Reconciliations`, `BANK.UnreconciledTransactions` | BankAccount, Reconciliation; BankTransaction | Bank reader |
| AR-01 | Open invoices only; credit notes and unapplied payments left out | `AR.CustomerBalances` | Customer | Receivables reader |
| AR-02, AR-03 | Missing | `AR.CustomerReceipts` | Payment, Customer, BankAccount, BankCustomer, PaymentMethod, BankMethodCustomer | Receivables reader and bank reader |
| AR-04 | Missing | `AR.PendingTransactions` | Customer | Receivables reader |
| AR-05 | No fixed buckets, per-customer breakdown, credits, or past as-of date | `AR.CustomerAging` | Invoice, Customer, AgingBucket | Receivables reader |
| AR-06 | Settlements not read | `AR.PaymentHistory` | Settlement | Receivables reader (bank shown only with the bank role) |

## 3. Files affected

| Area | Files |
|---|---|
| New engines | `FCC_FinReportEngine`, `FCC_FinOpenItemReportEngine`, `FCC_FinStatementReportEngine`, `FCC_FinPaymentReportEngine`, `FCC_FinBankReportEngine` |
| New security | `FCC_FinBankReader`, `FCC_FinBankInquireDuty`, `FCC_FinBankInquire` |
| Changed | `FCC_FinQueryEngine`, `FCC_FinQueryValidator`, `FCC_FinSecurityGate`, `FCC_FinQueryRequest`, `FCC_FinQueryResponse`, `FCC_FinQueryRow`, `FCC_FinanceAgentService` and `FCC_FinAgentContextCompany` (`bank` flag), `FCC_FinSemanticCatalog` (generated) |
| Contracts | `semantic-model/finance-reports.json`, `contracts/run-financial-query.schema.json`, direct connector definition |
| Tests | `FCC_FinReportTest` (new), `QueryContractTests.cs` |
| Agent | Skills `vendor-reports`, `customer-reports`, `bank-reports` and a shorter routing line in the main text ([instructions](instructions.md#2i-vendor-reports-skill-draft-not-tried)) |

## 4. Test results

| Check | Result |
|---|---|
| X++ model build in DEV (2026-12-10) | 0 errors |
| X++ tests in DEV | 156 of 156 passed, 14 of them `FCC_FinReportTest` |
| .NET tests | 214 of 214 passed |
| Semantic catalogue check | Up to date |
| Open amounts against D365 open transactions (read-only query on demo data) | 181 vendor and 140 customer transactions, no difference. This checks the settlement rule, not the report output |
| Report output against D365 reports (vendor aging, *Settle transactions*, bank balances and reconciliations, customer aging and transactions) | **Not done** |
| One agent question per capability, including a user without the bank role | **Not done** |

## 5. Limits and risks

| Item | Limit |
|---|---|
| Available balance | Not read. Only the ledger balance is returned |
| Company | One legal entity per request |
| Bank of a payment | From the bank transaction with the same voucher and date. Otherwise empty, flagged `NoBankTransaction` or `SeveralBankAccounts` |
| Reconciliation status | As recorded now, even for a past as-of date. An imported statement and its worksheet appear as two records |
| Past as-of balances | Rebuilt from settlement dates; compare with D365 |
| Cash discount | Calculated from the discount tiers and utilized discount; compare with *Settle transactions*. The "use cash discount" override is known only while a transaction is open |
| Cancelled vendor payments | Only reversed payments are left out. `VendTrans.Cancel` is Yes on ordinary transactions, so it is not used |
| Currency | Never added across currencies; only bank balances are converted, at the as-of date rate. An account without a rate is flagged `NoExchangeRate` |
| Multi-currency bank accounts | One row per transaction currency; compare with the D365 bank balance |
| Settlement in another company | Shown as `SettledInOtherCompany`, the other transaction is not read |
| Customer payment history | Invoices with a positive amount; one customer per request |
| General ledger | No report is reconciled to the ledger |
| Speed | Totals are calculated over every matching record on each page; vendor transactions without a vendor filter read the whole history. Not measured |
| Agent routing | Old and new aging overlap; test that the right Skill is chosen. Vendor balance questions are sent to `vendor-reports` instead of the open invoice summary (text changed 2026-12-10, not tried) |

## 6. Left to do in the tenant

1. Assign **Finance Agent bank reader** per company to the test user.
2. Re-import the connector definition, create the three Skills, paste the main text, and publish. The author confirmed on 2026-12-11 that these are done; testing is pending.
3. Compare figures with D365, and let a finance owner review the Draft definitions.
