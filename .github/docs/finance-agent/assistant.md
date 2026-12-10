# Finance Assistant: the agent inside D365

> Status: **Deployed to DEV, live test in progress**, 2026-12-10. The assistant appears in D365 and reaches the Copilot Studio service. The first live questions returned `LatestPublishedVersionNotFound`, so no answer from the agent has been verified yet.

**Contents:** [What users see](#1-what-users-see) · [Dictation](#dictation) · [Who sees it](#2-who-sees-it) · [How it works](#3-how-it-works) · [Setup](#4-setup) · [Security](#5-security) · [Testing](#6-testing) · [Limitations](#7-limitations-and-open-items) · [Timeout and availability](#8-d365-timeout-and-availability-planned)

> **Shared control** (2026-12-01): this control and script now also serve the [HR Assistant](../hr-agent/overview.md#hr-assistant-inside-d365). Finance object names, settings, and wording are unchanged, but the shared script, style sheet, and page file changed, so **repeat the Finance live tests after the next deployment**. The page file loads HR files, so deploy all assistant objects together. An open window sits above both buttons; the HR button moves aside if they would overlap.

## 1. What users see

The **Finance Assistant** is a round button on the D365 screen, at first in the bottom right corner. Selecting it opens a chat window with an animated robot.

| Action | Result |
|---|---|
| Drag the button, or the window's title bar | Moves it. The position is remembered in that browser |
| Focus the button or title bar and press the arrow keys | Moves it by 10 pixels (40 with **Shift**) |
| Drag the grip in the window's top left corner | Resizes the window, between 320 × 420 and the size of the browser. The size is remembered in that browser. Files published to DEV 2026-12-01; not yet tried there |
| Double-click the grip | Returns to the standard size |
| Focus the grip and press the arrow keys | Resizes by 20 pixels (80 with **Shift**); left and up make it larger |
| Select the button | Opens the window. The first time, the user selects **Sign in** |
| **Overdue invoices**, **Top balances**, **Aging** | Writes an editable question for the current company, its accounting currency, and today's date. Nothing is sent until the user sends it. Aging leaves the day limits to the user (BR-14) |
| First opening | Asks for the window language, each shown in its own script; the D365 user language, else the browser language, is highlighted. Not asked when the administrator offers one language |
| Globe button | Changes the window language at any time, without clearing a conversation. Arabic mirrors the window |
| **New chat** | Clears the window and starts a new conversation |
| **Close** or **Esc** | Closes the window. The conversation is kept until the page reloads |

### Dictation

**Deployed to DEV (2026-11-30), not yet tried with a microphone.** When the administrator allows it, a **Speak** button and a language list appear above the question box.

| Language | Code |
|---|---|
| Arabic, **the default** (one choice, no region) | `ar` |
| Hindi | `hi-IN` |
| Telugu | `te-IN` |
| Malayalam | `ml-IN` |
| English (the browser's own variety, else US) | `en-*` |

- The default is the user's last choice; else Malayalam when the browser lists it before any Arabic; else Arabic. All language requirements are in [language support](../standards/language-support.md).
- The words appear in the question box. **Nothing is sent until the user selects Send**, so that company codes, amounts, and dates can be checked.
- Dictation stops on **Stop**, typing, sending, choosing a suggestion or language, **New chat**, closing the window, or leaving the browser tab.
- Arabic text is shown right to left.
- It uses the browser's speech recognition (Microsoft Edge or Google Chrome). The button is hidden in a browser without it. It needs a microphone and the browser's permission.

**The audio is processed by the browser vendor's online speech service** (Microsoft in Edge, Google in Chrome), outside D365 and this solution's controls. It is therefore **off until the administrator allows it**. **Author review:** security and privacy approval for spoken finance questions, including data residency.

Only the question is dictated. An explicit window language choice also sets the dictation language. Answers come in whatever language the agent replies in. **Author review:** confirm that the Copilot Studio agent understands and answers Arabic, Hindi, and Telugu; this has not been tested.

### Files from the agent

**Deployed to DEV (2026-11-30), not yet checked against a real file from this agent.**

| What the reply contains | What the window shows |
|---|---|
| A file inside the reply, of type CSV, XLSX, DOCX, PPTX, PDF, TXT, MD, JSON, PNG, or JPG (up to about 15 MB) | A **Download** button |
| A file with an `https` address | A **Download** link. The address may require its own sign-in |
| Any other file type, or an address only the agent can reach | A note that it cannot be downloaded here |
| An unknown kind of item | A note naming the item type |

A downloaded file holds finance data outside D365. **Author review:** data-protection owner to accept file exports from the agent.

### Animation

| Situation | Picture |
|---|---|
| Opening, signed in | Laughing for a moment, then idle |
| Waiting for a question | Blinks every few seconds; sometimes looks left or right |
| The user is typing | Looks at the user and blinks |
| Waiting for the agent | Thinking, with moving dots |
| Answer received | Laughing for a moment |

In a window the user has made short, the picture becomes smaller and gives its room to the conversation during a chat.

Animation stops while the window is closed or the browser tab is hidden. When the device asks for reduced motion, the picture changes only between situations.

Source images are in `finance-agent/assets/finance-assistant/`. `scripts/build-assistant-images.ps1` makes the smaller copies used by D365.

## 2. Who sees it

All of these must be true:

1. A system administrator turned the assistant on and entered complete settings.
2. The user can open at least one of these pages:

| Area | Menu item checked |
|---|---|
| General ledger | `LedgerJournalTable3` (general journals), `LedgerTrialBalanceListPage` |
| Accounts payable | `VendInvoiceJournal`, `LedgerJournalTable5` (vendor payments) |
| Accounts receivable | `LedgerJournalTable_CustPaym` (customer payments) |
| Cash and bank | `BankAccountTable` |
| Fixed assets | `AssetTable` |

System administrators always qualify. Vendor and customer master pages are deliberately not in the list, because purchasing and sales users have them.

**Seeing the assistant grants no data access.** Questions about figures also need the **Finance Agent reader** role for the company; without it the agent answers that access is denied.

**Author review:** the finance and security owners to confirm this list.

### What each user needs

D365 finance access only shows the button. Getting answers needs every row.

| Step | Needed | Where it is granted | If missing |
|---|---|---|---|
| See the button | A page from the list above | D365 security roles | No button |
| Sign in | The D365 account; assignment to the app if the app requires it | Microsoft Entra ID | Sign-in error |
| Talk to the agent | Organization-wide end user access (chosen 2026-11-30) and a published agent | Copilot Studio **Share** | "You don't have access to talk to this bot, contact the owner." |
| Use the tools | The user's own D365 connection | Teams or Copilot Studio, once | A reply asking for a connection |
| Get figures | **Finance Agent reader** for the company | D365 security | Access denied for the company |

## 3. How it works

```mermaid
sequenceDiagram
    participant D as D365 home page (X++)
    participant W as Assistant (browser)
    participant E as Microsoft Entra ID
    participant A as Copilot Studio agent
    participant S as D365 Finance Agent service
    D->>D: Enabled, settings complete, finance access?
    D->>W: Add the control with settings, user, company, currency
    W->>E: Sign in (pop-up, first time)
    E-->>W: Token for the Power Platform API
    W->>A: Question, as the signed-in user
    A->>S: Tool call with the user's connection
    S-->>A: Authorized, bounded result
    A-->>W: Answer
```

| Component | Object |
|---|---|
| Adds the control to the home page | `FCC_DefaultDashboard_FinanceAssistant_Extension` (Chain of Command on `DefaultDashboard.init`) |
| Access and settings rules | `FCC_FinanceAssistantAccess` |
| Settings | Table `FCC_FinanceAssistantParameters`; dialog `FCC_FinanceAssistantSetup` |
| Extensible control | `FCC_FinanceAssistantControl`, `FCC_FinanceAssistantControlBuild` |
| Widget, animation, chat | Resource `FCC_FinanceAssistantControl.js`, style `FCC_FinanceAssistant.css` |
| Sign-in return page | Resource `FCC_FinanceAssistantAuth.htm` |
| Microsoft libraries | `FCC_FinanceAssistantMsal.js`, `FCC_FinanceAssistantAgentSdk.js` (see [third-party notices](../services/third-party-notices.md)) |

The widget is attached to the page itself, so it stays while the user moves between D365 pages. It is created when the home page loads. **Author review:** confirm in DEV that it also appears when a user opens D365 through a direct link to another page.

The browser connects to the agent with the Microsoft 365 Agents SDK Copilot Studio client, using delegated access. Microsoft's current guidance lists this for agents on the Microsoft Copilot harness, but an older SDK page says such agents are not yet officially supported. **Treat the connection as unproven until the live test passes.**

The assistant changes nothing in the agent or its tools: see [the overview](overview.md).

## 4. Setup

Do the steps in order, in the development environment first. Do not put the values in this repository.

### 4.1 Entra app registration

1. **Microsoft Entra ID → App registrations → New registration.** Name `Finance Assistant`, single tenant.
2. **Authentication → Add a platform → Single-page application.** Redirect URI: `https://<your D365 address>/resources/html/FCC_FinanceAssistantAuth.htm`. Leave the implicit grant boxes clear. Add one URI per D365 address.
3. **API permissions → Add a permission → APIs my organization uses → Power Platform API** → **Delegated** → `CopilotStudio.Copilots.Invoke`. Then **Grant admin consent**. If the API is not listed, an administrator creates its service principal first ([Microsoft steps](https://learn.microsoft.com/power-platform/admin/programmability-authentication-v2#step-2-configure-api-permissions)).
4. No client secret or certificate is needed. Note the **Application (client) ID** and **Directory (tenant) ID**.

### 4.2 Copilot Studio

1. Keep authentication set to Microsoft (sign-in required) and the tools on end-user credentials.
2. In **Share**, set **Organization** to **End user access**, select **Share**, then **publish** (author's decision, 2026-11-30, instead of sharing with individual users). Before this, confirm that every tool uses **end-user credentials**.
3. Open the channel for apps (**Channels → App**) and copy the **connection string** under Microsoft 365 Agents SDK.
4. Check the environment's billing: use of the agent consumes Copilot Credits.
5. Each user creates the D365 tool connection once by using the agent in Copilot Studio or Teams. The assistant window cannot complete a connection request.

### 4.3 D365

1. Build and deploy the model: see [the deployment guide](../deployment-guide.md#46-finance-assistant-in-d365).
2. As a system administrator, open **System administration → Finance Assistant setup** (or add `?mi=action:FCC_FinanceAssistantSetup` to the D365 address).
3. Enter the tenant ID, client ID, and connection string. Select **Show the assistant to finance users**. Select **Allow voice dictation** only after the privacy approval. Under **Window languages offered to users**, clear the languages to hide; at least one stays selected.
4. Reload D365.

To turn it off, clear the check box in the same dialog. Users see the change after they reload.

## 5. Security

| Control | Implementation |
|---|---|
| Who sees the button | Checked in X++ on the server; the control is not added for others |
| Data access | Unchanged: the agent's tools run as the user, and the service checks role and company |
| Identity | The sign-in must match the D365 user (network alias) and tenant; another account is refused and removed |
| Token destination | Only `https://*.environment.api.powerplatform.com/copilotstudio/…`, checked in X++ and again in the browser |
| Secrets | None. The app registration is a public client with sign-in by authorization code with PKCE |
| Token storage | Browser session storage, handled by the Microsoft sign-in library. Never logged |
| Agent replies | Written as text only; limited formatting; only `https` links are clickable, with the real address shown on hover |
| Changes to data | None possible: the assistant only chats with the read-only agent |
| Voice | Off by default; the microphone is used only after **Speak**; this solution stores no audio |
| Failures | A failed or timed-out question is never sent again automatically. A problem on the server cannot stop the home page opening |
| Setup | Only system administrators can open the setup dialog |

Conversation text is held in the page only and is lost on reload. Copilot Studio keeps its own transcripts according to the environment's settings. This solution writes no audit record of questions.

A guest user whose D365 network alias differs from their sign-in name cannot sign in.

## 6. Testing

| Test | How | Result (2026-11-30) |
|---|---|---|
| X++ compile | Isolated compile of the model | 0 errors |
| Widget, dragging, animation, rendering, languages, dictation, file downloads, sign-in rules | `finance-agent/assistant-tests/test_widget.py` in Microsoft Edge, with simulated agent and speech services | 230 checks passed for both profiles (2026-12-03) |
| Real Copilot Studio client and sign-in libraries | Same script, against a simulated endpoint; no real sign-in | Included above |
| X++ rules | `FCC_FinanceAssistantTest` and `FCC_HrAssistantTest` in DEV | 12 of 12 passed (2026-12-03) |

```powershell
python -m pip install playwright
python finance-agent/assistant-tests/test_widget.py
```

### Live tests still to do

- [ ] The button appears for a finance user and for an administrator, and not for a user without finance access.
- [ ] The button stays while moving between pages and after changing company.
- [ ] Sign-in works with a pop-up; the user's connection to the agent succeeds.
- [ ] Overdue, balance, aging, denial, and write-refusal questions give the same answers as in Copilot Studio.
- [ ] A user without **Finance Agent reader** gets a denial.
- [ ] The browser console shows no blocked requests (content security policy, pop-ups).
- [ ] With dictation allowed: each of the five choices is written correctly from a real microphone, and the agent answers correctly.

## 7. Limitations and open items

- No agent answer has been verified in the live assistant yet.
- Long answers are hard to read in the window; see the [plan](instructions.md#3-plan-for-long-answers).
- Forms, sign-in cards, and connection requests from the agent cannot be completed in the window.
- Only the public Power Platform cloud is accepted.
- Settings apply to all companies.
- Window texts are not D365 labels. The translations are drafts that no native speaker has reviewed; HR texts are English only ([language support](../standards/language-support.md)).
- The window languages are deployed to DEV (2026-12-03) and not yet checked in a D365 browser session.
- The use of Microsoft and Dynamics 365 logos in the artwork was approved by the author (2026-12-02). **Author review:** approve the name "Finance Assistant".

## 8. D365 timeout and availability (planned)

Requested by the author on 2026-12-10 for both assistants (shared script). **Not built.**

**Wanted:** an assistant shows only while the user's D365 session is alive and D365 is reachable.

**Today:** the widget is attached to the page, keeps its own sign-in token, and has no D365 session or connection check. From the code, an open page would keep a usable assistant after D365 times out or goes down; not observed. Keys typed in the assistant do not reach D365.

D365's inactivity timeout is set in **System parameters** (5 to 60 minutes, default 30) and users get a countdown before it ends ([Microsoft guidance](https://learn.microsoft.com/dynamics365/fin-ops-core/dev-itpro/sysadmin/session-idle-timeout)). No documented client event for extensible controls was found.

| Step | Work |
|---|---|
| 1 | In DEV with a 5-minute timeout, record what happens to the page and the assistant at timeout, sign-out, and lost connection, with several tabs |
| 2 | Pass the D365 timeout value to the control |
| 3 | Track activity across tabs; at timeout or sign-out, close the window, clear the conversation and token, and hide the button |
| 4 | Hide while the browser is offline or D365 does not answer. The check must not renew the D365 session |
| 5 | Show again when D365 loads with a new session; add browser tests |

**Author review:** should typing in the assistant count as D365 activity? Proposed: no, so the D365 timeout stays unchanged. This does not apply to the agent in Teams, which runs outside D365.
