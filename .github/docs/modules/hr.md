# Human Resources Module

> Custom work: the [HR Agent](../hr-agent/overview.md) adds role-checked HR reads, reports, draft documents, and a request queue (compiled, not deployed).

## Processes

Worker and position administration, organizations, employment, leave and absence, benefits, compensation, performance, recruiting dependencies, payroll integration, and compliance reporting.

## Key tables

Representative tables include `HcmWorker`, `HcmEmployment`, `HcmPosition`, `HcmPositionWorkerAssignment`, organization hierarchy records, leave records, and benefit enrollment records. Treat HR data as sensitive and verify data retention rules.

## Data entities

Workers, positions, jobs, departments, legal entities, employment, leave, benefits, and compensation entities should be used through approved DMF, OData, or integration contracts.

## Forms

Worker details, positions, organization hierarchies, leave requests, benefits, compensation, employee self-service, and manager self-service pages.

## Batch jobs

Leave accrual, workflow processing, benefit eligibility, compensation updates, synchronization with payroll, and compliance extracts.

## Integrations

Payroll, identity and access management, recruiting, benefits providers, time and attendance, learning, and reporting platforms.

## Security roles

Use HR administrator, HR manager, payroll, benefits, manager, employee, and reporting roles. Apply worker-level restrictions, legal-entity scope, privacy, and segregation of duties.

## Extension opportunities

Workflow, entity and form extensions, approval rules, business events, and integration services. Minimize custom storage of sensitive personal data.

## Common customization patterns

Prefer standard worker, position, organization, leave, benefit, and workflow configuration. Document privacy, retention, consent, and masking requirements for every extension.
