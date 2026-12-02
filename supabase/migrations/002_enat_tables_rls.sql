-- Enat + Safe Space (Unified Express Backend Tables) - PostgreSQL / Supabase RLS Migration
-- Ensures Row Level Security (RLS) is enabled on EVERY table in the database.

CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  contact TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  preferred_language TEXT NOT NULL DEFAULT 'am',
  uses_screen_reader INTEGER NOT NULL DEFAULT 0,
  accessibility_mode INTEGER NOT NULL DEFAULT 0,
  large_text INTEGER NOT NULL DEFAULT 0,
  high_contrast INTEGER NOT NULL DEFAULT 0,
  dark_mode INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);

CREATE TABLE IF NOT EXISTS public.providers (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  sub_type TEXT NOT NULL,
  name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  city TEXT NOT NULL,
  languages TEXT NOT NULL,
  case_types TEXT NOT NULL,
  fees TEXT NOT NULL,
  phone TEXT NOT NULL,
  bio TEXT NOT NULL,
  verified_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.nearby_places (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  hours TEXT NOT NULL,
  accessibility_notes TEXT NOT NULL,
  last_verified TEXT NOT NULL DEFAULT '2026-11-24'
);

CREATE TABLE IF NOT EXISTS public.safe_callbacks (
  id TEXT PRIMARY KEY,
  anon_ref TEXT NOT NULL,
  provider_id TEXT,
  safe_day TEXT NOT NULL,
  safe_window TEXT NOT NULL,
  contact_method TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'am',
  safe_note TEXT,
  requested_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.provider_requests (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  request_type TEXT NOT NULL,
  case_type TEXT,
  preferred_time TEXT,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'submitted',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  sender TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.loan_applications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  amount_etb REAL NOT NULL,
  term_months INTEGER NOT NULL,
  annual_rate REAL NOT NULL,
  monthly_payment REAL NOT NULL,
  total_interest REAL NOT NULL,
  purpose TEXT NOT NULL,
  monthly_income_etb REAL NOT NULL,
  eligible INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'Submitted',
  created_at TEXT NOT NULL
);

-- Enable Row Level Security on every table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nearby_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safe_callbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loan_applications ENABLE ROW LEVEL SECURITY;

-- Public read-only directories (verified synthetic demo providers & nearby places)
DROP POLICY IF EXISTS "Public read providers" ON public.providers;
CREATE POLICY "Public read providers"
  ON public.providers FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public read nearby places" ON public.nearby_places;
CREATE POLICY "Public read nearby places"
  ON public.nearby_places FOR SELECT
  TO anon, authenticated
  USING (true);

-- Write-only anonymous Safe Space callbacks (no SELECT/UPDATE/DELETE via Data API)
DROP POLICY IF EXISTS "Anonymous write-only safe callbacks" ON public.safe_callbacks;
CREATE POLICY "Anonymous write-only safe callbacks"
  ON public.safe_callbacks FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(anon_ref) BETWEEN 6 AND 32
    AND char_length(safe_day) > 0
    AND char_length(safe_window) > 0
  );

-- User & transactional tables deny all direct PostgREST access by default
-- (only server-side Express connection with DB role accesses them cleanly).
DROP POLICY IF EXISTS "Deny direct users access" ON public.users;
CREATE POLICY "Deny direct users access" ON public.users FOR ALL TO anon, authenticated USING (false);

DROP POLICY IF EXISTS "Deny direct password_resets access" ON public.password_resets;
CREATE POLICY "Deny direct password_resets access" ON public.password_resets FOR ALL TO anon, authenticated USING (false);

DROP POLICY IF EXISTS "Deny direct provider_requests access" ON public.provider_requests;
CREATE POLICY "Deny direct provider_requests access" ON public.provider_requests FOR ALL TO anon, authenticated USING (false);

DROP POLICY IF EXISTS "Deny direct chat_messages access" ON public.chat_messages;
CREATE POLICY "Deny direct chat_messages access" ON public.chat_messages FOR ALL TO anon, authenticated USING (false);

DROP POLICY IF EXISTS "Deny direct loan_applications access" ON public.loan_applications;
CREATE POLICY "Deny direct loan_applications access" ON public.loan_applications FOR ALL TO anon, authenticated USING (false);
