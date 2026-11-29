# Troubleshooting

> Status: **Draft**, 2026-11-26. These are known and expected failure modes for the X++ build and the Finance Agent. Add a row whenever an incident teaches something new. For deep investigations, use [prompts/bug-investigation.md](prompts/bug-investigation.md).

## First step: get the correlation ID

Every Finance Agent response carries a `correlationId`. Use it to trace the request across Copilot Studio activity, connector run history, API logs in Application Insights, and D365 calls. Never ask users for tokens or passwords.

## 1. Visual Studio / X++ build

| Symptom | Likely cause | Fix |
|---|---|---|
| "Model FCC_KFASCustomization not found" | The model is not in the local package store | Create the model, or sync it from source control (**Dynamics 365 → Model Management**) |
| Visual Studio changes are missing from Git, or pulled changes are not in the build | The package store and `metadata/` differ | Run `scripts/sync-model.ps1 Check`, then `Export` or `Import` |
| **Finance Agent reader** role is not listed in D365 after a build | New security objects are not in the database yet | Run **Dynamics 365 → Synchronize database** |
| Service call returns 403 "Please verify that the user is valid and set up correctly" | **Provider** on the D365 user record differs from other users of the same organization | Disable the user, correct **Provider**, re-enter **Email**, enable, and recreate the connection |
| `SysTestConsole` waits for a key press, or fails to load `System.ValueTuple` | It pauses for a debugger without `/unattended`, and its folder lacks the assembly on this VM | Use Visual Studio Test Explorer or `vstest.console.exe` with the Dynamics 365 test adapter |
| Build cannot find `Microsoft.Dynamics.Framework.Tools.BuildTasks.17.0.targets` | D365 development tools are missing or a different version | Open the solution on a D365 dev VM / UDE with matching tools. Plain Visual Studio cannot build `.rnrproj` |
| Table changes are not visible at runtime | `DBSyncInBuild=False` | **Dynamics 365 → Synchronize database** |
| New best-practice warnings in the pipeline but not locally | App Checker is off locally | Set `RunAppCheckerRules=True` and rebuild |
| Chain of Command method is never called | Wrong `[ExtensionOf]` target, method not `next`-called, or the method is not extensible | Check the class attribute and the method signature, and confirm the base method is not `final` or internal |

## 2. Finance Agent: user-visible problems

| Symptom | Likely cause | Fix |
|---|---|---|
| Agent keeps asking for the company or date | No default company in context | Expected (BR-04). The user names the company, e.g. "for USMF" |
| "You don't have access to that company" | `AUTHORIZATION_DENIED`: the user lacks a role in that legal entity | Request access through the normal role process. The agent cannot grant access |
| "Sign in required" | `AUTHENTICATION_REQUIRED`: expired or missing connector connection | Reconnect in the agent's connection prompt |
| Results say "incomplete" | Paging (`continuationToken`) or `isComplete=false` | Narrow the filters (vendor, threshold), or ask the agent to continue |
| Totals differ from the D365 inquiry | Different as-of date, currency, credit-note handling, or a past as-of date (see [data-model.md](data-model.md#4-gaps-and-decisions) D-4) | Compare with the same filters. Report the gap with the correlation ID if it remains |
| Agent refuses to approve or pay | Expected: read-only by design | Use the standard D365 payment workflow |
| Answer appears without a tool call | Instructions not applied, or a generative-answers fallback | Check the agent instructions and turn off general-knowledge answers for finance topics |

## 3. Finance Agent: technical problems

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

## 4. Escalation

| Issue | Escalate to |
|---|---|
| Possible data leak across companies | Security owner. Disable the connector through DLP immediately |
| Reconciliation differences in finance figures | Finance owner |
| Infrastructure / API outage | Integration support owner |
| D365 platform incident | D365 administrator, then a Microsoft support ticket |

**Author review:** add names and contact channels for each owner. Keep personal contact details out of the repo; name a team or distribution list instead.

## Revision history

| Date | Change |
|---|---|
| 2026-11-26 | First draft. |
| 2026-11-26 | Added failure modes for the implemented API and service. |
| 2026-11-29 | Updated paging and ranking failure modes. |
| 2026-11-26 | Added reply validation and vendor account failure modes. |
