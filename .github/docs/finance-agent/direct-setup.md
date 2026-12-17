# Finance Agent: direct setup (no Azure API)

> Status: **In use in development**, 2026-12-17. This is the path that runs today. In the development environment the connector tests passed: sign-in with a managed identity, vendor balances and overdue invoices reconciled to the database, and a second company was denied. The Copilot Studio agent passed the overdue summary, ranking, clarification, other-company, write-refusal, and off-topic tests. Paging, timeout, and failure tests are not yet run. The agent was published on 2026-11-30. The [API setup](api-setup.md) remains the option for production.

## What differs from the API design

| Topic | Direct setup |
|---|---|
| Validation and company access | Enforced by the X++ service only |
| Audit and correlation ID | None from this solution. Use Copilot Studio activity and D365 telemetry |
| Errors | Returned as `errorCode` inside a successful (200) response |
| Paging | `nextRecId` / `afterRecId`, unsigned: a changed position is not detected, so it must be passed back unchanged | 
| Ranking | Done by D365 (`top` 1–100, required) |
| Contract | [`finance-agent-d365-direct.swagger.json`](../../../finance-agent/connector/finance-agent-d365-direct.swagger.json), not `tool-contracts.json` |

## 1. Deploy the service to D365

1. In Visual Studio on the development environment, open `testapp.sln` and build the `FCC_KFASCustomization` model. This changes the running environment, so agree the timing with others who use it.
2. Restart the web server (IIS or IIS Express) if the new service is not found.
3. Run **Dynamics 365 → Synchronize database** in Visual Studio. In DEV the new role was not in the database after building alone. Then, in D365, open **System administration → Security → Assign users to roles**. Assign **Finance Agent reader** to each test user and restrict it to the test company.

## 2. Register one app in Microsoft Entra ID

Needs an administrator who can register applications and grant consent. No Azure subscription is needed.

1. New registration `Finance Agent Connector`, accounts in this organization only.
2. **API permissions → Add → Microsoft Dynamics ERP → Delegated → `CustomService.FullAccess`**, then **Grant admin consent**.
3. Credential: if client secrets are allowed, create one and keep it out of this repository. If a tenant policy blocks secrets, use the connector's **managed identity** option in step 3 instead.

## 3. Create the custom connector

1. In Power Apps, select the **same environment as the agent**, then **Custom connectors → New → Import an OpenAPI file**.
2. Import the direct definition. Set **Host** to the D365 host name (no `https://`).
3. **Security**:

   | Field | Value |
   |---|---|
   | Authentication type | OAuth 2.0 |
   | Identity provider | Microsoft Entra ID (shown as Azure Active Directory in some screens) |
   | Client ID | From step 2 |
   | Secret | The client secret, or select **managed identity** |
   | Tenant ID | Your tenant ID |
   | Resource URL | The D365 URL: `https://<d365-host>` with no trailing slash and no query string |

