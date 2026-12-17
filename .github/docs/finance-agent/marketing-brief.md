# Finance Agent: marketing brief

> Status: **Draft**, 2026-12-16. Written for digital marketing. It states what may be said about the Finance Agent today and what may not. The agent runs in a development environment only and is **not released**; nothing here may be published until the author and the finance and security owners approve the wording (backlog FIN-47). Technical detail for presenters: [demo guide](demo-guide.md).

**Contents:** [Positioning](#1-positioning) · [Audience](#2-audience) · [Key messages](#3-key-messages) · [Claims](#4-claims-you-may-and-may-not-make) · [Feature copy](#5-feature-copy) · [Example questions](#6-example-questions-for-posts-and-demos) · [FAQ](#7-faq) · [Assets](#8-assets) · [Before publishing](#9-before-publishing)

## 1. Positioning

**One line:** Ask your finance system a question in plain language and get a clear answer, with the figures taken from Dynamics 365 Finance.

**Short description (about 40 words):** The Finance Agent is a read-only assistant for Dynamics 365 Finance. Finance teams ask about invoices, balances, aging, bank, ledger and fixed assets in everyday words, in their own language, and get a summary, a table, and the source of every figure.

**What it is not:** a replacement for Dynamics 365 Finance, an auto-approval or payment tool, or an auditor. It reads data and explains it.

## 2. Audience

| Audience | What they care about | Lead with |
|---|---|---|
| Finance managers and controllers | Speed to an answer, trust in the figures | Real figures from Dynamics 365, sources shown |
| AP and AR teams | Fewer manual reports and exports | Overdue, aging, collections, reconciliation questions in one chat |
| IT and security leaders | Control and audit | Read only, the user's own permissions, request log |
| Executives | Adoption and risk | Governed by design; starts in a test environment |

## 3. Key messages

1. **Ask, don't hunt.** Questions in everyday words replace searching through pages and exporting reports.
2. **Figures you can trace.** D365 finds, totals, ranks and compares the data. Each answer shows the company, date, currency, source and record count, and links to the standard D365 page.
3. **Safe by design.** It only reads. It cannot post, approve or pay. Each person sees only the companies and data their D365 roles allow.
4. **Speaks your language.** It answers in the user's language, including Arabic.
5. **From answer to file.** A report can be saved as PDF, Excel, Word or CSV with the company logo, in the user's own OneDrive.
6. **Careful with judgement.** It never calls a transaction fraud or a customer a bad payer; it shows items to check against rules the user states.

## 4. Claims you may and may not make

| You may say | You may not say |
|---|---|
| Read-only assistant for Dynamics 365 Finance | "Automates payments", "approves invoices", "replaces your accountants" |
| Answers from your own D365 data, with the source shown | "Always accurate", "100% correct" (figures are being compared with D365 reports; definitions are draft) |
| Each user sees only their permitted data | "Fully secure", "compliant with [any standard]" (no certification claimed) |
| Available in the user's language, including Arabic | A list of all supported languages (not confirmed) |
| Currently in development and testing | "Available now", "in production", customer names, or customer results (none exist) |
| Flags items to check using the user's own criteria | "Detects fraud", "finds errors automatically" |
| Creates PDF, Excel, Word and CSV reports with the company logo | Pricing, credit costs, performance times, savings or ROI numbers (none measured) |

## 5. Feature copy

| Feature | Copy |
|---|---|
| Payables | See overdue vendor invoices, who you owe most, and invoice aging in one question. |
| Receivables | Spot customers with large or long-overdue invoices; draft a polite reminder for the collector to send. |
| Bank | Find unreconciled bank items and how long they have been waiting. |
| General ledger | Compare expenses with the previous period by account or department; see balances and voucher lines. |
| Fixed assets | Review asset acquisitions of a period, largest first. |
| Purchasing | Match orders, receipts and invoices, and list possible duplicates to check. |
| Currency | Ask for any currency; Dynamics 365 converts at its own rates. |
| Reports | Turn an answer into a branded PDF, Excel, Word or CSV file. |
| Trust | Every answer names its source, date, currency and record count. |

Items of this table that are built but not yet verified (purchasing and payment review, financial close, some reports) must not be shown as available features until the demo guide marks them verified.

## 6. Example questions for posts and demos

Use only these, with fictional or demo data and no real company or customer names.

- *Show overdue vendor invoices.*
- *Who do we owe the most?*
- *Age our open invoices in 30, 60 and 90 days.*
- *Which customers are more than 30 days overdue?*
- *Show unreconciled bank transactions older than 90 days.*
- *Compare this month's expenses with last month by account.*
- *Give me that as a PDF.*

## 7. FAQ

| Question | Answer |
|---|---|
| Can it change or pay anything? | No. It only reads data. Changes and payments stay in Dynamics 365 with the usual approvals. |
| Where do the numbers come from? | From Dynamics 365 Finance, calculated there. The answer names the source and the time. |
| Who can see what? | Only what the signed-in person's Dynamics 365 roles and companies allow. |
| Is it available? | It is in development and testing. There is no release date. |
| Which products does it work with? | Dynamics 365 Finance, through Copilot Studio, Teams, and a chat window inside Dynamics 365. |
| Does it use my data to train a model? | Not confirmed. Do not answer; ask the author and the security owner. |
| What does it cost? | Not decided. Do not answer. |

## 8. Assets

All in the repository folder `finance-agent/assets/`. Ask the author before using any outside the company.

| Asset | File | Use |
|---|---|---|
| Company logo | `logo/fcc-logo.png` | Brand mark; also printed on report files |
| Agent app icons | `app-icons/color.png` (192 × 192), `outline.png` (32 × 32) | Teams app |
| Assistant character | `finance-assistant/` (robot poses: neutral, thinking, laughing, blinking) | Social posts, illustrations |
| D365 screen with the assistant | `finance-assistant/image-on-d365.png` | Check that it shows no real data before use |

Screenshots of real answers must use the demo company (USMF) and be checked for names and amounts that look real.

## 9. Before publishing

1. Author approves the wording of sections 1 to 7.
2. Finance owner confirms the claims in the "may say" column.
3. Security owner confirms the safety statements, and answers the training-data and cost questions of the FAQ.
4. The demo guide shows each advertised feature as verified, not only deployed.
5. No customer, tenant, environment or personal detail appears in any text, image or screenshot.

**Author review:** the tone and name in section 1, the language claim in section 3, and whether the assistant character may be used publicly.
