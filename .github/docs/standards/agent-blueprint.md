# Agent Blueprint

> Status: **Current rule**, 2026-12-16 (exchange rates added as a common feature, FIN-66). Author's direction (2026-12-01): every new agent is built the way the Finance Agent is built. **The flow stays the same; only the name, images, colors, instructions, and the work it does differ.**
> Author's direction (2026-12-16): Finance, HR and every new agent share **every generic feature**, look and feel included. Only the domain, the prompt and instructions, the skills and the knowledge change. The Finance AI Assistant is the mature agent: a generic feature or fix made there is carried to the other agents in the same piece of work, or recorded in the backlog (example: the FIN-65 voice fix). Each agent keeps its own images and colors (section 5); the author confirmed on 2026-12-16 that these are not part of the shared look and feel.

## 1. Common flow

```mermaid
flowchart LR
    U[User<br/>Entra ID] --> W[Assistant inside D365]
    U --> T[Teams / Copilot Studio]
    W --> A[Copilot Studio agent<br/>one per domain]
    T --> A
    A --> C[Custom connector<br/>direct to D365]
    C --> S[D365 custom service<br/>as the signed-in user]
    S --> L[(Request log)]
```

The Azure API between connector and D365 is the [Finance Agent's production option](../technical-design.md#6-api-path-built-not-deployed) and is not required for a new agent.

## 2. What stays the same, what differs

| Same for every agent | Differs per agent |
|---|---|
| Delegated sign-in; no app-only access; end-user credentials on every tool | Agent name |
| One D365 service and service group per agent; one request and response contract per operation | Operations and fields |
| Explicit single `dataAreaId`; role checked per company on **every** call, in X++ | Role names and who gets them |
| `errorCode`, `errorMessage`, `retrievedAtUtc`, `isComplete` on every response; at most 100 rows per page | Business rules |
| Every call and denial logged without business values; no data if the log cannot be written | Retention |
| Read-only first. A write needs its own approved design (the HR Agent request queue awaits that approval) | Candidate actions |
| Connector definition kept in the repository | Connector title and paths |
| Exchange rates: the `getExchangeRates` operation on the agent's service (shared class `FCC_AgentExchangeRate`, the agent's own role check and log) and the [`exchange-rates` Skill](../finance-agent/agent-texts/exchange-rates.md) (author, 2026-12-16) | The role that may call it |
| One instructions document that is pasted into Copilot Studio, starting with the [common instructions](agent-common-instructions.md) (voice, Gulf Arabic, positive framing; precedence of scope and security) | The agent's own instruction blocks |
| Assistant inside D365: movable button, resizable chat window, animation, sign-in, security rules | Title, greeting, quick actions, **images, colors**, who sees it |

## 3. Naming and folders

| Item | Pattern | HR example |
|---|---|---|
| Repository folder | `<domain>-agent/` | `hr-agent/` |
| Documents | `.github/docs/<domain>-agent/` | `hr-agent/` |
| X++ prefix | `FCC_<Domain>Agent*` | `FCC_HrAgent*` |
| Service / group | `FCC_<Domain>AgentService`, `…ServiceGroup` | `FCC_HrAgentService` |
| Roles | `FCC_<Domain>Agent<Audience>` | `FCC_HrAgentSelfService`, `FCC_HrAgentHrReader` |
| Connector | `<domain>-agent/connector/<domain>-agent-d365-direct.swagger.json` | `hr-agent-d365-direct.swagger.json` |

## 4. Shared X++ objects

| Object | Use |
|---|---|
| `FCC_AgentGuard` | Input checks and per-company role check (direct role assignments; System administrator passes) |
| `FCC_AgentAuditLog` | One request log for every agent; `Agent` tells them apart, `Subject` and `Detail` hold what differs |
| `FCC_AgentExchangeRate` | Exchange rates of the D365 currency module, direct or cross, with the `getExchangeRates` contracts; every agent's service offers it (Finance since 2026-12-16; HR not yet) |

Finance logs to the same `FCC_AgentAuditLog` since 2026-12-02 (its older table `FCC_FinAuditLog` keeps only earlier rows). `Subject` and `Detail` carry what differs per agent, so a new agent needs no new log table. Its guard class `FCC_FinanceAgentGuard` is still separate.

## 5. Assistant inside D365: one shared control

Finance and HR use the same control (`FCC_FinanceAssistantControl`, name kept because it is deployed) and the same script. Each agent has a **profile**; the widget script is never copied. Browser-tested. DEV has the shared script, style, and control class (2026-12-01); the HR profile and page file are not deployed in this form.

| Profile value | Finance | HR |
|---|---|---|
| Title | Finance Assistant | HR Assistant |
| Profile script | In the shared script | `FCC_HrAssistantProfile.js` |
| Images and colors | `FCC_FinanceAssistant*` | `FCC_HrAssistant*` (purple) |
| Quick actions | Overdue, balances, aging | By the user's HR roles in the current company |
| Who sees it | Any `FCC_Fin*` role, finance menu items, or system administrator | Any directly assigned `FCC_HrAgent*` role, or system administrator |
| Settings | `FCC_FinanceAssistantParameters` | `FCC_HrAssistantParameters` |
| Button, storage, session | Bottom right | One button higher; separate element, storage keys, sign-in page, and conversation |

A further agent needs a profile script, style sheet, images, sign-in page, settings table and dialog, access class, home page extension, and two lines in the control's page file.

## 6. Checklist for a new agent

1. Record the requirements under `.github/docs/<domain>-agent/`.
2. List the operations, the audience of each, and the fields returned. Leave out every field that is not needed.
3. Build contracts, service, privileges, duties, roles, and tests.
4. Compile; run the tests in DEV; test denial per role and company.
5. Add the connector and instructions.
6. Create the connector and agent ([setup steps](../finance-agent/direct-setup.md)).
7. Add the assistant profile with the agent's name, images, and colors.
8. Update the [documentation index](../README.md) and the other documents it affects.
