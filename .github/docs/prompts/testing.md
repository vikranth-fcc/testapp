# Testing Prompt

Use this prompt to produce a test strategy and test cases for a change. Attach the result as PR evidence (see [testing requirements](../standards/engineering.md#testing-requirements)).

## Prompt

```text
Generate a D365 Finance & Operations test strategy for: [feature/change].

Context:
- Functional spec / acceptance criteria: [link or paste AC-xx]
- Legal entities: [list]   Currencies: [list]   Personas: [roles]
- Interfaces or batch jobs involved: [list]

Produce:

1. Scope and approach – what is tested at unit, integration, functional (UAT),
   security, performance, and regression level, and what is out of scope.
2. Prerequisites – configuration, test data, users and roles, feature flags.
3. Test cases – a table with these columns:
   ID | Level | Linked AC | Preconditions | Steps | Test data | Expected result |
   Persona | Automation candidate (Y/N) | Evidence required
4. Coverage – valid, invalid, boundary, empty, duplicate, retry, authorization,
   legal-entity, multi-currency, and failure scenarios.
5. Batch/integration – restart mid-run, idempotency, replay, reconciliation, monitoring.
6. Performance – volumes, target timings, and how they are measured.
7. Regression – standard processes that could be affected.
8. Production smoke tests and rollback validation.

Do not invent environment-specific values; mark them "Author review".
```

## Finance Agent example

The Finance Agent's [test catalog](../finance-agent/testing-and-release.md#test-the-agent) and its acceptance criteria are in [functional-specification.md](../functional-specification.md#7-acceptance-criteria). Use them as a model for the level of detail expected.

## Evidence standard

Each executed test records the date, environment, tester, result, and proof (screenshot, log extract, or correlation ID). Never use production personal or financial data as test evidence.
