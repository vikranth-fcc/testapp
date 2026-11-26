# Functional Analysis Prompt

Use this prompt to turn a business requirement into a functional design. Record the result in [functional-specification.md](../functional-specification.md).

## Prompt

```text
Act as a senior D365 Finance & Operations functional consultant.

Requirement: [requirement]
Module(s): [Finance | Procurement | Inventory | Sales | Production | HR]
Legal entities: [list]
Known constraints: [policy, deadlines, regulatory needs]

Produce a functional analysis with these sections:

1. Business outcome – one paragraph, in business language.
2. Current process – steps, actors, systems, pain points.
3. Target process – steps and actors in D365 (a Mermaid flowchart is welcome).
4. Fit-gap – a table: Requirement | Standard D365 feature | Fit / Config / Gap | Notes.
5. Configuration – parameters, setups, workflows, number sequences, dimensions.
6. Gaps – for each gap, the smallest supportable extension, and why configuration does not cover it.
7. Data – master/transaction data affected, migration needs, data entities.
8. Reports and inquiries – standard first, custom only when justified.
9. Integrations – systems, direction, frequency.
10. Security and controls – roles, duties, SoD, approvals, audit.
11. Business rules – numbered BR-xx, each one testable.
12. Acceptance criteria – numbered AC-xx, each linked to business rules.
13. Assumptions, risks, open questions.

Separate must-have behavior from preferences. Do not invent configuration values;
mark unknowns as "Author review".
```

## Quality checks before accepting the output

- [ ] Every gap has a reason why standard functionality or configuration does not fit.
- [ ] Business rules are testable (no "should be easy", "fast").
- [ ] Legal-entity, currency, and security behavior are stated explicitly.
- [ ] Open questions have an owner.
