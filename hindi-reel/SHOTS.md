# हनुमान जी और सिंदूर: 3D reel (Hindi voice)

**Format:** 9:16 vertical, ~39 second, poora frame (koi kaali patti nahi), screen par koi text nahi.
**Original reel se alag kya hai:** shuruaat ek sawaal wale hook se hoti hai ("क्या आप जानते हैं…"). Kahani sutradhaar sunata hai. Sindoor ka ek bina aawaaz wala slow-motion dhamaka hai. Ant mein aaj ki parampara se jodta hai. Sab shots full-vertical hain.

---

## Step 1: Pehle characters ki photo banaiye (consistency ke liye)

Kisi image tool mein (Google Gemini / ChatGPT / Meta AI / Ideogram) ye 3 images banaiye, aur har video shot mein inhe **reference image** ki tarah daaliye. Isse har shot mein character ek jaisa dikhega.

Style ke liye har prompt mein ye line jodiye:
> `hyper-detailed cinematic 3D CGI, realistic skin and fur texture, Indian mythological epic, ornate gold jewellery, dramatic golden-hour light, shallow depth of field, film still, vertical 9:16`

**Realistic look ke poore character prompts: `CHARACTER_SHEETS.md`** (upar wali table ki jagah inhe use kijiye).

(Kuch tools "Pixar style" bhi samajhte hain, lekin kuch brand naam par rok dete hain. Upar wali line har jagah chalti hai.)

| Character | Prompt |
|---|---|
| **Young Hanuman** | `young Hanuman, playful monkey-faced divine hero, golden-brown fur, small gold crown, red-and-gold dhoti, gold necklace, big curious amber eyes, long curled tail, friendly smile, full body character sheet, front and side view, plain background` |
| **Sita** | `Mata Sita, graceful young Indian queen, long black braided hair, soft kind eyes, red-and-gold silk saree, gold jewellery, small red bindi, full body character sheet, front and side view, plain background` |
| **Shri Ram** | `Shri Ram, calm noble young Indian king, blue-toned skin, gentle smile, gold crown, yellow silk dhoti, pearl necklaces, full body character sheet, front and side view, plain background` |

---

## Step 2: 9 video shots

Har shot ka clip thoda lamba (5–6 sec) banaiye. Script use sahi length par khud kaat degi. File ka naam `clips/01.mp4` … `clips/09.mp4` rakhiye.

| # | Samay | Aawaaz (pehle se bani hai) | Video prompt (Kling / Veo / Hailuo / Meta AI) |
|---|---|---|---|
| 01 | 0.0–5.2s | **Sutradhaar:** "क्या आप जानते हैं, हनुमान जी को सिंदूर क्यों चढ़ाया जाता है?" | `Extreme close-up of an ornate silver bowl filled with bright orange sindoor powder in an ancient palace, golden morning sunbeams, fine orange dust floating in slow motion, camera slowly pushes in, magical atmosphere` |
| 02 | 5.2–8.8s | **Hanuman:** "माता, आप यह लाल सिंदूर क्यों लगाती हैं?" | `Young Hanuman peeks curiously from behind a carved marble palace pillar, head tilted, big curious eyes, asks a question, warm sunlight, medium close-up` |
| 03 | 8.8–13.4s | **Sita:** "इससे मेरे प्रभु श्रीराम की आयु लंबी होती है, हनुमान।" | `Mata Sita sits at an ornate wooden mirror, gently applies red sindoor in her hair parting, then turns and smiles kindly toward camera while speaking, soft window light, medium shot` |
| 04 | 13.4–16.4s | **Sutradhaar:** "यह सुनकर हनुमान जी ने सोचा..." | `Young Hanuman sits on a palace balcony railing, chin in hand, thinking deeply, eyes slowly widening as an idea forms, tail curling, golden hour, slow push-in` |
| 05 | 16.4–23.0s | **Hanuman:** "अगर थोड़ा सा सिंदूर लंबी उम्र देता है, तो पूरा शरीर रंग लूँ, प्रभु अमर हो जाएँगे!" | `Young Hanuman jumps up excitedly, grinning, talking with big energetic gestures, then runs toward a large clay pot of sindoor in a palace storeroom, dynamic camera follow` |
| 06 | 23.0–25.0s | *(koi aawaaz nahi, sirf dhamaka)* | `Young Hanuman lifts a huge clay pot and pours bright orange sindoor powder over his head, massive slow-motion explosion of orange powder cloud filling the frame, epic` |
| 07 | 25.0–30.0s | **Sutradhaar:** "और वे सिर से पाँव तक सिंदूर में रंगकर, राम दरबार पहुँच गए।" | `Young Hanuman completely covered head to toe in glowing orange sindoor, proudly walks into a grand golden royal court, courtiers turn in surprise, sunbeams through tall windows, low angle tracking shot` |
| 08 | 30.0–33.4s | **Sutradhaar:** "श्रीराम ने मुस्कुराकर उन्हें गले लगा लिया।" | `Shri Ram rises from his golden throne, smiles warmly and embraces the orange sindoor-covered Hanuman, orange dust sparkles in the light, emotional moment, Sita smiling in background` |
| 09 | 33.4–39.0s | **Sutradhaar:** "तभी से हनुमान जी को सिंदूर चढ़ाने की परंपरा है। जय श्री राम!" | `Slow cinematic transition from the royal court to a modern-day small Hanuman temple at dusk, orange sindoor-covered idol, glowing diyas, bells, devotees' hands offering sindoor, camera slowly rises upward, divine glow` |

**Tip:** Agar tool lip-sync deta hai (Kling, Hedra, Veo), to `voice/` folder ki us line ki file daal dijiye: `02_hanuman.wav`, `03_sita.wav`, `05_hanuman.wav`. Character ke hont aawaaz ke saath hilenge.

---

## Step 3: Final reel jodna

```
hindi-reel/
  clips/01.mp4 … 09.mp4     ← aapke AI clips
  voice/hindi_voice_track.wav   ← poori Hindi voice (bani hui)
  audio/music.mp3           ← (optional) halka bhakti / flute music
```

Command:
```
python3 make_reel.py config_pixar.json
```
Output: `hanuman_sindoor_reel.mp4` (1080×1920, voice + music mixed).

Music na ho to bhi chalega. Instagram par upload karte waqt app se music jod sakte hain, lekin volume kam rakhiye taaki voice saaf sunai de.
