# Troubleshooting

> Status: **Draft**, 2026-12-10. These are known and expected failure modes for the X++ build and the Finance Agent. Add a row whenever an incident teaches something new.

## First step: identify the path

| Path | How to trace a request |
|---|---|
| Direct connector (**current**) | Check `errorCode` and `errorMessage` in the reply, then Copilot Studio activity, connector run history, and D365 telemetry. There is no correlation ID. Each call has a record in `FCC_AgentAuditLog` (`Agent` = `Finance`; rows before 2026-12-02 are in `FCC_FinAuditLog`) |
| Direct connector, failed inquiry | "The inquiry failed" means the query raised an error: look for `FAILED` in `FCC_AgentAuditLog`. If the log itself cannot be written, the call fails and returns no data: check that the table is synchronized |
| An agent answers slowly | Compare `DurationMs` in the [request log](services/agent-operations.md#2-what-is-tracked) with the time the user waited (rows from 2026-12-08). A small value means the time is in the model or connector; several calls for one question point to the instructions |
| The agent reports no access although the role is assigned | Check the user on the newest row of the [request log](services/agent-operations.md#3-measuring-a-change). The agent acts as the account of its connector connection, which can differ from the one signed in to Copilot Studio; sign the connection in as the intended user |
| API (not deployed) | Use the `correlationId` across Copilot Studio, the connector, Application Insights, and D365 |

Never ask users for tokens or passwords. For deep investigations, use the [bug investigation prompt](prompts/bug-investigation.md). Direct connector setup symptoms are in [direct setup](finance-agent/direct-setup.md#if-something-fails).

## 1. Visual Studio / X++ build

| Symptom | Likely cause | Fix |
|---|---|---|
| "Model FCC_KFASCustomization not found" | The model is not in the local package store | Create the model, or sync it from source control (**Dynamics 365 → Model Management**) |
| Visual Studio changes are missing from Git, or pulled changes are not in the build | The package store and `metadata/` differ | Run `scripts/sync-model.ps1 Check`, then `Export` or `Import` |
| **Finance Agent reader** role is not listed in D365 after a build | New security objects are not in the database yet | Run **Dynamics 365 → Synchronize database** |
| Service call returns 403 "Please verify that the user is valid and set up correctly" | **Provider** on the D365 user record differs from other users of the same organization | Disable the user, correct **Provider**, re-enter **Email**, enable, and recreate the connection |
| `vstest.console.exe` reports "No test is available" for the model dll | The adapter path points at the package store `Bin` folder | Use the Visual Studio Extensions subfolder that holds `Microsoft.Dynamics.TestTools.17.0.TestAdapter.dll` as `/TestAdapterPath` (2026-12-09) |
| `SysTestConsole` waits for a key press, or fails to load `System.ValueTuple` | It pauses for a debugger without `/unattended`, and its folder lacks the assembly on this VM | Use Visual Studio Test Explorer or `vstest.console.exe` with the Dynamics 365 test adapter |
| Build cannot find `Microsoft.Dynamics.Framework.Tools.BuildTasks.17.0.targets` | D365 development tools are missing or a different version | Open the solution on a D365 dev VM / UDE with matching tools. Plain Visual Studio cannot build `.rnrproj` |
| "A reference to 'Dynamics.AX.ProcessAutomation, …' is required to compile this module" | Code uses a standard table whose type depends on another package (here `VendInvoiceInfoTable`) | Add the package to the model's referenced packages (the descriptor). The compiler reports such errors one at a time |
| "Invalid token" with "is an invalid name for a variable because it is an X++ keyword" | A variable is named `date`, `from`, `order`, or another keyword | Rename the variable |
| Rounding a value in X++ to four decimals gives wrong results with `round(x, 4)` | `round` rounds to a multiple of its second argument | Use `decRound(x, 4)` |
| Table changes are not visible at runtime | `DBSyncInBuild=False` | **Dynamics 365 → Synchronize database** |
| New best-practice warnings in the pipeline but not locally | App Checker is off locally | Set `RunAppCheckerRules=True` and rebuild |
| Fields of a joined table come back empty in an X++ select | A join written after an `exists join` or `notExists join` is nested inside it and returns no fields | Put every join that returns fields before the first `exists join` |
| Chain of Command method is never called | Wrong `[ExtensionOf]` target, method not `next`-called, or the method is not extensible | Check the class attribute and the method signature, and confirm the base method is not `final` or internal |
| A property set in an object's XML file has no effect, for example a table has no created date column | Hand-written metadata with elements out of order: the reader ignores them without an error, and the build succeeds | Follow the order Visual Studio writes (for tables: label and group properties, then `CreatedBy`, `CreatedDateTime`, index and storage properties), or edit in Visual Studio; check the synchronized table |

## 2. Finance Agent: user-visible problems

| Symptom | Likely cause | Fix |
|---|---|---|
| Agent keeps asking for the company or date | No default company in context | Expected (BR-04). The user names the company, e.g. "for USMF" |
| "You don't have access to that company" | `AUTHORIZATION_DENIED`: the user lacks a role in that legal entity | Request access through the normal role process. The agent cannot grant access |
| "Sign in required" | `AUTHENTICATION_REQUIRED`: expired or missing connector connection | Reconnect in the agent's connection prompt |
| Results say "incomplete" | More pages exist (`isComplete=false`; direct: `nextRecId`, API: `continuationToken`) | Narrow the filters (vendor, threshold), or ask the agent to continue |
| Totals differ from the D365 inquiry | Different as-of date, currency, credit-note handling, or a past as-of date (see [data-model.md](data-model.md#4-gaps-and-decisions) D-4) | Compare with the same filters. Report the gap with the request time (and correlation ID on the API path) if it remains |
| Agent refuses to approve or pay | Expected: read-only by design | Use the standard D365 payment workflow |
| Answer appears without a tool call | Instructions not applied, or a generative-answers fallback | Check the agent instructions and turn off general-knowledge answers for finance topics |

### HR Agent (not yet deployed)

| Symptom | Cause | Fix |
|---|---|---|
| `SENSITIVE_NUMBER_NOT_ALLOWED` | The request text contains a long number or an identifier | Remove it; HR collects it separately |
| A report is returned but no file appears in chat | The file is base64 text | Build the download flow |
| Non-Latin names show as `?` in a PDF | The PDF writer prints Latin characters only | Use the Excel, CSV, or HTML format |
| `HR_REQUEST_TRENDS` returns `INVALID_PARAMETER` | The range is not whole past months | Use first and last days of completed months |
| `EMPLOYMENT_NOT_FOUND` | The D365 user is not linked to a worker, or the worker has no current employment in that company | Link the user to the worker (**Users** → **Person**) and check the employment |
| Empty department, title, or manager | No primary position, or no position above it in the line hierarchy | Maintain the position assignment and reporting relationship |

## 3. Finance Agent: technical problems

Direct connector: `INVALID_PARAMETER`, `COMPANY_CONTEXT_REQUIRED`, and `AUTHORIZATION_DENIED` arrive in `errorCode`. The table below describes the **API path** unless the symptom also applies to D365.

| Error code / symptom | Where to look | Common causes |
|---|---|---|
| `INVALID_PARAMETER` | API logs | Page size > 100, a bad company pattern, a lowercase currency code, an altered or expired-key `continuationToken`, one reused with changed filters, or an extra property the connector added. From D365: `top` outside 1–100 |
| `UPSTREAM_UNAVAILABLE` / `TIMEOUT` | API logs (`FinanceAgentFailure`), D365 environment health | D365 servicing window, throttling, a broad query, or the on-behalf-of token request failing (expired secret, wrong identity) |
| `AUTHENTICATION_REQUIRED` although the user signed in | API logs | Wrong audience or v1.0 token (set `requestedAccessTokenVersion` to 2), missing Dynamics ERP `CustomService.FullAccess` consent, or a conditional access challenge |
| User is in D365 but every call returns 403 | D365 **Users** form, token scopes | Missing `Finance.Read` scope; **Finance Agent reader** not assigned directly or not for that company; user not linked to the right Entra identity |
| Connector test works, agent call fails | Copilot Studio activity / connection | The agent uses a different connection, or the DLP policy blocks the connector in this environment |
| `D365_VALIDATION_FAILED` | D365 service call and event logs | Service not deployed (HTTP 404), an X++ exception (HTTP 500), or a response that breaks the requested filters |
| Function App does not start | Application logs | A required setting is missing, or `D365__BaseUrl` is not HTTPS |
| Balance summary returns `D365_VALIDATION_FAILED` | API logs, D365 build version | The reply has more vendors than `top`, a repeated or unrequested vendor, or a missing field: usually the deployed model is older than the API |
| `INVALID_PARAMETER` for a vendor account | The value sent | It is blank, padded, or contains control or invisible characters (often pasted text) |
| Aging returns `INVALID_PARAMETER` | `bucketDays` | Missing, not increasing, more than six, or outside 1–3650 |
| Aging returns 404 or 403 after an update | D365 build and database | The new operation is not built, or its privilege is not synchronized |
| No rows for a vendor account that looks right | Account length | It is longer than the D365 vendor account field |
| Continuation tokens fail after a deployment or key change | App settings | `Paging__SigningKey` differs between instances or was replaced without `Paging__PreviousSigningKey`; start the query again |
| First call after an Entra key rotation returns 401 | API logs | Signing keys are refreshing in the background; retry |
| Schema validation fails in Copilot Studio | Connector definition | The OpenAPI response schema differs from `tool-contracts.json`. Update both together |

### Finance Assistant in D365

| Symptom | Likely cause | Fix |
|---|---|---|
| No button | Turned off, incomplete settings, no finance page access, empty network alias on the user, or the page not reloaded | Check [who sees it](finance-agent/assistant.md#2-who-sees-it) and the setup dialog; open the home page |
| "The Finance Assistant could not be loaded" | X++ error while adding the control | Check the user's record and the event log |
| Button without pictures, or the home page shows nothing new | Resource files not published (a command-line compile does not publish them) | Open a resource address; see [deployment step 2](deployment-guide.md#46-finance-assistant-in-d365) |
| "The browser blocked the sign-in window" | Pop-up blocker | Allow pop-ups for the D365 site |
| Sign-in window reports a redirect URI mismatch | App registration | Add the exact D365 address and page as a single-page application URI |
| Sign-in window stays open on a D365 page | The return page was redirected before the result was read | Confirm the return page opens directly while signed in; check the browser console |
| "That is a different account" | The chosen account differs from the D365 network alias | Choose the D365 account |
| Every answer is `LatestPublishedVersionNotFound` | The agent has no published version | Publish the agent in Copilot Studio, then select **New chat** |
| No **Speak** button | Dictation not allowed in the setup dialog, an unsupported browser, or old files in the cache | Allow it, use Edge or Chrome, press **Ctrl+F5** |
| "The microphone is blocked" or "No microphone was found" | Browser permission, device settings, or a remote desktop session without audio recording | Allow the microphone; use the browser on the local computer or enable remote audio recording |
| "The browser could not reach its speech service" or a language is refused | Network or browser policy, or the browser lacks that language | Check the policy; try Edge and Chrome |
| "You don't have access to talk to this bot, contact the owner." | The user has no access to the agent | Check that **Share** has **Organization** set to **End user access**, publish, wait a few minutes, then select **New chat**; see [what each user needs](finance-agent/assistant.md#what-each-user-needs) |
| The agent made a report but there is no download | A version without file support, an unsupported file kind, or a link into the agent's workspace | Note the item type shown in the window; get the file from Teams |
| "Access was refused" | Agent not shared or not published, missing consent, or no billing capacity | Share and publish; grant consent; check Copilot Credits |
| "Something went wrong" on every question | Connection string, blocked request (content security policy, firewall), or an unsupported agent harness | Check the browser's developer tools |
| Reply says a connection or sign-in cannot be completed | The user has no tool connection yet | Use the agent once in Copilot Studio or Teams |
| Copilot Studio shows "connection bindings unavailable", or the error "The caller with object id '…' does not have permission to custom connector '…'" (seen 2026-12-09, HR agent, test user) | The custom connector is not shared with the user | Power Apps → Custom connectors → the connector → Share; add the user or a group with **Can use**; then the user makes the first connection in Teams or the test chat |
| Creating a connector connection fails with `AADSTS50011`, and the redirect URI starts with `https://global.consent.azure-apim.net/redirect/` (seen 2026-12-09, HR agent) | The connector's redirect URL is not registered on the app registration named in the error | Entra admin center → App registrations → that application → **Authentication** → platform **Web**: add the exact URI from the error (it must match the connector's **Security** tab), save, wait a few minutes, and connect again. Add it next to the existing URIs; each connector has its own |
| The connection then fails with `AADSTS700211: No matching federated identity record` (seen 2026-12-09, HR agent). An `AADSTS7000110` error in the same message comes from the connector's second attempt | The app registration has no federated credential that matches the connector's managed identity | On the connector's **Security** tab, copy the issuer and subject; in the app registration add them under **Certificates & secrets → Federated credentials → Add credential → Other issuer**, audience `api://AzureADTokenExchange` ([direct setup](finance-agent/direct-setup.md), step 3) |
| Adding a connector action to an agent does nothing and shows `agentContent.addToolCustomConnectorNotSolutionAware` (seen 2026-12-09, HR agent) | By the error name, the custom connector is not solution-aware. The fix is not yet confirmed | **Add existing → Automation → Custom connector** into a solution did not clear it (2026-12-09). Next to try: create the connector inside the solution (**New → Automation → Custom connector**), which needs its own redirect URI and federated credential |

## 4. Escalation

| Issue | Escalate to |
|---|---|
| Possible data leak across companies | Security owner. Disable the connector through DLP immediately |
| Reconciliation differences in finance figures | Finance owner |
| Infrastructure / API outage | Integration support owner |
| D365 platform incident | D365 administrator, then a Microsoft support ticket |
| Posting ambiguity, tax or statutory uncertainty, segregation-of-duties conflict, anything affecting financial close | Finance owner |

**Author review:** add names and contact channels for each owner. Keep personal contact details out of the repo; name a team or distribution list instead.

## Every HR request returns `INVALID_PARAMETER`

Seen in the HR SysTests (2026-12-04) and fixed the same day. Cause: a regular expression in an X++ string literal with single backslashes (`FCC_AgentGuard::isPlainText`); write `\s` and `\z`, as `isSearchText` does. Confirmed by the rerun.

## SysTest fails with a duplicate record in the Global address book

Two `DirPerson` records inserted with `doInsert` and a blank `PartyNumber` collide. Set a unique party number in the test helper.

## A test pending vendor invoice is not returned

`VendInvoiceInfoTable.ParmJobStatus` defaults to `Executed` (value 0), and the purchase review leaves executed records out, as standard D365 does. A test that inserts a header directly must set `ParmJobStatus::Waiting`.

## A custom connector is missing from the agent's tool search

Seen in DEV on 2026-12-08 with `HR Agent D365 Direct`: **Add a tool** listed it once, then no longer, although the connector existed in Power Apps and the one action already added worked. Reloading and a new browser tab did not help. Cause not known. It was listed again on a later retry the same day. Retry later; do not recreate the connector, which would need a new redirect address and federated credential.

## Payment review returns `JOURNAL_NOT_AVAILABLE`

For the [payment review](finance-agent/priority-agents.md#9-build-step-d-payment-journal-review-deployed-to-dev): check the company, the journal number, that the journal is a vendor payment journal, and that it is not yet posted. A payment proposal that has not been transferred to a journal is not read.

## Every evaluation test fails with "The agent rejected this request as invalid"

Seen 2026-12-09 on the HR agent: all 15 tests failed and no credits were used when the evaluation ran as the HR test account; the same set ran under another account. Cause not known; check that account's connection to the agent's tools. Run the evaluation under an account whose preview chat works.

## Finance Agent questions that had no data (2026-12-09)

Eight test questions failed. Cause and fix, so that the same gaps are checked first next time:

| Question | Cause | Fix (source only, not deployed) |
|---|---|---|
| Vendors with zero balance | The only source was open invoice lines, and a vendor with nothing open has none | `AP.VendorBalances` reads every vendor |
| Vendors in several companies | Every request names one company, and company wildcards are refused | `AP.VendorsInMultipleCompanies` compares only the companies the user may read |
| Vendors with debit balances | Open lines were filtered to invoices (negative amounts); debit notes and unapplied payments were left out | `AP.VendorBalances` nets all open transactions |
| Vendors with credit balance (not accurate) | Gross open invoices were reported as the balance, which is not net of credit notes and payments | Same dataset; a credit balance is now the net owed to the vendor |
| Partly or fully settled invoices | Settled items leave the open-item table, so the source never held them | `AP.InvoiceSettlement` reads `VendTrans` |
| Invoices with a future due date (not accurate) | There was only an overdue filter, so the agent had to page through all lines and select them itself | `notDueOnly` filter |
| Sales orders of the last 30 days | Out of scope: no sales dataset and no instruction | `SD.SalesOrders` and the sales-orders Skill |
| All orders of a customer, or a period over a year | `SD.SalesOrders` required a start date at most 366 days back | `fromDate` optional (deployed to DEV 2026-12-10) |
| Invoices of a customer | Only open invoice lines were catalogued, so paid invoices could not be listed | `AR.CustomerInvoices` (deployed to DEV 2026-12-10) |

When a finance question returns nothing useful, first check that a dataset, a filter, and an instruction exist for it: the agent only answers from catalogued queries. Compare the answers with D365 after deployment (vendor balance report, settlement history, sales order list).

## A static select on the sales order tables needs the Retail reference

A build fails with "A reference to 'Dynamics.AX.Retail' is required to compile this module" when X++ in the model uses a static `select`, `exists join`, or `doInsert` on `SalesTable` or `SalesLine`: those tables carry extensions from the Retail module, which the model does not reference. Declaring the buffer is fine. Read them with `Query` and `QueryRun` (`FCC_FinSalesEngine`) and insert test records through a `Common` buffer (`FCC_FinLedgerSalesTest`), or add the module reference deliberately. The error position in the build log does not match the source line: find the cause by removing statements from a copy and compiling it (15 seconds, no downtime; see the handoff for the compile-without-touching-D365 recipe).

## Finance report answers look incomplete (2026-12-10 datasets)

| Symptom | Cause and action |
|---|---|
| A payment has no bank account (`NoBankTransaction`, `SeveralBankAccounts`) | No single bank transaction has the payment's voucher and date (bridged, summarized, netted, or cross-company). Check the voucher in D365; the report does not guess |
| `NoExchangeRate` on a bank balance | No rate for the currency on the as-of date; the account is left out of the converted total |
| `totalOutstandingAmount` is 0 | Expected for report datasets; read `totals` |
| `INVALID_PARAMETER` | A value does not apply to the dataset, or a required `fromDate` or customer is missing ([rules](finance-agent/tool-contracts.md#runfinancialquery-finance-report-datasets)) |

## X++ ledger work: three failures found 2026-12-11

| Symptom | Cause | Fix |
|---|---|---|
| Fields of a joined table are empty, no error | A `join` written after an `exists join` is nested inside it and returns no fields | Put every `join` that returns fields before the first `exists join` |
| `The company USMF does not exist` in a test | Tests run in an empty test partition | `[SysTestCaseDataDependencyAttribute('USMF')]` on the class |
| Tests that need demo data pass alone but get `AUTHORIZATION_DENIED` in a full run | After test-partition classes, the running user has no role | The test class gives itself the role inside its rolled-back transaction |

## D365 does not answer after a VM restart

IIS Express does not start with Windows. Start the `AOSService` site: `iisexpress.exe /config:<user>\Documents\IISExpress\config\applicationHost.config /site:AOSService`. Check it with the environment host name: `https://localhost/` answers 503 from another Windows service on port 443 even when D365 is up.
