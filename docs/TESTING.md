# Testing report

Run on Windows 11, Node 26, Microsoft Edge (Chromium), November 2026.

## 1. Unit tests: `npm test`, 29 of 29 passing

| Area | What is checked |
|---|---|
| Parser | Devanagari from the recogniser; romanised Bhojpuri ("kailin", "lihlin", "dui sau"); romanised Bengali ("korechi", "duso taka") |
| Numbers | ढाई सौ = 250, dedh sau = 150, साढ़े चार सौ = 450, डेढ़ हज़ार = 1500, do hazaar = 2000, "4,000", Devanagari digits ₹२००, paune do sau = 175; "do" as the verb *give* is not read as 2 |
| Names | Sound-alike matching: raaju / Raju bhai / सुरेस सेठ |
| Intents | log, balance, send, paid (with amount), yes, no, undo, new contractor, correction with negation |
| Dialog | full flow (speak → read back → haan → saved); correction changes one field; asks only for the missing slot; new contractor → rate in words; large-advance check; bare amount → "was this an advance?"; duplicate day → replace; "no" at the replace question keeps the old entry; undo; two misunderstandings → buttons |
| Money | days × rate + overtime (rate/8 per hour) − advance; a short payment is carried forward |
| Links | the contractor link round-trips Unicode; confirming all pending days reaches exactly 90 |
| Contractor voice | "ಎಲ್ಲವೂ ಸರಿ", "सब सही है", "all correct" → confirm all; "ತಪ್ಪು" / "गलत" → asks to tap the wrong day |

## 2. Browser tests: `npm run test:e2e`, 33 of 33 checks passing

These run in real Microsoft Edge (headless) at mobile (390×844), tablet (820×1180) and desktop (1440×900) sizes.

**How voice is tested:** a headless browser has no microphone, so `SpeechRecognition` is replaced by a stand-in that returns scripted Hindi transcripts, including interim results and a `no-speech` error. Everything after speech-to-text (understanding, dialog, rendering, hands-free re-listening, spoken replies (through a stand-in Hindi voice), links, celebration, certificate) is the real app code.

Checked:
- The home screen renders; the proof ring shows 85/90 from the demo data.
- A spoken day is read back with every field, and the slot chips appear.
- A spoken correction ("नहीं, आधा दिन") changes only the day type; the follow-up is captured hands-free.
- "हाँ" saves, and today's tile updates.
- The spoken balance equals the amount on the balance card.
- The WhatsApp link contains the contractor link.
- The contractor page opens in Kannada and switches to Hindi; Send stays disabled until every day is checked.
- The contractor confirms every day by saying "ಎಲ್ಲವೂ ಸರಿ"; a spoken "ತಪ್ಪು" asks them to tap the wrong day.
- The reply import moves confirmed days from 85 to 90; the celebration appears; the certificate shows 90.
- State survives a reload.
- A new contractor flow: asks to add, takes the rate in words, reads back.
- A missing day type: asks only that, with 3 buttons; the tap fallback works; "no" at the replace question keeps the old entry.
- Two silent attempts fall back to big buttons; nonsense input gets a helpful retry.
- Menu → reset restores the demo data.
- **With no SpeechRecognition (Firefox-like):** the type bar appears, typed Hinglish works, and the mic explains the limitation.
- The desktop story panel is visible.
- A broken contractor link shows a friendly message; HTML inside a link is escaped (XSS check).
- No console errors in any of the runs.

Screenshots from the run are in `docs/screenshots/`.

## 3. Server and container checks

- `/healthz` returns `ok`; the page and JS modules are served with the correct MIME types and CSP headers.
- A path-traversal request (`/..%2f..%2fserver.js`) returns 403.
- The server was started from a folder holding only the files the Dockerfile copies (`package.json`, `server.js`, `public/`), and it served the app.

## 4. Not tested, stated honestly

- **`docker compose up --build` was not run.** Docker is not installed on the build machine. The Dockerfile is minimal (official `node:22-alpine`, no build step, no dependencies), but run it once before submitting.
- **Real microphone speech** could not be automated. Real Hindi recognition quality depends on the browser's speech service and on background noise. Test by hand in Chrome or Edge before recording the demo.
- **Spoken replies:** the headless browser has no Hindi voice, so the "replies are shown, not spoken" fallback ran in the tests. Desktop Chrome and Edge normally have a Hindi voice.
- **Android Chrome and iOS Safari** were not tested on real devices.
