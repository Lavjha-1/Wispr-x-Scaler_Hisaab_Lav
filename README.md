# Hisaab: the worker's own register, spoken

**India Runs on Voice, Round 2 · Theme: Livelihoods and small business**

On Indian building sites, the only record of a daily-wage worker's days, overtime and advance is the contractor's notebook. On payday the worker cannot argue, and later they cannot prove the **90 days of work in 12 months** that registration with their state's Construction Workers Welfare Board requires (BOCW Act, 1996, Section 12).

Hisaab lets the worker keep their own record **by speaking for ten seconds after work**, in the way they actually talk:

> "आज राजू ठेकेदार के साइट पे पूरा दिन काम किया, 200 एडवांस लिया"
> (*Aaj Raju thekedar ke site pe pura din kaam kiya, 200 advance liya*)

Hisaab reads it back ("आज, राजू जी, पूरा दिन, ₹200 एडवांस। सही है?"), the worker says **"हाँ"**, and the day is saved. On payday they ask **"राजू जी का कितना बनता है?"** and hear the exact amount. One WhatsApp link lets the contractor confirm **by voice in Kannada** ("ಎಲ್ಲವೂ ಸರಿ", "all correct"), or with a tap per day, also in Hindi or English. At 90 confirmed days Hisaab prepares a work record for the welfare board application.

![Hisaab on desktop](docs/screenshots/00-desktop.png)

---

## Run it (one command)

```bash
docker compose up --build
```

Then open **http://localhost:8080** in **Chrome or Edge** and allow the microphone.

No API keys, no accounts and no environment variables are needed.

Without Docker (Node 18 or newer, no `npm install` needed):

```bash
node server.js        # http://localhost:8080
```

> The microphone only works on `localhost` or over HTTPS (a browser rule). To try it on a phone, use the deployed HTTPS link, or open the app from `localhost` on that phone.

---

## The core flow (about 60 seconds)

1. **Speak the day.** Tap the yellow mic (or press Space on desktop) and say:
   *"आज राजू ठेकेदार के साइट पे पूरा दिन काम किया, 200 एडवांस लिया"*
2. **Check the read-back.** It is spoken aloud and shown as chips: date, contractor, full or half day, overtime, advance. The mic opens again by itself for the answer.
3. **Correct by voice.** *"नहीं, आधा दिन"* changes only the day type. Then say *"हाँ"*.
4. **Ask on payday.** *"राजू जी का कितना बनता है?"* gives days × rate + overtime − advance, spoken, with a day-by-day card.
5. **Send to the contractor.** *"राजू जी को हिसाब भेजो"* prepares a WhatsApp message with a link. For a single-device demo, tap **Open as contractor (demo)**.
6. **The contractor confirms, by voice.** The page opens in Kannada, with Hindi and English toggles. Tap the mic and say **"ಎಲ್ಲವೂ ಸರಿ"** ("all correct"), or tap ✓ per day. Saying "ತಪ್ಪು" ("wrong") asks them to tap the wrong day. For a single-device demo, tap **Back to Ramesh's phone (demo)**.
7. **90 days.** The confirmed days jump from 85 to **90**, a celebration appears, and **the certificate** (a printable work record, saved as PDF) is ready.

The demo starts with **clearly labelled sample data**: a worker named Ramesh, contractors Raju and Suresh, and about 4 months of history. Use **Menu → Reset demo** to start again.

### Other things to try
| Say | What happens |
|---|---|
| "कल सुरेश भाई के यहाँ आधा दिन, 2 घंटा ओवरटाइम" | Yesterday, half day, 2 h overtime |
| "आज मोहन ठेकेदार के यहाँ पूरा दिन" | Unknown name: asks to add a new contractor, then "रोज़ का कितना?" ("साढ़े छह सौ" = ₹650) |
| "आज राजू के यहाँ गया था" | Day type missing: asks only that, with three big buttons |
| "ढाई सौ एडवांस लिया" | Spoken numbers: ढाई सौ = 250, डेढ़ हज़ार = 1500, साढ़े चार सौ = 450 |
| "आज राजू के यहाँ पूरा दिन, दो हज़ार एडवांस" | Sanity check: the advance is more than two days' pay. Is that right? |
| "राजू जी से 2000 मिल गया" | Records the payment. If it is short, the gap is carried to the next payday |
| "हटाओ" | Undoes the last saved day |
| *(silence twice)* | Falls back to big Full / Half / No work buttons |

---

## What is real, and what is not

| | |
|---|---|
| **Real** | Speech to text through the browser's built-in recogniser (`hi-IN`), and spoken replies through the browser's built-in Hindi voice |
| **Real** | Understanding of Devanagari, Hinglish and romanised Bhojpuri/Bengali; slot filling, follow-up questions, corrections and spoken numbers. This is a **deterministic, on-device rule engine**, not an LLM |
| **Real** | Money math, persistence (`localStorage`), WhatsApp share links (`wa.me`), contractor confirmation links, and the printable record |
| **Demo** | Sample history for Ramesh. Both the worker and the contractor screens can run on one device for the demo |
| **Not built** | Missed-call/IVR for keypad phones, any welfare-board integration, and accounts or sync across devices |

