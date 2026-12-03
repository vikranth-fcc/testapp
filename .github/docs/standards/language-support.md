# Language support in the chat window and the agents

> Status: **Deployed to DEV, not yet checked in D365**, 2026-12-03. Open work is in the [handoff](../handoff.md#open-work-window-language-and-the-language-switch). The single place for the Arabic and Malayalam requirements, with Hindi, Telugu, and English. Arabic is one entry without a region (author, 2026-12-02). The window and dictation are tested in a browser with simulated services. **Nothing has been tried with a real microphone or a Copilot Studio agent in these languages.**

**Contents:** [Requirements](#1-requirements) · [Dictation languages](#2-dictation-languages) · [Display](#3-display) · [Replies](#4-replies-from-the-agent) · [Privacy](#5-privacy) · [Tests and state](#6-tests-and-state) · [Open decisions](#7-open-decisions)

Applies to the [Finance Assistant](../finance-agent/assistant.md#dictation) and to the HR Assistant, which share the same control and language list.

## 1. Requirements

| ID | Requirement | State |
|---|---|---|
| LN-01 | A user can dictate a question in Arabic, Malayalam, Hindi, Telugu, or English. Arabic is one choice, with no region shown | Deployed to DEV |
| LN-02 | Arabic is the starting language, unless the user chose another, or the browser lists Malayalam before any Arabic | Deployed to DEV |
| LN-03 | The user's last language choice is remembered in that browser | Built |
| LN-04 | Dictated words go into the question box; nothing is sent until the user sends it | Built |
| LN-05 | Arabic text, in questions and replies, is shown right to left; other text left to right, decided per paragraph | Built |
| LN-06 | The agent replies in the user's language: White Gulf Arabic, everyday spoken Malayalam in Malayalam script (also for Manglish), or the language itself for English, Hindi, and Telugu | Written in the [common instructions](agent-common-instructions.md); **not pasted into an agent, not tested** |
| LN-07 | The agent understands Gulf dialects, MSA, Malayalam, Manglish, and voice-dictation typos, and keeps technical and Gulf work terms in English | Same as LN-06 |
| LN-08 | Dictation is off unless an administrator allows it | Built |
| LN-09 | Screen texts (buttons, greeting, errors) in Arabic, Hindi, Telugu, Malayalam, and English | **Built; texts are drafts.** `finance-agent/assistant-text/strings.json` holds the window texts and the Finance greeting, placeholder, footer, and suggestions; `scripts/build-assistant-text.py` checks them and writes them into the shared script. The HR Assistant shows translated window texts around English HR texts. **Open:** no native speaker has reviewed the drafts (OD-LN-1); HR texts are not translated (OD-LN-4) |
| LN-10 | An administrator can switch each language on or off in the setup dialog of each assistant; empty means all; with one language there is no picker; a language that is off is never offered in the picker or the dictation list | Deployed to DEV 2026-12-03 (`EnabledLanguages` on both settings tables); X++ tests passed; setup dialogs not yet checked |
| LN-11 | On first open the user chooses the window language (each language shown in its own script) and can change it any time with a globe button. One choice drives the texts, the quick questions, and dictation. The D365 user language, then the browser language, is suggested | Deployed to DEV 2026-12-03; browser tested; not yet checked in D365 |
| LN-12 | Arabic mirrors the window (title bar, buttons, bubbles, question box). The resize grip stays in the top left corner | Deployed to DEV 2026-12-03; browser tested; not yet checked in D365 |

## 2. Dictation languages

| Language | Code | Notes |
|---|---|---|
| Arabic, **default** | `ar` | The speech service gets the browser's own Arabic variety (for example `ar-AE`) when the browser lists one, otherwise `ar-KW`. The user never chooses a region |
| Hindi | `hi-IN` | |
| Telugu | `te-IN` | |
| Malayalam | `ml-IN` | Dictation produces Malayalam script. Speech typed in English letters (Manglish) is not dictated as such; the agent still reads Manglish that is typed |
| English | the browser's English, else `en-US` | |

Starting language, in order: the saved choice; Malayalam if the browser lists it before any Arabic; Arabic. A choice saved with the earlier regional list is ignored.

The browser's speech recognition decides what it can hear. If the browser does not support a language, the window says so and nothing is lost. **Author review:** confirm in Microsoft Edge that each language works; support is a browser and service matter, not something this solution controls.

## 3. Display

- Each paragraph, list, table, and the question box take their direction from their own content. An Arabic reply is right to left even when the page is not.
- Malayalam, Hindi, and Telugu show in the system's fallback fonts (on Windows, Nirmala UI). **Not yet visually checked in Edge.**

## 4. Replies from the agent

Language and tone are set by the [common instructions](agent-common-instructions.md), pasted first in each agent. They never override scope, security, accuracy, or read-only use. The window shows whatever the agent writes.

## 5. Privacy

Dictated audio is processed by the browser vendor's speech service, outside D365, in every language. See [security](../services/security.md#finance-assistant-inside-d365). Typed questions, and the agent's replies, follow the Copilot Studio environment's settings.

## 6. Tests and state

| Check | Result (2026-12-03) |
|---|---|
| Browser tests, `finance-agent/assistant-tests/test_widget.py` (simulated speech and agent): dictation languages; first-open choice; window texts and quick questions in each language; Arabic mirroring; globe; saved choice; disabled languages; D365 language suggestion; HR window | 230 checks passed |
| Agent question set, [`multilingual-questions.csv`](../../../finance-agent/assistant-tests/multilingual-questions.csv): 30 questions in the five languages and Manglish, with the expected tool and reply language, for the Copilot Studio **Evaluate** tab | Written; **not run**. The non-English questions are drafts |
| Real microphone in each language (see below), Malayalam rendering, native-speaker reading of replies | **Not done** |
| Agent replies in Arabic, Malayalam, Manglish, Hindi, Telugu | **Not done**; needs the common instructions pasted and published |

## 7. Open decisions

| ID | Question | Owner |
|---|---|---|
| OD-LN-1 | Who reviews the draft Arabic, Hindi, Telugu, and Malayalam texts and questions? | Author |
| OD-LN-2 | Is the language list right? Add or remove, for example Urdu or Tamil | Author |
| OD-LN-3 | Privacy approval for spoken questions in every language (LN-08) | Security owner |
| OD-LN-4 | Translate the HR Assistant greeting, placeholder, footer, and suggestions? | Author |
