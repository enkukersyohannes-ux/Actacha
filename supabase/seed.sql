-- Synthetic seed data ONLY (no real survivor data or personal details)

insert into public.services (id, name, need, region, phone, hours, description, last_verified)
values
  ('svc-7711', 'National GBV Helpline 7711 (Synthetic Demo)', 'helpline', 'National', '7711', '24/7 Toll-Free', 'Confidential multilingual crisis guidance, emotional support, and warm referrals.', '2026-11-15'),
  ('svc-osc-aa', 'Addis One-Stop Support Centre (Synthetic Demo)', 'one_stop', 'Addis Ababa', '+251-11-000-0101', '24/7', 'Integrated medical care (within 72h PEP), trauma counselling, and optional legal desk.', '2026-11-12'),
  ('svc-legal-aa', 'Enat Women Legal Aid Clinic (Synthetic Demo)', 'legal_aid', 'Addis Ababa', '+251-11-000-0202', 'Mon–Fri 08:30–17:00', 'Free confidential legal information, protection orders, and family law accompaniment.', '2026-11-10'),
  ('svc-health-adama', 'Adama Reproductive & Trauma Clinic (Synthetic Demo)', 'health', 'Oromia', '+251-22-000-0303', '24/7 Emergency', 'Confidential medical examination, PEP, emergency contraception, and nursing care.', '2026-11-08'),
  ('svc-osc-bahirdar', 'Bahir Dar Safe Care & One-Stop Unit (Synthetic Demo)', 'one_stop', 'Amhara', '+251-58-000-0404', '24/7', 'Survivor-centred medical care, psychosocial support, and temporary safe referral.', '2026-11-14'),
  ('svc-legal-mekelle', 'Tigray Community Legal & Support Desk (Synthetic Demo)', 'legal_aid', 'Tigray', '+251-34-000-0505', 'Mon–Sat 09:00–16:30', 'Confidential legal rights orientation and psychosocial referral with no reporting pressure.', '2026-11-05'),
  ('svc-health-hawassa', 'Hawassa Women’s Health Wing (Synthetic Demo)', 'health', 'Sidama', '+251-46-000-0606', '24/7', 'Confidential clinical care within 72 hours and trained female nursing staff.', '2026-11-09')
on conflict (id) do update set
  name = excluded.name,
  need = excluded.need,
  region = excluded.region,
  phone = excluded.phone,
  hours = excluded.hours,
  description = excluded.description,
  last_verified = excluded.last_verified;

insert into public.content_snippets (id, topic, lang, title, body, last_verified)
values
  ('snip-72h-am', 'medical72', 'am', 'በ72 ሰዓት ውስጥ የሕክምና እርዳታ', 'በመጀመሪያዎቹ 72 ሰዓታት ውስጥ የHIV መከላከያ (PEP) እና ድንገተኛ ሕክምና ያለ ፖሊስ ሪፖርት ማግኘት ይቻላል።', '2026-11-15'),
  ('snip-72h-om', 'medical72', 'om', 'Yaala fayyaa sa’aatii 72 keessatti', 'Sa’aatii 72 keessatti yaala ariifachiisaa fi qoricha ittisa HIV gabaasa poolisii malee argachuu dandeessu.', '2026-11-15'),
  ('snip-72h-ti', 'medical72', 'ti', 'ሕክምናዊ ሓገዝ ኣብ ውሽጢ 72 ሰዓት', 'ኣብ ውሽጢ 72 ሰዓት መከላኸሊ HIV (PEP) ብዘይ ናይ ፖሊስ ጸብጻብ ክትረኽቡ ትኽእሉ።', '2026-11-15'),
  ('snip-72h-en', 'medical72', 'en', 'Medical care within 72 hours', 'You can receive confidential emergency medical care and HIV PEP within 72 hours without filing a police report.', '2026-11-15')
on conflict (id) do update set
  title = excluded.title,
  body = excluded.body,
  last_verified = excluded.last_verified;
