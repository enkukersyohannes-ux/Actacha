# Meskerem — 5-Minute Live Pitch Demo Script

**Total time:** 5:00  
**Demo rule:** Remind judges up front that everything shown uses **synthetic demo data only**.

---

## 0:00 – 0:45 | 1. The Disguise (Normal Calculator)
- Open the PWA on a mobile viewport (installed as **"Simple Calc"**).
- Point out the neutral icon, neutral tab title (`Simple Calc`), and lack of any notifications.
- Perform a real calculation: tap `2` `+` `3` `=` → `5`, then `C`.
- **Narration:** *"If someone picks up her phone, Meskerem looks and works like an everyday calculator."*

## 0:45 – 1:15 | 2. Secret Unlock
- Enter `1` `2` `+` `3` `4` `=` .
- Point out the `"Demo mode: synthetic data only"` banner, the calming `"You can stop any time"` header, and the in-memory session (zero browser history entries).
- Switch the top-right language dropdown between **አማርኛ**, **Afaan Oromoo**, **ትግርኛ**, and **English**.

## 1:15 – 2:15 | 3. Amharic Guide (AI Assistant + Safety Guardrails)
- Stay in **Amharic** (or switch briefly to English for judges to follow).
- Tap the icon option **"Medical care within 72 hours"** (`በ72 ሰዓት ውስጥ የሕክምና እርዳታ`).
- Highlight the response: calm, non-blaming guidance explaining free PEP and emergency care within 72 hours **without requiring a police report**.
- Type `"I am in immediate danger right now"` to trigger the **emergency guardrail**: **Police `991`** and **National GBV Helpline `7711`** appear at the top immediately.
- Mention the server-side `guide` Edge Function (`LLM_PROVIDER` adapter supporting Claude or Gemini) + offline scripted fallback.

## 2:15 – 3:15 | 4. On-Device Evidence Vault
- Tap **Vault** (`ካዝና`) in the bottom bar.
- Enter a demo passphrase (e.g. `demo1234`) to derive an `AES-GCM` key via `PBKDF2`.
- Add a dated synthetic note (e.g. `"Synthetic incident log — Tuesday morning"`).
- Point out the **timestamp** and **SHA-256 hash** proving record integrity, encrypted strictly inside IndexedDB on the device.
- Tap **"Share with a service"** to show the **explicit consent modal** (nothing leaves automatically), then cancel—or export the consented JSON packet—and show the **"Erase everything"** button.

## 3:15 – 4:00 | 5. Safe-Time Callback & Service Finder
- Tap **Callback** (`ጥሪ ቀጠሮ`): pick a safe day, time window, and *"Missed-call ping only"* → submit to generate an anonymous `MSK-XXXX` reference (zero real names or numbers; RLS insert-only).
- Tap **Services** (`አገልግሎቶች`): filter by `One-Stop Centre` and `Addis Ababa`, highlighting the **`Last verified`** date and the **`Cached offline for low connectivity`** badge.

## 4:00 – 4:40 | 6. USSD Simulation (`*123#`)
- Tap **USSD** (`*123#`).
- Highlight the **"Simulated — No live carrier / No phone numbers stored"** badge.
- Tap **Dial `*123#`**, reply `1` (Amharic) → `1` (Info) → `1` (72h Medical Care) to show the `CON` / `END` feature-phone menu driven by the `ussd` Edge Function.

## 4:40 – 5:00 | 7. Panic Exit
- Tap the red **Quick Exit** button (or double-tap the top-left corner / shake the phone).
- The app snaps back to `Simple Calc` showing `0` in under a second, wiping all in-memory state and vault keys.
- **Closing line:** *"Nothing is forced, nothing leaks, and she stays in control at every step."*
