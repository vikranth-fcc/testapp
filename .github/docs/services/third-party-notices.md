# Third-party notices

Libraries copied into the model so that the [Finance Assistant](../agents/finance-assistant.md) loads them from D365 itself. Each copy differs from the published file only by an added header comment and a removed source map reference.

| Model resource | Package (npm) | File in the package | SHA-256 of the published file | License |
|---|---|---|---|---|
| `FCC_FinanceAssistantMsal.js` | `@azure/msal-browser` 4.30.0 (long-term support) | `lib/msal-browser.min.js` | `2b580165064a6a4ec041ebd44832299172688a23a42c3b81d65314799dba04eb` | MIT, Microsoft Corporation |
| `FCC_FinanceAssistantAgentSdk.js` | `@microsoft/agents-copilotstudio-client` 1.10.2 | `dist/src/browser.mjs` | `d08e372a201e9dc749cb1435e9a11eb345e4ffeff360d14a54a5f1303123fd59` | MIT, Microsoft Corporation |

`msal-browser` includes `@azure/msal-common` (MIT, Microsoft Corporation).

The agent client bundle also contains:

| Package | License |
|---|---|
| `rxjs` | Apache-2.0 |
| `@opentelemetry/api`, `@opentelemetry/api-logs` | Apache-2.0 |
| `zod` | MIT |
| `eventsource-client`, `eventsource-parser` | MIT |
| `debug`, `ms` | MIT |
| `@noble/hashes` | MIT |
| `tslib` | 0BSD |

**Author review:** confirm that these notices, including the full license texts and copyright lines of the bundled packages, meet your organization's rules before distribution.

## Updating a library

1. Download the new package version from npm and verify its published integrity value.
2. Copy the file over the model resource, keeping the header comment, and update this table.
3. Run `finance-agent/assistant-tests/test_widget.py` and repeat the live sign-in test.

## Revision history

| Date | Change |
|---|---|
| 2026-11-30 | First version. |
