# Safety & Privacy Architecture — Judging Criteria Mapping

**Track 01: Reporting GBV & Accessing Support (Ethiopia) — BRUH-Enat Women's Tech Innovation Hackathon 2026**

All features use **synthetic/fictional data only** and adhere strictly to Do No Harm principles.

---

## 1. Safety & Privacy (30%)

| Requirement | Implementation in Meskerem |
| :--- | :--- |
| **Plausible deniability** | App installs as `"Simple Calc"` (`manifest.webmanifest`, `<title>`, neutral icons). Calculator performs real math (`2+3=5`); only `12+34=` unlocks the companion. |
| **Panic exit & zero traces** | Instant exit via **Quick Exit** button, **top-left corner double-tap**, **device shake (`devicemotion`)**, or **2-minute inactivity auto-lock**. Uses React in-memory state (`sessionEpoch`) instead of `react-router`, leaving zero browser history entries and zero `localStorage`/`sessionStorage` footprints. |
| **On-device encrypted vault** | Notes, photos, and voice recordings are encrypted in IndexedDB (`idb`) using native **Web Crypto `PBKDF2` + `AES-GCM`** (`src/lib/crypto.js`). Every record receives a **SHA-256** integrity digest and timestamp. |
| **Explicit consent & wipe** | Zero background uploads or auto-reporting. Sharing requires confirming an explicit consent modal; **"Erase everything"** wipes IndexedDB completely. |
| **Audit-free backend & RLS** | Supabase `callback_requests` uses anonymous reference IDs (`MSK-XXXX`), stores `requested_date` (day-level, not microsecond logs), and enforces an **insert-only RLS policy** for `anon` (`SELECT`/`UPDATE`/`DELETE` blocked). |
| **No revealing communications** | Zero push notifications, SMS, emails, analytics, or external font/tracker requests. |

---

## 2. Impact (25%)

- **Time-critical healthcare clarity:** Highlights 72-hour window for HIV PEP and emergency care **without requiring a police report**.
- **Crisis-first AI guardrails:** Both the `guide` Supabase Edge Function and client fallback detect immediate danger/self-harm cues and display **Police `991`** and **National GBV Helpline `7711`** first.
- **Trauma-informed UX:** Calm neutral stone/sage colours, zero blaming copy, constant *"You can stop any time"* reassurance, and safe-time callback windows so outreach never happens when an abuser may be nearby.

---

## 3. Feasibility & Inclusion (25%)

- **Ethiopian languages first:** Defaults to **Amharic (`am`)**, with instant switching to **Afaan Oromoo (`om`)**, **Tigrinya (`ti`)**, and **English (`en`)** using self-hosted `Noto Sans Ethiopic` `.woff2` fonts.
- **Low-literacy & accessibility support:** Large `48px+` touch targets, icon + short-label chips, and optional Web Speech API voice input/read-aloud with graceful fallback.
- **Low-bandwidth & offline resilience:** Single static PWA precached by Workbox (`sw.js`), runtime caching for verified services, and offline scripted AI answers so support still works on intermittent 2G/3G connections.
- **Feature-phone inclusion:** `*123#` simulated USSD menu demonstrates how identical info, service lookup, and safe callbacks work without a smartphone or mobile data.

---

## 4. Innovation (20%)

- **Dual-channel architecture (Stealth PWA + USSD Aggregator Edge Function):** Bridges smartphone stealth privacy and feature-phone USSD (`CON`/`END`) on one lightweight Supabase + Render static stack.
- **Zero-trust client AI proxy:** LLM API keys (`ANTHROPIC_API_KEY` / `GEMINI_API_KEY`) stay strictly inside Supabase Edge Function secrets behind a single-file `LLM_PROVIDER` adapter (`supabase/functions/guide/adapter.ts`), with deterministic fallback scenarios ensuring 100% live reliability.
- **Client-side cryptographic integrity:** Combines `AES-GCM` privacy with `SHA-256` timestamps so survivors control when—and if—evidence is ever shared.
