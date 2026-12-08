# Batch Services

> This document sets the standard for batch work in `FCC_KFASCustomization`. The agents have one on-demand job, the request log cleanup. **Author review:** the earlier class `FCC_VendorRequestController` extends `SysOperationServiceController` (asynchronous); describe it in the inventory.

## Framework

Use the SysOperation Framework for long-running work. Do not use `RunBaseBatch` for new code. Make every job restartable, idempotent, chunked, and safe to retry.

| Class | Responsibility | Naming |
|---|---|---|
| Data contract | Parameters, with `[DataContractAttribute]` / `[DataMemberAttribute]` | `<Prefix><Process>Contract` |
| Service | Business logic (the `process` method) | `<Prefix><Process>Service` |
| Controller | Dialog, defaults, batch execution mode | `<Prefix><Process>Controller` |
| Menu item | Entry point secured by a privilege | `<Prefix><Process>` |

Use `SysOperationExecutionMode::ReliableAsynchronous` or batch for work over a few seconds. Use the **batch bundling** or **top-picking** patterns to process large datasets in parallel tasks.

## Design checklist

- Define parameters, validation, query ranges, and security (a privilege on the menu item).
- Use set-based operations (`update_recordset`, `insert_recordset`) where business logic allows, with suitable indexes.
- Keep each transaction bounded to one unit of work (for example one document or one chunk). Never hold locks across external calls.
- Record progress so a restarted job skips work already done (idempotency key or status field).
- Support recurrence, batch groups, dependencies, alerts, and cancellation.
- Log correlation identifiers and actionable failure details. Never log sensitive data.
- Document expected duration, throughput, retry behavior, and reconciliation.

## Batch job inventory

| Job | Purpose | Schedule | Batch group | Owner | Restart behavior |
|---|---|---|---|---|---|
| `FCC_VendorRequestController` | **Author review** | **Author review** | **Author review** | **Author review** | **Author review** |
| `FCC_AgentLogCleanupController` (deployed to DEV 2026-12-08) | Delete [agent request log](agent-operations.md#2-what-is-tracked) entries older than the stated days (at least 30) | None; run by hand, can be set to batch | **Author review** | System administrator | One set-based delete; safe to run again |

## Testing

- Unit-test the service class directly, without the controller.
- Test interruption mid-run, then a restart: no duplicates and no missed records.
- Test with production-like volumes. Record duration and throughput.
- Test the security of a user without the privilege.

## Operations

Monitor queue health, execution time, retries, deadlocks, batch history, and capacity. Isolate high-volume workloads with batch groups, and schedule them away from finance close and master planning windows. Clean up batch history according to the retention policy.