4. **Create connector**. Copy the **Redirect URL** it shows into the app registration under **Authentication → Add a platform → Web**.
   With managed identity, copy the **issuer** and **subject identifier** that the saved connector shows. In the app registration, add them under **Certificates & secrets → Federated credentials → Add credential → Other issuer**. Importing the connector into another environment creates a new identity ([Microsoft guidance](https://learn.microsoft.com/connectors/custom-connectors/azure-active-directory-authentication#managed-identity-authentication)).

5. **Test** tab: create a connection by signing in, then call `summarizeVendorBalances` with company `USMF`, today's date, currency `USD`, and top `5`.

## 4. Configure the agent

1. Open the agent in Copilot Studio.
2. Replace its instructions with the blocks listed in section 5.
3. **Tools → Add a tool → Custom connector → Finance Agent D365 Direct**. The definition holds five actions; add the three vendor actions here, and the other two as in [section 7](#7-new-actions-in-the-same-connector-close-status-and-the-catalogued-query).
4. For each action, set authentication to **User authentication** (end-user credentials).
5. Turn off general knowledge and web search for this agent.
6. Require authentication. During first tests keep the agent shared only with test users. For the access chosen for the development agent, see [security services](../services/security.md#finance-assistant-inside-d365).

## 5. Agent instructions

The instructions are kept in one place: [agent instructions](instructions.md). Paste into the agent, in this order:

1. The [common block](../standards/agent-common-instructions.md#the-common-block).
2. The [main instructions](agent-texts/main.md).

An agent configured before 2026-12-01 still holds the earlier text. Paste the blocks again and rerun the tests in section 6.

## 6. Test

Run the valid, clarification, authorization, write-refusal, and failure tests in the [testing guide](testing-and-release.md#test-the-agent). Also confirm that a user limited to one company is denied another, and compare totals with the D365 vendor transactions inquiry.

## If something fails

| Symptom | Check |
|---|---|
| **New client secret** is unavailable | A tenant policy blocks secrets; use the managed identity option in step 3 |
| 403 "Please verify that the user is valid and set up correctly" | The D365 user record does not match the sign-in. Compare its **Provider** with working users of the same organization; a user in the home tenant had been created with the tenant ID appended |
| 404 from the connector | Model not built or web server not restarted; host or base path wrong |
| 401 | Resource URL must exactly match the D365 URL; admin consent granted |
| 403 | User lacks **Finance Agent reader**, or the user's default company is outside the role's companies |
| Connector or connection blocked | The environment's data policy blocks custom connectors; ask the Power Platform administrator |
| Agent cannot be published | Publishing needs Copilot Studio capacity; a trial allows testing only |

## Conversation defaults (2026-12-03)

The action `getUserContext` lets the agent use the user's company, accounting currency, and today instead of asking. The model was deployed to DEV on 2026-12-04. Remaining steps in the tenant:

1. **Power Apps:** update the existing connector from the definition (now **six** actions) and check **Security**.
2. **Copilot Studio:** add `getUserContext` to the main agent and to both child agents, with **User authentication**.
3. Paste the current [instructions](instructions.md) again and run the [trial steps](instructions.md#trial-steps).
4. Give each user's role assignments organization conditions for their companies; an assignment without conditions covers every company, so the agent then has to ask which one.

## 8. Vendor ledger and sales order datasets

Deployed to DEV 2026-12-09 (build and tests passed); the author confirmed on 2026-12-11 that tenant steps (1) to (3) are done. The eight checks in step (4) are pending. (1) re-import `finance-agent-d365-direct.swagger.json` into the connector (the request has `notDueOnly`, `balanceType`, `settlementStatus`, five more `datasetId` and `groupBy` values, including `AR.CustomerInvoices`, deployed to DEV 2026-12-10, and new row fields) and check that all actions still show; (2) assign **Finance Agent sales order reader** to the Finance test user for `USMF` (the vendor ledger datasets need no new role); (3) create the Skills [vendor-ledger](instructions.md#2g-vendor-ledger-skill-draft-not-tried) and [sales-orders](instructions.md#2h-sales-orders-skill-draft-not-tried), attach `runFinancialQuery` and `getUserContext` to them, and paste the changed main text (7,993 characters); (4) ask the eight questions of the test round, then compare each answer with D365: vendor balance report, vendor settlement history, vendor accounts of the other companies, the sales order list.

## 7. New actions in the same connector: close status and the catalogued query

The connector definition in Git now holds **five** actions: the three vendor actions, `getFinancialCloseStatus`, and `runFinancialQuery` (payables and receivables; the receivables dispute filter of 2026-12-02 needs a re-import after the build). D365 has had all of them since 2026-12-01. The connector and agent in the tenant know only what was imported, so the steps below are what the author does in the tenant (Power Apps and Copilot Studio). No Entra change is needed: it is the same connector, app registration, and credential.

**Payment journal review** (deployed to DEV 2026-12-04): the definition also holds `AP.PaymentJournalLines`. Set it up after the current trial: assign **Finance Agent payment review reader** to a test user for `USMF` and create its [child agent](instructions.md#2f-payment-review-child-agent-draft-not-tried).

Changes since then: the action `getFinancialCloseStatus` stays, and its rules move into a [child agent](instructions.md#2d-financial-close-child-agent-draft-not-tried) (author decision, 2026-12-03; this replaces the close block in step 4). The definition also holds the [purchase invoice review datasets](priority-agents.md#7-build-step-b-ap-invoice-review-deployed-to-dev), deployed to DEV 2026-12-03: re-import it, assign **Finance Agent purchase invoice review reader** to the test user for `USMF` only (**System administration → Security → Assign users to roles**), and set up the [purchase review child agent](instructions.md#2e-purchase-review-child-agent-draft-not-tried).

1. **D365, not the tenant:** assign **Finance Agent receivables reader** to a test user for the test company. It is separate from **Finance Agent reader**, so each user sees only the domains assigned.
2. **Power Apps → Custom connectors → Finance Agent D365 Direct → Edit.** Import the updated [`finance-agent-d365-direct.swagger.json`](../../../finance-agent/connector/finance-agent-d365-direct.swagger.json) (update the existing connector; do not create a new one, because a new connector is a new identity). The file holds placeholders for the host and tenant: afterwards, on **General** set the **Host** to the D365 host name (no `https://`), and on **Security** check that the sign-in type, client ID, tenant ID, and resource URL are as before. **Update connector**, then on **Test** call `getFinancialCloseStatus` for `USMF`. Pasting into the Swagger editor can open a browser dialog that blocks the page; instead use **Power Automate → Custom connectors → … → Update from OpenAPI file** with a copy whose host is already filled in (it keeps the Security settings).
3. **Copilot Studio → the agent → Tools:** add the two new actions, `getFinancialCloseStatus` and `runFinancialQuery`. Adding the connector earlier does not add actions that came later. Set both to **User authentication**.
4. **Instructions:** replace them with the [common block](../standards/agent-common-instructions.md#the-common-block), then the [main instructions](agent-texts/main.md). Create the [financial close](instructions.md#2d-financial-close-child-agent-draft-not-tried) child agent. Publish after the [trial](instructions.md#trial-steps).
5. **Test with the test user:** the next close tasks for `USMF`; customers by open amount; overdue customer invoices; aging with day limits; a user without the receivables role (expect a refusal); a long result (expect 10 rows and an offer to narrow). The definitions are Draft, and the answers must say so. Compare figures with the D365 **Financial period close** workspace and the customer inquiries.

**Sales analysis (FIN-58 to FIN-63, built 2026-12-16):** (1) re-import `finance-agent-d365-direct.swagger.json` (dataset `SD.SalesAnalysis`, request values `rankBy`, `dimensionName`); (2) assign **Finance Agent sales analysis reader** for each company; (3) add the Skill `sales-analysis` ([settings](instructions.md#2p-sales-analysis-skill-draft-not-tried)); (4) paste `main.md` again; publish. (5) Ask the sales questions and compare the figures with the customer invoice journal. The `USMF` demo data may have no invoices in 2026: ask for all years. A KWD comparison uses D365 rates, direct or cross through USD (FIN-66); only MXN has no rate in DEV.

## 9. Finance report datasets

The author confirmed on 2026-12-11 that the tenant steps, including publishing and the later updates below, are done. The report checks in step 5 are pending.

1. Model and security are deployed to DEV (2026-12-10, X++ tests passed). This includes the vendor payments filter fix.
2. Assign **Finance Agent bank reader** (`FCC_FinBankReader`) for the test company, with the other reader roles the questions need.
3. Re-import `finance-agent-d365-direct.swagger.json` (new datasets, request values, and `totals`).
4. Create the Skills `vendor-reports`, `customer-reports`, `bank-reports`, and paste the main text ([instructions](instructions.md#2i-vendor-reports-skill-draft-not-tried)).
5. Publish, then run the [report checks](testing-and-release.md#finance-report-tests-not-run).

**Again after 2026-12-10 (vendor balance routing):** paste the main text and the `vendor-reports` text and description, then publish.

**Amounts, comparisons, and ageing** (deployed to DEV 2026-12-10): update the connector as in section 7, step 2, from the filled-in file in `Documents\FinanceAgent`; check that `runFinancialQuery` shows the inputs **Compare from date** and **Compare as-of date** (otherwise remove the tool and add it again); paste the main text and the Skills `vendor-reports`, `customer-reports`, `bank-reports`, and `purchase-review` with their [descriptions](instructions.md#2i-vendor-reports-skill-draft-not-tried); publish.

## 10. Use the agent in Microsoft Teams

The Finance Agent was published to Teams and Microsoft 365 on 2026-12-08. On 2026-12-15 the author shared the agent and the connector with the whole organization, uploaded the icons, and submitted the agent to the org catalog; **Teams administrator approval is pending** and use by a second user in Teams is **not verified**. Teams uses the same agent, tools, and D365 security; nothing new is built.

**Teams listing text (set by the author 2026-12-15, About info):** the short description is "Ask finance questions and get figures from Dynamics 365." and the long description names the covered areas (vendor and customer balances, invoices, payments, bank reconciliation, general ledger). The agent disclaimer is on and says: the agent reads D365 with the user's own access, can make mistakes so important figures must be checked in D365, is read-only, asks users not to enter unneeded personal data, and that questions and answers may be logged. If request logging stops, remove the logging sentence.

1. **Copilot Studio:** publish the agent, then **Channels → Microsoft 365 and Microsoft Teams → Add channel**.
2. **Icons:** upload `finance-agent/assets/app-icons/` in the channel's **Edit details** dialog, **About info** tab (manifest v1.0.22 checked 2026-12-15: `color.png` is ours, `outline.png` is still the old file, accent color is `#07687d`, descriptions are still the default text; the author found no separate icon page, and where the icon fields and accent color are in the dialog is **not verified**; upload the new dark blue `outline.png` again) and set the accent color to `#D2E6FD` so the Teams rail icon sits on a light background. If the portal has no field for them, the author's manifest was copied to `Documents\FinanceAgent\finance-agent-teams-app.zip` (version 1.0.23: new outline, accent `#D2E6FD`, new descriptions; not in Git because it holds environment details) for upload in the Teams admin center under **Manage apps** (update the existing app); a later Copilot Studio publish may overwrite it. Teams may reject a non-white outline; if so, keep the previous white outline and a dark accent.
3. **Pilot users:** share the agent with them, and share the **connector** (Power Apps → Custom connectors → Share, **Can use**). They install it from the Teams link or **Built with Power Platform**.
4. **Whole organization:** in **Availability options**, choose **Show to everyone in my org → Submit to org catalog**. A Teams administrator approves it under **Manage apps**.
5. **First use:** each user creates the D365 connection with their own account.
6. **Test:** a user with a finance role gets figures; one without is refused; compare totals with D365.

Each user needs a Teams license, a D365 user, and the agent reader roles. The Teams administrator must allow Power Platform apps. Microsoft's [publishing steps](https://learn.microsoft.com/microsoft-copilot-studio/publication-add-bot-to-microsoft-teams) are written for the standard harness, while this agent is on the Microsoft Copilot harness, so confirm the menu names in the portal.

The D365 timeout and availability rule ([plan](assistant.md#8-d365-timeout-and-availability)) does not apply in Teams. If D365 is unavailable, the app still shows and its tool calls fail.

## 11. General ledger datasets

For consultant cases FA-005, FA-006, FA-009, FA-011, and FA-020. The author confirmed on 2026-12-11 that steps 2 to 4 are done. Testing (step 5) is in progress.

1. Model and security are deployed to DEV (2026-12-11, [deployment guide](../deployment-guide.md#47-finance-intelligence-query)).
2. Assign **Finance Agent ledger reader** (`FCC_FinLedgerReader`) to the test user for `USMF`.
3. Update the connector as in section 7, step 2; check that `runFinancialQuery` shows **Main accounts**, **Department**, **Compare to**, and **Increases only**.
4. Create the Skill `ledger-reports` with its [description and text](instructions.md#2l-ledger-reports-skill-draft-not-tried), paste the main text, and publish.
5. Test in a new chat. The demo data ends mostly in 2023, so name the month:

| Case | Question |
|---|---|
| FA-005 | Which expense accounts in USMF increased a lot month by month from January to June 2017? |
| FA-006 | Show journal transactions above 100,000 on main account 510500 in March 2017, with voucher details |
| FA-009 | Compare USMF expenses by department for March 2017 with February 2017 |
| FA-011 | Compare March 2017 expenses with February 2017, with variances |
| FA-020 | Which expense accounts increased in March 2017? |
| No data | Which expense accounts have increased this month? (must say no expense is posted, not zero) |
| Refused | Remove the ledger role and ask FA-011 again |

## 12. Balances, fixed asset acquisitions, and page links (deployed to DEV 2026-12-12)

For FIN-12, FIN-29 (data part for consultant FA-010), and FIN-20. The D365 side is deployed. Steps 1 to 6 are yours, in this order; the file `finance-agent-d365-direct.FCC-DEVDemo.20261212-assets.swagger.json` in `Documents\FinanceAgent` already holds the host and tenant, so nothing in it needs editing.

1. **D365:** System administration → Security → Assign users to roles. Pick the test user, then **Assign roles** and add **Finance Agent fixed asset reader** for company `USMF`. Balances also need **Finance Agent ledger reader**, which is already assigned.
2. **Power Apps → Custom connectors → Finance Agent D365 Direct → Edit** (do not create a new connector). On **General**, choose **Import an OpenAPI file** and select the file named above. Check that **Host** and, on **Security**, the sign-in type, client ID, tenant ID, and resource URL are as before, then **Update connector**.
3. **Copilot Studio → the agent → Tools.** Open **Query payables, receivables, bank, ledger and fixed asset data** and check that its inputs include **Depreciation book** and **Asset group**. If they are missing, remove the tool and add it again from the connector (set **User authentication**). The six tools you already have are enough; no other tool is added.
4. **Skills:**
   1. Create the Skill `fixed-asset-reports` the same way as `bank-reports`. Description: *Fixed asset acquisitions: assets acquired in a period, the largest acquisitions, and acquisition totals per asset group, for one depreciation book. Not for depreciation, disposals, or the general ledger.*
   2. Select its two tools: **Query payables, receivables, bank, ledger and fixed asset data** and **Companies, currencies and today**.
   3. Paste the text from [fixed-asset-reports.md](agent-texts/fixed-asset-reports.md) (the code block).
   4. Replace the text of the Skill `ledger-reports` with [ledger-reports.md](agent-texts/ledger-reports.md), and the agent's main text with [main.md](agent-texts/main.md).
5. **Publish** the agent.
6. **Test in a new chat** as the test user:

| Question | Expect |
|---|---|
| What is the balance of account 110110 in USMF at 31 December 2017? | 58,252,256.07 USD |
| Show the USMF trial balance for March 2017 | Rows by account number; opening, debits, credits, closing; the flag `NotBalanced` is not set |
| Which fixed assets were acquired in USMF in January 2015? | The agent asks for the depreciation book, as several books hold acquisitions |
| The same, for book `200_SLLR` | Largest first; the first is BUIL-000001 at 3,000,000 |
| Show overdue vendor payments (any report) | A link "Open in D365" for the page of the dataset |

7. Open each link and compare the D365 page with the answer; tell me which pages show different data.

## 13. Report files (FIN-38 to FIN-40)

**Deployed to DEV 2026-12-14** (D365 side: the request value `outputFormat` and the file fields of the response; 202 of 202 model X++ tests passed). Not tried with the agent. The flow and the skill are tenant steps for the author. The AI only starts the flow; D365 builds the file and the flow saves it, so the rows and the file never pass through the model.

**1. Connector.** Re-import `finance-agent-d365-direct.swagger.json` (new input **Report file format**, new outputs **File name**, **File type**, **File content (base64)**). In the agent's tool for `runFinancialQuery`, set **Report file format** to an empty fixed value, so the model cannot ask for a file.

**2. Flow `Save finance report`** (Power Automate, solution `Finance Agent`; trigger **Run a flow from Copilot**):

| Step | Action |
|---|---|
| Inputs | `queryJson` (text): the request of the report as JSON; `format` (text): Pdf, Xlsx, Csv, or Docx; `folder` (text, optional) |
| 1 | Condition: `format` is one of the four values; otherwise respond with the error `FORMAT_NOT_OFFERED` |
| 2 | Compose: `json(triggerBody()?['text'])`, then add `outputFormat` = `format` (`addProperty`) |
| 3 | **Finance Agent D365 Direct → Run financial query** with that body |
| 4 | Condition, all three true: `errorCode` is empty, `fileContent` is not empty, and `isComplete` is true; otherwise respond with `errorCode` and `errorMessage` (or `REPORT_INCOMPLETE`), and create no file. Never save a blank or partial file (author rule, 2026-12-14). This guard is in the flow until the D365 guards are built (FIN-38) |
| 5 | **OneDrive for Business → Create file**: folder `/Finance reports` (or `folder`), name `formatDateTime(utcNow(),'yyyyMMdd-HHmmss')-<fileName>`, content `base64ToBinary(fileContent)` |
| 6 | **Create share link**: scope organization, type view |
| 7 | Respond to Copilot: `link`, `fileName`, `matchedRowCount`, `isComplete` |

**Connections.** Both connections (the D365 connector and OneDrive) are set to **Run only users provide their own connections**, never the author's. D365 then applies the signed-in user's own roles and companies, and the file lands in that user's OneDrive. A SharePoint library is the alternative: replace step 5 with **SharePoint → Create file** and name the site and folder; decide who may read it (**Author review**).

**Limits (not measured).** The file holds at most 5,000 rows; the service reads up to 60 pages of the query. Every format holds every column: the PDF splits a wide table into column groups that repeat the first column, and wraps long text in its cell; DOCX, Excel, and CSV hold all columns. The PDF prints Latin text only. Keep the call under about 90 seconds; test a large report. D365 writes the request log row for each call; the file itself is not stored in D365.

**3. Skill.** Paste [report-files.md](agent-texts/report-files.md) as the skill `report-files` ([settings](instructions.md#2n-report-files-skill-draft-not-tried)), add the flow as its tool, publish.

**4. Check.** Ask: "Save the vendor aging as a PDF." Open the link; look for the logo, the company, the as-of date, the table, and the totals. Repeat with Excel, CSV, and Word, and with a user who has no vendor role (expect no file).

