# Judge audit (self-review)

This was written as a strict hackathon judge would write it, after the product was built and tested.

## Scores

| Category | Score | Why |
|---|---|---|
| Problem significance | 8.5 | Wage disputes and missing welfare registration are real, frequent and costly. It is grounded in the 90-day rule of the BOCW Act. |
| Originality | 7.5 | Voice ledgers exist; tying the worker's own log to contractor confirmation and **welfare-board proof** is the fresh angle. |
| India relevance | 9 | Migrant labour, mixed languages, Kannada-speaking contractors, ₹ in Indian formats, spoken Hindi numbers. |
| Voice-first quality | 8 | Every step can be done by voice, including corrections and hands-free follow-ups. Recognition is Hindi only. |
| Product intelligence | 7 | Strong slot filling, corrections, sanity checks and sound-alike names. It is a rule engine, so open-ended talk is out of scope. |
| Actual functionality | 8.5 | The full journey works end to end in the browser; nothing is faked. |
| UX | 8 | One screen, one button, read-back chips, big fallback buttons. |
| UI aesthetics | 8 | Its own identity (paper, ink, helmet yellow); it doesn't look like a template. |
| Accessibility | 7.5 | Large targets, AA contrast, a tap equivalent for every voice step, reduced-motion support. English subtitles add clutter for the actual user. |
| Technical quality | 8 | Small, dependency-free, tested modules; CSP; escaped inputs. |
| Reliability | 7 | Depends on the browser's speech service; not yet tested on real phones or noisy sites. |
| Demo impact | 8.5 | The 85 → 90 moment and the Kannada contractor view are memorable. |
| Scalability | 6.5 | Data lives on one device; no sync or backup yet. |
| Real-world adoption | 6.5 | Contractors may resist confirming; this needs builder and NGO partners. |

## Problems found during the audit, and fixed

- While the app listened for an answer, its question faded out, so the worker couldn't read what was asked. It now stays fully visible.
- Starting to listen re-drew the screen and restarted the chip animations. It no longer does.
- On desktop, the flex layout squeezed the sample sentences into the week strip. Fixed.
- In the demo data, recent weeks were assigned to the wrong contractor, so Raju's balance said "since 3 Oct". Fixed.
- At the "replace today's entry?" question, "नहीं" opened the correction flow. It now keeps the old entry.
- The certificate's print button used an inline handler, which the security policy blocked. Fixed.
- Muted text and the WhatsApp button were below AA contrast. Both are fixed (4.9:1 and about 5:1).
- The contractor page re-played its fade-in on every tap. Removed.
- Added a web-app manifest so the app can be installed on a phone.

## Still open (not fixed, with the reason)

| Gap | Why it is not done | Next step |
|---|---|---|
| Native Bengali/Odia/Kannada voice input | The parser's vocabulary is Hindi and romanised; other scripts need their own lexicons | Add bn-IN and kn-IN lexicons after real samples from the field test |
| The voice clip is not stored (only the transcript and time) | Recording audio alongside speech recognition is unreliable on Android | Optional MediaRecorder clip on devices that support both |
| Sync and backup | Out of scope for a no-server prototype | Encrypted backup to a phone number |
| Missed-call / IVR | Needs a telephony provider and keys | Pilot phase 2 |
| Docker not run on the build machine | Docker isn't installed here | Run `docker compose up --build` once before submitting |
| Real-device and noisy-site testing | No devices available here | Test on Android Chrome before recording the demo |
| Kannada strings | Written as short, plain phrases | Have a native speaker review them |
