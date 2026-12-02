# Safety & Privacy Architecture — Judging Criteria Mapping

**BRUH-Enat Women's Tech Innovation Hackathon 2026 — Track 01: Reporting GBV & Accessing Support**

---

## 1. Safety & Privacy (30%)

| Requirement | Implementation in Enat + Safe Space |
| :--- | :--- |
| **Hidden entry & separation** | Safe Space is NOT on the dashboard; only entering `12+34=` inside `CalculatorTool` opens it. Safe Space endpoints (`/api/safe/*`) never read `req.auth` or link to `users`. |
| **Panic exit & zero traces** | Quick Exit button, top-left corner double-tap, `devicemotion` shake, and 2-minute inactivity auto-lock wipe in-memory state (`safeSpaceEpoch`), lock the Vault, and jump directly to the public Weather landing page. Zero `react-router` history, zero `localStorage`/`sessionStorage`, zero trackers inside Safe Space. |
| **On-device AES-GCM vault** | Notes, photos, and voice notes are stored in IndexedDB (`idb`) encrypted via native Web Crypto `PBKDF2` + `AES-GCM` (`src/lib/crypto.js`) with `SHA-256` integrity hashes and timestamps. |
| **Explicit consent & wipe** | Sharing requires confirming an explicit consent dialog; **Erase everything** wipes IndexedDB completely. |
| **Anonymous safe callbacks** | `safe_callbacks` stores only `anon_ref` (`MSK-XXXX`), safe day/time window, and safe contact method — zero names, phone numbers, or user IDs, with no public read endpoint. |
| **Hardened auth on Enat core** | `bcryptjs` password hashing, `httpOnly` JWT cookies, HTTPS enforcement, `helmet` CSP, and `express-rate-limit` on `/api/auth/login` and `/api/auth/reset-password`. |

---

## 2. Impact (25%)

- **72-hour medical clarity & emergency first:** Amharic Guide highlights free 72-hour PEP & emergency care without a police report, and elevates **Police `991`** / **Helpline `7711`** first on danger or self-harm cues.
- **Everyday utility + crisis readiness:** Weather, Enat Loan, Psychologist chat, Legal Aid, and GPS services make Enat genuinely useful every day while preserving discreet access to Safe Space.
- **Persistent SOS & safe-time callbacks:** One-tap red SOS modal (`991`, `7711`, SMS/WhatsApp live GPS) plus safe-time callback windows protect survivors when an abuser shares a household.

---

## 3. Feasibility & Inclusion (25%)

- **Blind & low-vision first:** Pinch-to-zoom enabled, semantic landmarks, `48px+` touch targets, `:focus-visible` outlines, Amharic/English Web Speech TTS + voice commands, Large Text, High Contrast, Dark Mode, Haptics, and simplified **Accessibility Mode** offered during onboarding.
- **Multilingual & low-bandwidth:** Amharic & English across Enat + Afaan Oromoo & Tigrinya in Safe Space, self-hosted `Noto Sans Ethiopic` fonts, Workbox offline shell/directory caching, and 5 scripted offline guide fallbacks.
- **Feature-phone pathway:** Simulated `*123#` USSD (`CON`/`END`) demonstrates non-smartphone access without storing phone numbers.

---

## 4. Innovation (20%)

- **Dual-layer safety inside an accessible women's super-app:** Combines a bright, daily-use Weather/Loan/Legal/GPS PWA with a zero-trace Safe Space behind a standard calculator tool.
- **Single-file server LLM adapter:** `server/lib/llmAdapter.js` switches between Claude and Gemini via `LLM_PROVIDER` with keys strictly server-side and automatic scripted failover.
- **Voice-guided GPS + client-side cryptographic evidence:** Pairs spoken compass directions for blind users with `AES-GCM` + `SHA-256` survivor-owned evidence records.
