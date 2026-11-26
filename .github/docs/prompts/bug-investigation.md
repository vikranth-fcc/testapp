# Production Bug Investigation Prompt

Use this prompt for root-cause analysis of a D365 F&O or Finance Agent incident. Check [troubleshooting.md](../troubleshooting.md) for known issues first.

## Prompt

```text
Investigate this D365 Finance & Operations issue.

Symptoms: [what the user saw, exact error text]
First seen: [date/time + time zone]   Still occurring: [yes/no]
Company: [dataAreaId]   User/role: [role, not personal details]
Correlation ID / batch job ID / message ID: [id]
Recent changes: [deployments, configuration, data loads in the last 7 days]

Work through:

1. Timeline – events from logs, batch history, infologs, integration messages,
   Application Insights, and deployment history, in UTC.
2. Scope – which users, companies, documents, and interfaces are affected; since when.
3. Reproduction – reproduce safely in a non-production copy with representative data.
4. Classification – configuration | standard behavior | extension | integration |
   platform | data.
5. Root cause and contributing factors – evidence for each claim.
6. Impact – data impact (records, amounts), security impact, financial-close impact.
7. Containment – the immediate action to stop further damage (for example disable the
   batch job, or disable the connector through DLP).
8. Data correction – the approved method (DMF, standard journals, a correction
   script reviewed and run through a deployable package). Never edit the
   production database directly.
9. Permanent fix – code or configuration change, with regression tests.
10. Prevention – monitoring, alerts, and test gaps to close.
11. Communication – who is told what, and when.

Separate confirmed facts from hypotheses.
```

## Severity and response

| Severity | Example | Response |
|---|---|---|
| Sev 1 | Data exposed across companies; posting corrupt; close blocked | Contain immediately; security/finance owner engaged |
| Sev 2 | Key process failing with no workaround | Same business day |
| Sev 3 | Failure with a workaround | Next release |
| Sev 4 | Cosmetic | Backlog |

After a Sev 1 or Sev 2 incident, write a blameless post-incident review and add the lessons to [troubleshooting.md](../troubleshooting.md).
