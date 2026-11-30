# Production brief for an AI video agent: "Hisaab" product demo (≤ 3:00)

Copy everything below this line into the video agent. It is self-contained.

---

## 0. Your job

Produce a **2:55 cinematic product-demo video** for a hackathon submission (India Runs on Voice, a voice-first product challenge). It will be uploaded to YouTube as unlisted. Output: **1920×1080, 30 fps, H.264 MP4, stereo AAC, under 3:00 (target 2:55)**, plus an SRT subtitle file.

You will receive **real screen recordings of the working app** (files listed in §9). **Use them as they are for every product moment. Never generate, redraw, or "improve" the app's screens, and never invent features.** You may generate the human, cinematic scenes (marked GEN) and the motion graphics (MG).

## 1. The product

- **Name:** Hisaab (Hindi: हिसाब, "the account/tally"). Pronounced "hi-SAAB".
- **What it is:** a voice-first wage diary for daily-wage **construction workers** in India, running in a phone's web browser.
- **Problem:** on Indian building sites, the only record of a worker's days worked, half days, overtime and cash advances is the **contractor's (thekedar's) register**. On payday, if the contractor says "you did 5 days, not 6", the worker cannot prove otherwise. The same missing record keeps workers from registering with their state's **Construction Workers Welfare Board**, which requires **90 days of construction work in the preceding 12 months** (BOCW Act, 1996, Section 12) and offers accident cover, pension and children's scholarships.
- **Target user:** a migrant construction worker, for example "Ramesh", 30s, from Bihar, speaking Bhojpuri/Hindi mixed with site English ("site", "advance", "overtime"). He cannot read or write comfortably, uses a cheap Android phone and WhatsApp voice notes, and is tired, with dusty hands, at the end of a shift. Secondary user: the contractor, who reads Kannada or Hindi.
- **Value proposition:** *ten seconds of speech after work becomes the worker's own record*. It settles payday, and 90 contractor-confirmed days become proof for the welfare board.
- **Why voice-first:** typing is impossible for this user, not just slower. Sites run on talk and voice notes. Voice also bridges languages: the worker speaks Hindi, the contractor confirms in Kannada.

## 2. What the app actually does (the only things you may show or claim)

1. The worker taps a big **yellow mic button** and speaks a sentence in Hindi, e.g. "आज राजू ठेकेदार के साइट पे पूरा दिन काम किया, दो सौ एडवांस लिया" ("Today I worked a full day at Raju contractor's site, took 200 advance").
2. The app shows the live transcript, then **reads back in a Hindi voice** and shows "chips": date · contractor · full/half day · overtime · advance. It asks "सही है?" ("Is that right?"). The mic re-opens by itself for the answer.
3. Spoken **correction**: "नहीं, आधा दिन" ("No, half day") changes only that chip. "हाँ" ("Yes") saves the day ("दर्ज हो गया" = "Saved"), and today's tile in the week strip fills in.
4. **Payday question:** "राजू जी का कितना बनता है?" ("How much does Raju owe me?"). The app speaks days × daily rate + overtime − advance, and shows a balance card with day rows and a big total.
5. **Send to the contractor:** "राजू जी को हिसाब भेजो" ("Send the account to Raju"). A card with a green **WhatsApp** button appears; it shares a link.
6. **Contractor's page** (opened from the link, no app or account needed) is in **Kannada** (with Hindi/English toggles). It lists each day with ✓ ಸರಿ (correct) / ✗ ತಪ್ಪು (wrong), and "ಎಲ್ಲವೂ ಸರಿ" (all correct) and "ಉತ್ತರ ಕಳುಹಿಸಿ" (send reply) buttons.
7. **Back on the worker's phone:** "Confirmed days: 85 → 90". A celebration ("बधाई हो! 90 दिन पूरे।" = "Congratulations! 90 days complete.") is spoken, and a printable **work record** lists every confirmed day, stating it is a *supporting record, not an official government certificate*.
8. **Robustness:** after two silent tries it shows big Full day / Half day / No work buttons; an unknown name prompts "new contractor? add them?" and asks the daily rate; spoken numbers like "ढाई सौ" (two and a half hundred) become ₹250.
9. A **dark card at the top** shows a ring with confirmed days out of 90.

**Do not show or claim:** phone-call/IVR use, government or welfare-board integration, approval by any board, Bengali/Odia/Kannada *voice input*, AI chat, user counts, testimonials, or any results from real users (the pilot has not happened). Names in the app (Ramesh, Raju, Suresh, Mohan) are **demo data**.

## 3. Story arc and timeline (2:55)

| # | Time | Type | Scene |
|---|---|---|---|
| 1 | 0:00–0:09 | GEN | **Cold open.** Golden-hour dusk at a half-built concrete apartment block in Bengaluru (exposed rebar, scaffolding, a cement mixer). Extreme close-up of a worker's cement-dusted hand counting six on his fingers. |
| 2 | 0:09–0:20 | GEN | **The register.** Over-the-shoulder shot of a contractor (40s, moustache, checked shirt) holding a worn spiral register, finger on a column of tally marks. Cut to the worker's face: tired, quiet, accepting. Several other workers wait in line, slightly out of focus. |
| 3 | 0:20–0:27 | GEN | **He talks all day.** Night, a simple shared room with a bare bulb. The same worker sits on a mat, holding a black Android phone, pressing to record a WhatsApp voice note. |
| 4 | 0:27–0:42 | MG | **The 90 days.** On a warm paper background (#F3EFE6), a grid of 365 small rounded squares. 90 squares fill in safety-helmet yellow (#FFC21A), one by one, quickly. Label: "90 days of work in 12 months". Then three line icons: shield (accident cover), sunset (pension), book (scholarships). Small source line: "BOCW Act, 1996 · Section 12". |
| 5 | 0:42–0:50 | GEN → REC | **Reveal.** The worker's dusty hand raises the phone toward camera; match-cut to the **real app home screen** in a black phone frame on #F3EFE6. Title "Hisaab · हिसाब" fades in beside it. |
| 6 | 0:50–1:04 | REC | **Speak the day** (recording A, first part). Tap the mic → listening rings → transcript → spoken read-back with chips. |
| 7 | 1:04–1:26 | REC | **Correct and save** (recording A, rest). "नहीं, आधा दिन" → only the day chip changes (add a callout arrow: "Only this changed") → "हाँ" → saved; the week tile glows. |
| 8 | 1:26–1:42 | REC | **Payday** (recording B). The question, the spoken answer, the balance card; slow push-in on the total. |
| 9 | 1:42–1:52 | REC | **Send** (recording C, first part). The spoken command → the card with the green WhatsApp button → transition to the contractor page. |
| 10 | 1:52–2:00 | REC | **Contractor confirms** (recording C, rest). The Kannada page; "All correct"; "Send reply". Top-left label: "The contractor's phone · Kannada". |
| 11 | 2:00–2:20 | REC | **85 → 90** (recording D). The confirmation screen, the celebration overlay with its spoken line, then the work record scrolling. |
| 12 | 2:20–2:30 | REC | **Built for real sites** (recording E): three 3-second cuts with captions: "Noisy? Big buttons." · "New contractor? It asks." · "ढाई सौ = ₹250". |
| 13 | 2:30–2:47 | MG | **Scale.** A minimal outline map of India in ink (#1B1A17) on paper; small yellow dots appear across states. Counter animates to "~5.7 crore construction workers registered with welfare boards". Source line: "Ministry of Labour & Employment / PIB, Aug 2024 (as on 30.06.2024)". Then three cards: "Bengaluru pilot" · "10 sites" · "500 workers". |
| 14 | 2:47–2:55 | GEN → MG | **Close.** The same worker sits on a stack of bricks at the end of a shift, speaks briefly into his phone, then smiles slightly. Fade to an end card: yellow rounded-square logo with a black checkmark, "Hisaab", and the line **"Every day worked should count."** |

## 4. Narration (exact; Indian-English narrator, warm, calm, conversational, about 140 wpm)

- 0:04 "Six days. That's what Ramesh counted this week."
- 0:09 "The register says five. And the register is the only record there is."
- 0:14 "On building sites across India, the contractor writes the days, the overtime, the advance. The worker just accepts it."
- 0:20 "Ramesh can't fill a form. But he talks all day, and he sends voice notes home every night."
- 0:27 "That missing record costs him twice. To register with his state's welfare board, for accident cover, pension, his children's scholarships, he has to show ninety days of work in a year."
- 0:36 "He has no way to show it. So we gave him one he can use: his voice."
- 0:42 "This is Hisaab. Ten seconds after work, in his own words."
- 1:04 "It reads everything back. Wrong? Just say so."
- 1:22 "Only the part he corrected changed. No forms, no typing."
- 1:37 "On payday, he knows the number before the contractor does."
- 1:45 "One WhatsApp link goes to the contractor, in Kannada, his language."
- 1:52 "He checks each day and taps confirm. No app. No account."
- 2:00 "Back on Ramesh's phone, five days just became official. Eighty-five… ninety."
- 2:14 "And there's his work record, every confirmed day, ready for the welfare board."
- 2:20 "It's built for real sites: noise, new contractors, numbers said the way people say them. Dhai sau. Dedh hazaar."
- 2:30 "Around five point seven crore construction workers are registered with welfare boards. Many more still need proof of their own work."
- 2:40 "We're starting with ten sites in Bengaluru, five hundred workers, and one question: are they paid for every day?"
- 2:47 "Hisaab. Because every day worked should count."

Between 0:50 and 2:20, **the recordings' own audio (the user speaking Hindi and the app's Hindi voice) must stay audible**. Narration fits in the gaps listed above. Do not narrate over the app's spoken lines. Add English subtitles for every Hindi line (see §8).

## 5. Visual direction

- **Look:** natural light, warm late-afternoon sun, real textures (cement dust, rebar, plastic sheeting, chai glass). Documentary feel, not glossy advertising. Indian faces and settings rendered respectfully; no poverty clichés, no crying.
- **Camera:** slow, steady movements: gentle dolly-ins, a handheld feel only in scene 2, shallow depth of field. 35–50 mm look. No drone shots and no whip-pans.
- **Continuity:** the worker is a man in his early 30s from North India, short beard, faded blue cotton shirt with sleeves rolled, cement dust on his forearms, and a plain black Android phone in every shot. The contractor appears only in scene 2.
- **Label every GEN scene** with a small, unobtrusive "Dramatised" tag in the bottom-left corner (12–14 px equivalent, 60% opacity).
- **The product UI is the star.** Phone recordings sit centred in a slim black phone frame on #F3EFE6, at 75–85% of frame height. Allowed: slow zooms up to 140%, gentle push-ins, crops to the phone area, simple arrow or underline callouts in ink (#1B1A17) or yellow (#FFC21A). Not allowed: altering, re-typing or repainting anything inside the UI, speeding a recording above 1.25×, or adding fake taps.
- **Palette:** paper #F3EFE6, ink #1B1A17, helmet yellow #FFC21A, brick #B4461D (sparingly), success green #1E7A4C.
- **Typography:** a clean geometric sans (Inter, Manrope or similar) for English, Noto Sans Devanagari for Hindi, Noto Sans Kannada for Kannada. Titles 56–72 px, captions 32–40 px, source lines 20 px. Short phrases only; never more than 8 words of on-screen text at once (except source lines).
- **Transitions:** straight cuts by default; a match cut in scene 5 (hand → app); soft 8-frame cross-dissolves into and out of motion graphics. No glitch, zoom-blur or 3D flip transitions.

## 6. Music and sound

- **Music:** a sparse, warm, modern score: felt piano or a plucked acoustic guitar with a soft low pad. A subtle Indian texture (tanpura drone or a light santoor) is welcome but not dominant. It enters at 0:09, lifts slightly at the 0:42 reveal, steps back during the demo, swells gently at 2:00–2:14 (85 → 90), and resolves on the end card. Royalty-free or licensed for YouTube.
- **Mix:** music at −20 LUFS-ish under narration; duck by an additional 12 dB under the recordings' speech; final loudness −14 LUFS integrated, true peak −1 dBTP.
- **Sound design:** real site ambience in scenes 1–2 (a grinder winding down, distant traffic, a few birds), a faint room tone in scene 3, a soft tick per square in scene 4 (very quiet), a gentle low "thump" on the 90 moment. No whooshes on every cut.

## 7. Pacing

- First 9 seconds: no logo, no title. Start on the hand counting.
- Product on screen by 0:42; real product footage fills at least 90 seconds (0:50–2:30).
- Hold each important UI state for at least 1.5 seconds before cutting.

## 8. Subtitles (burned in and as SRT)

English subtitles for all Hindi and Kannada speech, bottom-centre, in a semi-opaque ink box:
- "आज राजू ठेकेदार के साइट पे पूरा दिन काम किया, दो सौ एडवांस लिया" → "Today I worked a full day at Raju contractor's site, took 200 advance."
- "आज, राजू जी, पूरा दिन, ₹200 एडवांस। सही है?" → "Today, Raju, full day, ₹200 advance. Is that right?"
- "नहीं, आधा दिन" → "No, half day." · "हाँ" → "Yes." · "दर्ज हो गया…" → "Saved…"
- "राजू जी का कितना बनता है?" → "How much does Raju owe me?" (for the app's answer, subtitle the numbers it actually says, read from the recording)
- "राजू जी को हिसाब भेजो" → "Send the account to Raju."
- "बधाई हो! आपके 90 दिन पूरे हो गए…" → "Congratulations! Your 90 days are complete…"

## 9. Assets you will receive (from the team)

| File | Contents | Used in |
|---|---|---|
| `rec_A_speak_correct_save.mp4` | Home → speak the day → read-back → "नहीं, आधा दिन" → "हाँ" → saved | Scenes 5–7 |
| `rec_B_payday.mp4` | Balance question and answer, balance card | Scene 8 |
| `rec_C_send_contractor.mp4` | Send command → WhatsApp card → contractor page (Kannada) → all correct → send reply | Scenes 9–10 |
| `rec_D_85_to_90.mp4` | Back to the worker → 85 → 90 → celebration → work record | Scene 11 |
| `rec_E1_noise.mp4`, `rec_E2_new_contractor.mp4`, `rec_E3_numbers.mp4` | Robustness clips | Scene 12 |
| `desktop_hero.png` | The desktop view of the app (optional thumbnail or establishing shot) | Optional |
| `logo.svg` | Yellow rounded square with a black checkmark | Scenes 5, 14 |

If a recording is missing, **leave a clearly labelled placeholder slate ("REC B: payday, to be inserted")**. Do not substitute generated UI.

## 10. Closing sequence

The worker on the bricks (2:47–2:51) → a soft dissolve to the paper end card (2:51–2:55): the logo centred, "Hisaab · हिसाब" below it, then "Every day worked should count." in ink, with one thin yellow underline under "count". Music resolves on the last frame. There are no URLs or social handles.

## 11. Output checklist

- [ ] Runtime ≤ 3:00 (target 2:55)
- [ ] 1920×1080, 30 fps, H.264, AAC, −14 LUFS
- [ ] All product moments use the supplied recordings, unaltered inside the UI
- [ ] Every generated human scene carries the "Dramatised" label
- [ ] Both sources shown on screen (BOCW Act Sec. 12; MoLE/PIB Aug 2024)
- [ ] English subtitles for all Hindi/Kannada speech; SRT exported
- [ ] No claims beyond §2; no fake metrics, users or testimonials
- [ ] Thumbnail (1280×720): the worker's hand holding the phone with the app's yellow mic, plus the text "Every day worked should count."
