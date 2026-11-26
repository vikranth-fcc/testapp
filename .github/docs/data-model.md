# Data Model

> Status: **Draft**, 2026-11-26. The model `FCC_KFASCustomization` has **no custom tables, fields, enums, or data entities**. This document covers the standard D365 data the Finance Agent reads and how it maps to the tool contracts. The source entity has **not yet been confirmed** in the target environment (see section 4).

## 1. Custom objects

| Type | Objects |
|---|---|
| Tables / table extensions | None |
| Data entities / entity extensions | None |
| Enums / EDTs | None |

Add each new object here with its purpose, key, and legal-entity behavior (`SaveDataPerCompany`).

## 2. Standard D365 sources for the Finance Agent

| Table | Role | Key fields used |
|---|---|---|
| `VendTable` | Vendor master | `AccountNum`, `Party`, `DataAreaId` |
| `DirPartyTable` | Vendor name | `Name` (via `VendTable.Party`) |
| `VendTrans` | Posted vendor transactions | `RecId`, `AccountNum`, `Invoice`, `TransDate`, `DueDate`, `CurrencyCode`, `AmountCur`, `SettleAmountCur`, `TransType`, `DataAreaId` |
| `VendTransOpen` | Open (unsettled) portion of each vendor transaction | `RefRecId` → `VendTrans.RecId`, `AmountCur`, `DueDate`, `DataAreaId` |

D365 stores vendor invoices as **negative** amounts, because they are credits to the vendor. Credit notes and payments are positive.

## 3. Contract mapping

### 3.1 `getOverdueVendorInvoices` → items

| Contract field | Source | Transformation |
|---|---|---|
| `vendorAccount` | `VendTrans.AccountNum` | none |
| `vendorName` | `DirPartyTable.Name` | via `VendTable.Party` |
| `invoiceNumber` | `VendTrans.Invoice` | none |
| `invoiceDate` | `VendTrans.TransDate` | ISO date |
| `dueDate` | `VendTransOpen.DueDate` | ISO date. The open-line due date takes priority over `VendTrans.DueDate` |
| `currencyCode` | `VendTrans.CurrencyCode` | none |
| `outstandingAmount` | `VendTransOpen.AmountCur` | `-1 ×` (made positive) |
| `status` | — | constant `"Open"` (only open lines are returned) |

**Filters:** `DataAreaId = dataAreaId`, `TransType = Invoice` (**Author review:** whether to include credit notes), `DueDate < asOfDate`, outstanding amount ≥ `minimumOutstandingAmount`, `CurrencyCode = currencyCode`, and optionally `AccountNum = vendorAccount`.

### 3.2 `summarizeVendorBalances` → items

| Contract field | Derivation |
|---|---|
| `vendorAccount`, `vendorName`, `currencyCode` | Group keys |
| `outstandingAmount` | Σ outstanding amount of open lines for the vendor as of `asOfDate` |
| `invoiceCount` | Count of open invoice lines |
| `rank` | 1 = highest `outstandingAmount`. Ties are ordered by `vendorAccount` |

**Author review:** does "balance" include lines that are open but not yet due? The contract name suggests it does. The milestone scenario sums overdue lines only.

## 4. Gaps and decisions

| # | Question | Options | Owner |
|---|---|---|---|
| D-1 | Which OData entity exposes open vendor transactions with due dates in this environment? | (a) A standard entity, if one is found in the environment's `$metadata`. (b) A new read-only custom entity in `FCC_KFASCustomization` that joins `VendTransOpen`, `VendTrans`, `VendTable`, and `DirPartyTable` | X++ developer / solution architect |
| D-2 | Are credit notes included and netted? | Include and net / exclude | Finance owner |
| D-3 | Multi-currency totals | Per transaction currency (contract default) / converted to accounting currency | Finance owner |
| D-4 | Is "as-of" the current open state, or a reconstruction of open state at a past date? | Current open lines only (simpler) / reconstruction from settlements | Finance owner + architect |

D-4 matters: `VendTransOpen` only shows what is open **now**. A past `asOfDate` therefore cannot reproduce historical open balances unless settlements are taken into account.

## 5. Data classification

| Data | Classification | Handling |
|---|---|---|
| Vendor account, name | Business confidential | Return only to authorized users |
| Invoice amounts, due dates | Financial confidential | No logging of values. Use masked data outside production |
| Vendor bank / payment details | Restricted | **Never** returned by any tool |

## Revision history

| Date | Change |
|---|---|
| 2026-11-26 | First draft. |
