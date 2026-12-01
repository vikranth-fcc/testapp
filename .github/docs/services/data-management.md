# Data Management Services

> This document sets the standard for data entities and DMF. The model has one earlier custom entity, `FCC_VendRequestEntity` (see [data model](../data-model.md#14-earlier-objects-in-the-same-model) and its [security finding](security.md#findings-in-earlier-model-objects)). No DMF projects are defined in this repository.

## Scope

The Data Management Framework (DMF) supports migration, recurring imports and exports, staging, validation, execution, and package history. Data Entities provide governed business contracts for master, reference, and transactional data. Public entities are also the OData surface for integrations. The Finance Agent uses a custom service instead.

## Choosing an approach

| Scenario | Use |
|---|---|
| One-off migration / cutover load | DMF import project with a data package |
| Recurring file-based exchange | Recurring Integrations or the Package REST API |
| Low-volume real-time read/write | OData on a public entity |
| Read-only reporting extract | Export to Data Lake / Synapse Link, or a BYOD export project |

## Building a custom entity

- Extend a standard entity first. Create a new one only when the standard contract cannot meet the need.
- Set `IsPublic=Yes` only if OData access is required, and give it a stable `PublicEntityName` / `PublicCollectionName`.
- For read-only entities, set `IsReadOnly=Yes`, and secure the entity with a view privilege.
- Define a natural key. Do not use `RecId` as the integration key.
- Set `DataManagementEnabled` and the staging table only when DMF is needed.

## Delivery guidance

Define the source of truth, field mapping, defaulting, legal-entity behavior, number sequence handling, dependencies, volume, restart strategy, validation, and reconciliation. Load reference and master data before dependent transactions. Use templates and repeatable packages, not manual edits.

### Recommended load sequence

1. Shared reference data (currencies, units, countries).
2. Legal-entity setup (parameters, number sequences, financial dimensions).
3. Master data (main accounts, customers, vendors, products, workers).
4. Open balances and open transactions.
5. Validation and reconciliation sign-off.

## Data quality

Validate mandatory fields, dimensions, units, currencies, dates, duplicates, inactive records, and referential dependencies. Mask sensitive data in non-production. Keep execution logs, and reconcile source counts, target counts, rejects, and totals.

### Reconciliation template

| Entity | Source count | Staged | Inserted / updated | Rejected | Totals match | Signed off by |
|---|---|---|---|---|---|---|
| | | | | | | |

## Operations

Monitor recurring jobs, staging errors, package history, throttling, and failed records. Assign an owner and an approved remediation path for rejected data. Clean up staging tables according to the retention policy.