- **Privacy:** Hisaab has no backend database. All records stay on the worker's phone. Contractor links carry only the days being confirmed. The browser's speech service (for example Google's in Chrome) processes the audio to produce text.
- **Languages:** voice input is tested with Hindi (`hi-IN`), which also handles Hinglish and much Bhojpuri-style speech. Romanised Bengali phrases are understood when typed. Native Bengali, Odia and Kannada *voice* input is not implemented yet. The contractor page is in Kannada, Hindi and English, and the Kannada strings should be reviewed by a native speaker.

---

## Architecture

```
public/
  index.html        page shell + desktop story panel
  styles.css        design system (paper / ink / helmet-yellow), mobile first
  js/
    voice.js        Web Speech API: recognition (hi-IN, 4 alternatives) + speech synthesis
    nlu.js          Devanagari→Latin transliteration (with schwa deletion), normalisation,
                    spoken-number parser, sound-alike name matching, intent + slot extraction
    dialog.js       conversation state machine: read-back, follow-ups, corrections,
                    duplicates, sanity checks, balance, payments, undo
    store.js        data model, demo seed, wage math, 90-day count, share-link encoding
    contractor.js   contractor confirmation page (kn/hi/en) and reply import
    app.js          UI: stage, slot chips, week strip, accounts, dock, celebration, certificate
server.js           zero-dependency static server with security headers (CSP, nosniff)
tests/              unit tests (node --test)
e2e/run.mjs         browser tests in real Microsoft Edge via playwright-core
```

**Voice pipeline:** mic → browser recogniser returns up to 4 alternatives → `pickBest` chooses the one the parser understands most → the dialog engine updates the draft or asks one follow-up → the reply is spoken and shown → if a question was asked, the mic re-opens hands-free.

**Why no LLM:** the demo must run with no keys, offline-capable logic, and predictable money math. The domain is narrow (date, contractor, day type, overtime, advance), so a careful rule engine is accurate, fast and testable. An LLM could later handle open-ended speech behind the same `respond()` interface.

**Sharing without a server:** the contractor link encodes the pending days (base64url JSON) in the URL fragment, which is never sent to a server. The contractor's answers come back the same way.

---

## Tests

```bash
npm test                         # 29 unit tests: parser, numbers, dialog, money, links
cd e2e && npm install && cd ..   # playwright-core only (uses installed Microsoft Edge)
npm run test:e2e                 # 33 browser checks, screenshots → docs/screenshots/
```

The browser tests replace the microphone with a stand-in recogniser that returns scripted Hindi sentences. Everything after speech-to-text is the real app. See [docs/TESTING.md](docs/TESTING.md).

---

## Deploying a live link (optional)

The app is static (`public/`). Any static HTTPS host works:
- **Vercel / Netlify:** set the output or publish directory to `public`, with no build command.
- **GitHub Pages:** publish the `public` folder.

HTTPS is required for the microphone.

## Troubleshooting

| Problem | Fix |
|---|---|
| Mic button is grey / "Voice needs Chrome or Edge" | Firefox has no speech recognition. Use Chrome or Edge, or type with the keyboard button |
| "Microphone permission was blocked" | Click the lock icon in the address bar → allow microphone → reload |
| Replies are shown but not spoken | The browser has no Hindi voice. On Windows, add Hindi under Settings → Time & language → Speech. Chrome includes "Google हिन्दी" |
| Mic does not work on a phone over `http://<ip>:8080` | Browsers block the mic on plain HTTP. Use the HTTPS deployment |
| Want a clean start | Menu (⋯) → Reset demo data |

## Pitch and demo material

- Pitch deck: [docs/Hisaab-pitch-deck.pdf](docs/Hisaab-pitch-deck.pdf) (source: [docs/PITCH_DECK.md](docs/PITCH_DECK.md))
- Video handoff: [DEMO_STORY.md](DEMO_STORY.md), [DEMO_VOICEOVER.md](DEMO_VOICEOVER.md), [DEMO_SHOTLIST.md](DEMO_SHOTLIST.md), [DEMO_RECORDING_GUIDE.md](DEMO_RECORDING_GUIDE.md), [DEMO_AI_VIDEO_AGENT_PROMPT.md](DEMO_AI_VIDEO_AGENT_PROMPT.md)

## Limitations

- One device per worker, with no backup or sync. Clearing browser data clears the record.
- Contractor confirmation is a soft signal. It is not a legally verified signature.
- The welfare-board rules come from the BOCW Act, 1996, Section 12. The **Code on Social Security, 2020** is replacing that Act, so the exact proof that boards accept should be checked state by state.
- The rule engine understands the vocabulary of this task, not open conversation.

MIT licence.
