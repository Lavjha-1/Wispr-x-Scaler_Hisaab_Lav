# Pitch deck: slide by slide

The built deck is [Hisaab-pitch-deck.pdf](Hisaab-pitch-deck.pdf) (15 slides, 16:9). It is generated from [pitch/deck.html](pitch/deck.html) with `node e2e/make-deck.mjs`. The judges "read the words, not the pictures", so every slide makes its point in text, and the screenshots support it.

**Visual direction:** warm paper (#F3EFE6), ink (#1B1A17), safety-helmet yellow (#FFC21A) as the single accent, and brick (#B4461D) for labels. Big, confident headlines with one highlighted phrase. Real app screenshots only. Dark slides for the title, the insight and the close.

| # | Slide | Key message |
|---|---|---|
| 1 | Title | Hisaab: the worker's own register, spoken. Ten seconds of speech → a record that settles payday and proves 90 days. |
| 2 | Problem | On payday the only record is the contractor's notebook. "तुमने 5 दिन किए, 6 नहीं।" One site holds many languages. |
| 3 | Why it matters | The welfare money exists; the proof doesn't. 90 days (BOCW Act Sec. 12) · ~5.7 crore registered (PIB, Aug 2024) · ₹38,209 crore with boards (Rajya Sabha, 2022). |
| 4 | Users | The worker (illustrative persona) and the contractor: needs, languages, devices. |
| 5 | Insight | A fair record must be made by the worker, on the day, in their words, and agreed by the contractor in theirs. Typing is a wall; speech is how sites work; voice bridges languages. |
| 6 | Product | Four real screens: read-back, payday, Kannada confirmation, 90 days. |
| 7 | Core flow | Speak → confirm or correct → ask on payday → send for confirmation → proof at 90. Built for real speech. |
| 8 | How it works | Pipeline: mic → understand → dialog → reply → record. Deterministic on purpose. Tests and Docker. |
| 9 | When things go wrong | Noise, missing pieces, unknown names, suspicious numbers, duplicates, undo, no mic. |
| 10 | Honest scope | Real / demo / not yet. The record is supporting proof, not an official certificate. |
| 11 | Dependencies and risk | Browser speech, Hindi voice, WhatsApp, smartphones, state board rules (Code on Social Security, 2020). Main risk: contractors don't confirm, and how we mitigate it. |
| 12 | Launch plan | Field test (2 sites, 50 workers) → pilot (10 sites, 500) → board/union partnership, more cities. Free for workers; revenue from builders and NGOs. |
| 13 | Metrics | Pilot targets: daily use, speed, confirmation rate, disputes, welfare applications. Clearly labelled as targets. |
| 14 | Close | "Every day worked should count." Run command. |
| 15 | Sources | Act, PIB, Rajya Sabha; demo data disclaimer. |

**Before submitting:** open the two government sources and confirm the figures and links, since policy numbers change.
