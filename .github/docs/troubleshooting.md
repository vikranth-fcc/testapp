# Troubleshooting

> Status: **Draft**, 2026-11-26. These are known and expected failure modes for the X++ build and the Finance Agent. Add a row whenever an incident teaches something new. For deep investigations, use [prompts/bug-investigation.md](prompts/bug-investigation.md).

## First step: get the correlation ID

Every Finance Agent response carries a `correlationId`. Use it to trace the request across Copilot Studio activity, connector run history, API logs in Application Insights, and D365 calls. Never ask users for tokens or passwords.

## 1. Visual Studio / X++ build

| Symptom | Likely cause | Fix |
|---|---|---|
| "Model FCC_KFASCustomization not found" | The model is not in the local package store | Create the model, or sync it from source control (**Dynamics 365 → Model Management**) |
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
| `INVALID_PARAMETER` | API logs | Page size > 100, a bad company pattern, a lowercase currency code, or an extra property the connector added |
| `UPSTREAM_UNAVAILABLE` / `TIMEOUT` | API logs, D365 environment health | D365 servicing window, throttling (HTTP 429), or a slow unfiltered query. Check the filters reach OData |
| 401 from D365 inside the API | API logs | On-behalf-of exchange failing: missing D365 `user_impersonation` consent, or an expired secret in Key Vault |
| User is in D365 but every call returns 403 | D365 **Users** form | The user is not linked to the right Entra identity, has no role, or the company is not permitted |
| Connector test works, agent call fails | Copilot Studio activity / connection | The agent uses a different connection, or the DLP policy blocks the connector in this environment |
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
