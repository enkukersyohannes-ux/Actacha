-- Meskerem (BRUH-Enat Hackathon 2026) - Audit-Free Synthetic Schema
-- No real survivor names, no IP/session logs, RLS enabled on every table.

create extension if not exists pgcrypto;

-- 1. Verified Support Services (Synthetic Demo Data)
create table if not exists public.services (
  id text primary key,
  name text not null,
  need text not null check (need in ('helpline', 'one_stop', 'legal_aid', 'health', 'shelter')),
  region text not null,
  phone text not null,
  hours text not null,
  description text not null,
  last_verified date not null default current_date
);

alter table public.services enable row level security;

create policy "Public read access for synthetic services"
  on public.services
  for select
  to anon, authenticated
  using (true);

-- 2. Multilingual Safe Information Snippets (Amharic, Afaan Oromoo, Tigrinya, English)
create table if not exists public.content_snippets (
  id text primary key,
  topic text not null,
  lang text not null check (lang in ('am', 'om', 'ti', 'en')),
  title text not null,
  body text not null,
  last_verified date not null default current_date
);

alter table public.content_snippets enable row level security;

create policy "Public read access for multilingual content snippets"
  on public.content_snippets
  for select
  to anon, authenticated
  using (true);

-- 3. Anonymous Safe-Time Callback Requests (Write-only for anon; no SELECT/UPDATE/DELETE)
create table if not exists public.callback_requests (
  id uuid primary key default gen_random_uuid(),
  anon_ref text not null check (char_length(anon_ref) between 6 and 32),
  safe_day text not null check (char_length(safe_day) between 2 and 40),
  safe_window text not null check (char_length(safe_window) between 2 and 40),
  contact_method text not null check (contact_method in ('voice_call', 'missed_call_ping', 'trusted_friend_code', 'ussd_alert')),
  language text not null default 'am' check (language in ('am', 'om', 'ti', 'en')),
  safe_note text check (safe_note is null or char_length(safe_note) <= 120),
  requested_date date not null default current_date
);

alter table public.callback_requests enable row level security;

-- Insert-only policy for anon so no client can read anyone else's callback request.
create policy "Anonymous write-only callback request insert"
  on public.callback_requests
  for insert
  to anon, authenticated
  with check (
    char_length(anon_ref) between 6 and 32
    and char_length(safe_day) > 0
    and char_length(safe_window) > 0
  );
