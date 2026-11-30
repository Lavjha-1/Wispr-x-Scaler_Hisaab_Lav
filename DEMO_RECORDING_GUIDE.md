# Hisaab: screen recording guide

Everything in scenes 5–12 of the shot list is **real footage of the running app**. Follow this exactly so the voiceover matches.

## Setup (once)

1. Start the app with `docker compose up --build` (or `node server.js`) and open **http://localhost:8080** in **Google Chrome** (desktop). Chrome has a Hindi recogniser and a Hindi voice ("Google हिन्दी").
2. Allow the microphone when asked.
3. Open DevTools → **Toggle device toolbar** (Ctrl+Shift+M) → choose **iPhone 14 Pro Max** (430×932) → zoom 100%. Close DevTools afterwards, or record only the device area. *Alternative:* record a real Android phone on the HTTPS deployment with its built-in screen recorder.
4. **Menu (⋯) → Reset demo data** before every full take. The proof ring must read **85/90**.
5. Recorder: OBS, 1080×1920 canvas (portrait) or a 430×932 window capture scaled ×2; 30 fps; record system audio (the app's voice) **and** the microphone (the speaker).
6. Hide the cursor (OBS: uncheck "Capture cursor"). The device toolbar shows taps as a grey circle, which is enough.
7. Quiet room, phone-style mic about 20 cm from the mouth. The speaker should be a natural Hindi speaker talking normally, not slowly.

> **Numbers vary.** The demo history is generated relative to today's date, so the rupee amounts differ by weekday. Don't script amounts; the narration avoids them. **85 → 90** is always the same.

## Takes

### Take A: Home + speak the day (scenes 5–7)
1. Start on the home screen, idle, for 2 seconds.
2. Tap the yellow mic. Wait for the rings.
3. Say: **"आज राजू ठेकेदार के साइट पे पूरा दिन काम किया, दो सौ एडवांस लिया।"**
4. Let the app speak the read-back fully. The mic re-opens by itself (dark mic with rings).
5. Say: **"नहीं, आधा दिन।"** Let it speak the new read-back.
6. Say: **"हाँ।"** Let it finish "दर्ज हो गया…". Hold 2 seconds on the green chips and the glowing "आज" tile.

Must be visible: the transcript line, the chips, and the हाँ / नहीं buttons. Post-production zoom: 130% on the chips row during step 4, and a callout on the day chip in step 5.

### Take B: Payday (scene 8)
1. Tap the mic. Say: **"राजू जी का कितना बनता है?"**
2. Let the full answer play. Then scroll slowly (about 2 s) so the balance card's day rows and the big total are in frame.

Zoom: a slow push-in to 140% on the total at the end.

### Take C: Send + contractor (scenes 9–10)
1. Tap the mic. Say: **"राजू जी को हिसाब भेजो।"** The share card appears with the green WhatsApp button. Hold 2 s. *Do not tap WhatsApp in the recording* (it leaves the app).
2. Tap **"Open as contractor (demo)"**. The Kannada page opens. Scroll slowly through the days (3 s).
3. Tap the **dark mic bar** and say **"ಎಲ್ಲವೂ ಸರಿ"** ("all correct"; if you can, have a Kannada speaker say it) → every row turns green and the thank-you + green WhatsApp button appear. *Backup if the mic misbehaves:* tap the "ಎಲ್ಲವೂ ಸರಿ" button, then "ಉತ್ತರ ಕಳುಹಿಸಿ".

Callout: "Contractor's view · Kannada" at the top-left for the whole take.

### Take D: 85 → 90 (scene 11)
1. On the contractor page, tap **"Back to Ramesh's phone (demo)"**. (If the total doesn't reach 90, the worker's phone instead says in Hindi how many days were confirmed.) The "…confirmed days: 85 → 90" screen shows for about 2 s, then the home screen appears.
2. The celebration overlay appears with the spoken "बधाई हो!…". Let it play.
3. Tap **"सर्टिफिकेट देखें"**. Scroll the work record slowly from the top to the day-by-day table (4 s).

### Take E: Built for real sites (scene 12): three short clips
- **Noise:** Reset demo. Tap the mic and stay silent until "कुछ सुनाई नहीं दिया". Tap again and stay silent → big buttons appear. Hold 1.5 s.
- **New contractor:** Tap the mic: **"आज मोहन ठेकेदार के यहाँ पूरा दिन"** → "Mohan नए ठेकेदार हैं। जोड़ दूँ?" Hold.
- **Spoken numbers:** Reset demo first. Tap the mic: **"आज राजू के यहाँ पूरा दिन, ढाई सौ एडवांस लिया"** → the chip reads ₹250. Hold.

### Optional: desktop hero shot
- Chrome window at 1440×900, normal (non-device) view. The left story panel and the phone-shaped app are visible. Use it as a 3-second establishing shot or for the thumbnail.

## Composition in the edit

- Phone recordings sit in a simple black phone frame, centred, on the paper colour **#F3EFE6**, filling about 80% of the frame height.
- Text sizes: never smaller than 28 px at 1080p. Hindi UI text is already large; don't shrink the phone below 70% of the frame height.
- Cut on the app's state changes (listening → read-back → saved), not mid-animation.
- Keep the app's own audio. Duck the music by 12 dB under [USER] and [APP] audio.

## If something goes wrong while recording

- **Misheard sentence:** say "नहीं" and repeat, or reset and retake. Don't fake it in the edit.
- **No Hindi voice:** use Chrome, or install Hindi speech in Windows settings.
- **Mic blocked:** the lock icon → Microphone → Allow → reload.
