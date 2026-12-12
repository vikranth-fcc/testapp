# Finance Module

## Processes

General ledger, chart of accounts, financial dimensions, journals, allocations, period close, accounts payable, accounts receivable, fixed assets, budgeting, cash and bank management, tax, settlements, and financial reporting.

## Key tables

Representative standard tables include `Ledger`, `MainAccount`, `DimensionAttributeValueCombination`, `GeneralJournalEntry`, `GeneralJournalAccountEntry`, `CustTable`, `VendTable`, `CustTrans`, `VendTrans`, `AssetTable`, `BankAccountTable`, and `BudgetTransactionLine`. Confirm exact usage and custom extensions in metadata.

## Data entities

Use standard entities for customers, vendors, journals, ledger accounts, financial dimensions, fixed assets, bank accounts, invoices, and budget transactions where available. Extend or create entities only when the standard contract cannot meet the requirement.

## Forms

Representative areas include general journals, trial balance, vendor and customer transactions, free-text invoices, purchase and sales invoices, fixed assets, bank reconciliation, budgeting, and financial reports.

## Batch jobs

Period close, settlements, payment proposals, interest and aging, currency revaluation, bank statement processing, allocations, asset depreciation, and budget processes should be scheduled through supported batch patterns.

## Integrations

Banks, payment services, tax providers, payroll, reporting platforms, Dataverse, and external billing are common dependencies. Define reconciliation, acknowledgements, retry, and duplicate handling for each interface.

## Security roles

Use least-privilege duties for general ledger, AP, AR, fixed assets, budgeting, cash and bank, and financial reporting. Apply segregation of duties for vendor maintenance, payment preparation, approval, and posting.

## Extension opportunities

Table and form extensions, posting validation, workflow events, dimension defaults, delegates, Chain of Command, custom financial reports, and Data Entity extensions.

## Common customization patterns

Prefer configuration, workflows, posting profiles, number sequences, financial dimensions, and standard inquiry/reporting before custom code. Avoid replacing posting logic or writing directly to transaction tables.

## In this repository

The [Finance Agent](../finance-agent/overview.md) reads open vendor invoices; since 2026-12-09 (deployed to DEV) the catalogued query also returns net vendor balances (credit, debit, zero), settled vendor invoices, and vendors that exist in several companies ([contract](../finance-agent/tool-contracts.md#runfinancialquery-vendor-ledger-datasets-and-the-not-due-filter)); the [catalogued query](../finance-intelligence/architecture.md#built-so-far) covers payables and receivables (deployed to DEV; not offered to the agent) and, in DEV since 2026-12-03, [purchase invoice review](../finance-agent/priority-agents.md#7-build-step-b-ap-invoice-review-deployed-to-dev) over purchase orders, product receipts, and vendor invoices. Objects: [data model](../data-model.md#1-custom-objects).

General ledger expense comparisons and voucher lines (`GL.Expenses`, `GL.Transactions`, role `FCC_FinLedgerReader`) are **deployed to DEV** (2026-12-11), not tried with the agent ([contract](../finance-agent/tool-contracts.md#runfinancialquery-general-ledger-datasets)). Balances and a trial balance of main accounts (`GL.Balances`, role `FCC_FinLedgerReader`) and fixed asset acquisitions (`FA.Acquisitions`, role `FCC_FinAssetReader`) are deployed to DEV 2026-12-12 ([contract](../finance-agent/tool-contracts.md#runfinancialquery-balances-and-fixed-asset-acquisitions)).

Deployed to DEV 2026-12-10: [finance report datasets](../finance-agent/tester-findings.md) for payables, receivables, and cash and bank (role `FCC_FinBankReader` for bank data).
