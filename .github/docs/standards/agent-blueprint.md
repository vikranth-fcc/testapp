# Agent Blueprint

> Status: **Current rule**, 2026-12-01. Author's direction (2026-12-01): every new agent is built the way the Finance Agent is built. **The flow stays the same; only the name, images, colors, instructions, and the work it does differ.**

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
| Read-only first. A write needs its own approved design | Candidate actions |
| Connector definition kept in the repository | Connector title and paths |
| One instructions document that is pasted into Copilot Studio | Instructions |
| Assistant inside D365: movable button, chat, animation, sign-in, security rules | Title, greeting, quick actions, **images, colors**, who sees it |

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
| `FCC_AgentAuditLog` | One request log; the `Agent` field tells agents apart |

The Finance Agent predates these and still uses `FCC_FinanceAgentGuard` and `FCC_FinAuditLog`. Moving it is open work; do it only together with its tests.

## 5. Assistant inside D365: not yet shared

`FCC_FinanceAssistant*` has the name, images, colors, greeting, quick actions, and finance access rule written into the control, script, and style sheet. Before a second assistant is built, turn these into **one shared control with a per-agent profile**. Do not copy the script.

| Profile value | Today in Finance |
|---|---|
| Title and greeting | "Finance Assistant", vendor invoice greeting |
| Image set (launcher and eight poses) | `FCC_FinanceAssistant*.png` |
| Colors | `FCC_FinanceAssistant.css` |
| Quick actions | Overdue invoices, Top balances, Aging |
| Who sees it | Finance menu items |
| Settings (client ID, connection string, enabled, dictation) | `FCC_FinanceAssistantParameters` |

Also decide how several assistant buttons share the screen. See [the Finance Assistant](../finance-agent/assistant.md) for the behavior to keep.

## 6. Checklist for a new agent

1. Record the requirements under `.github/docs/<domain>-agent/`.
2. List the operations, the audience of each, and the fields returned. Leave out every field that is not needed.
3. Build contracts, service, privileges, duties, roles, and tests.
4. Compile; run the tests in DEV; test denial per role and company.
5. Add the connector and instructions.
6. Create the connector and agent ([setup steps](../finance-agent/direct-setup.md)).
7. Add the assistant profile with the agent's name, images, and colors.
8. Update the [documentation index](../README.md) and the other documents it affects.
