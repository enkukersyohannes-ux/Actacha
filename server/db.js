import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';

const { Pool } = pg;

let pgPool = null;
let sqliteDb = null;
const usePostgres = Boolean(process.env.DATABASE_URL);

function toPgPlaceholders(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

export async function dbQuery(sql, params = []) {
  if (usePostgres) {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return res.rows;
  }
  const stmt = sqliteDb.prepare(sql);
  return stmt.all(...params);
}

export async function dbGet(sql, params = []) {
  const rows = await dbQuery(sql, params);
  return rows[0] || null;
}

export async function dbRun(sql, params = []) {
  if (usePostgres) {
    const res = await pgPool.query(toPgPlaceholders(sql), params);
    return { changes: res.rowCount || 0 };
  }
  const stmt = sqliteDb.prepare(sql);
  const info = stmt.run(...params);
  return { changes: Number(info.changes || 0) };
}

export function getDbEngine() {
  return usePostgres ? 'postgres' : 'sqlite';
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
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
  )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    token_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS providers (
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
  )`,
  `CREATE TABLE IF NOT EXISTS nearby_places (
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
  )`,
  `CREATE TABLE IF NOT EXISTS safe_callbacks (
    id TEXT PRIMARY KEY,
    anon_ref TEXT NOT NULL,
    provider_id TEXT,
    safe_day TEXT NOT NULL,
    safe_window TEXT NOT NULL,
    contact_method TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'am',
    safe_note TEXT,
    requested_date TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS provider_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    provider_id TEXT NOT NULL,
    request_type TEXT NOT NULL,
    case_type TEXT,
    preferred_time TEXT,
    note TEXT,
    status TEXT NOT NULL DEFAULT 'submitted',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    provider_id TEXT NOT NULL,
    sender TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS loan_applications (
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
  )`,
];

const SEED_PROVIDERS = [
  // Psychologists - Individuals
  {
    id: 'psy-ind-1',
    category: 'psychologist',
    sub_type: 'individual',
    name: 'Dr. Selamawit Tesfaye',
    specialty: 'Trauma & Anxiety Recovery',
    city: 'Addis Ababa',
    languages: ['am', 'en'],
    case_types: ['trauma', 'stress', 'crisis'],
    fees: '600 ETB / session (sliding scale)',
    phone: '+251-11-555-0110',
    bio: 'Licensed clinical psychologist offering trauma-informed private sessions in Amharic and English.',
    verified_at: '2026-11-20',
  },
  {
    id: 'psy-ind-2',
    category: 'psychologist',
    sub_type: 'individual',
    name: 'Mekdes Kebede, MSc',
    specialty: 'Women’s Wellbeing & Grief Support',
    city: 'Adama',
    languages: ['am', 'om', 'en'],
    case_types: ['trauma', 'family', 'stress'],
    fees: '450 ETB / session',
    phone: '+251-22-555-0112',
    bio: 'Counselling psychologist supporting women navigating life transitions and family stress.',
    verified_at: '2026-11-18',
  },
  // Psychologists - Organizations
  {
    id: 'psy-org-1',
    category: 'psychologist',
    sub_type: 'organization',
    name: 'Enat Healing & Listening Centre',
    specialty: '24/7 Crisis & Psychosocial Support',
    city: 'Addis Ababa',
    languages: ['am', 'om', 'ti', 'en'],
    case_types: ['crisis', 'trauma'],
    fees: 'Free (NGO-supported)',
    phone: '7711',
    bio: 'Non-profit women’s psychosocial centre with trained female counsellors and warm phone callbacks.',
    verified_at: '2026-11-22',
  },
  {
    id: 'psy-org-2',
    category: 'psychologist',
    sub_type: 'organization',
    name: 'Tena Mind & Family Collective',
    specialty: 'Group & Individual Trauma Care',
    city: 'Hawassa',
    languages: ['am', 'en'],
    case_types: ['trauma', 'stress'],
    fees: 'Free first session / 300 ETB',
    phone: '+251-46-555-0114',
    bio: 'Community mental health organization providing confidential counselling and peer circles.',
    verified_at: '2026-11-19',
  },
  // Lawyers - Private
  {
    id: 'law-priv-1',
    category: 'legal',
    sub_type: 'private',
    name: 'Tigist Alemayehu Law Office',
    specialty: 'Family Law & Protection Orders',
    city: 'Addis Ababa',
    languages: ['am', 'en'],
    case_types: ['domestic_violence', 'family', 'property'],
    fees: '1,200 ETB consultation',
    phone: '+251-11-555-0201',
    bio: 'Private women-led legal practice focusing on protective orders, custody, and marital property rights.',
    verified_at: '2026-11-21',
  },
  {
    id: 'law-priv-2',
    category: 'legal',
    sub_type: 'private',
    name: 'Hanna Bekele & Associates',
    specialty: 'Labor, Contracts & Property Rights',
    city: 'Bahir Dar',
    languages: ['am', 'en'],
    case_types: ['labor', 'property', 'family'],
    fees: '900 ETB consultation',
    phone: '+251-58-555-0202',
    bio: 'Dedicated legal counsel for workplace fairness, wage disputes, and land/housing documentation.',
    verified_at: '2026-11-17',
  },
  // Lawyers - Government / Free Legal Aid
  {
    id: 'law-free-1',
    category: 'legal',
    sub_type: 'free_aid',
    name: 'Ethiopian Women Lawyers Aid Desk (Demo)',
    specialty: 'Domestic Violence & Free Representation',
    city: 'Addis Ababa',
    languages: ['am', 'om', 'ti', 'en'],
    case_types: ['domestic_violence', 'family', 'property'],
    fees: 'Free (Government / Legal Aid)',
    phone: '+251-11-555-0203',
    bio: 'Zero-fee legal clinic helping women file protective orders, understand legal options, and access court accompaniment.',
    verified_at: '2026-11-24',
  },
  {
    id: 'law-free-2',
    category: 'legal',
    sub_type: 'free_aid',
    name: 'Oromia Justice Bureau Free Legal Clinic (Demo)',
    specialty: 'Family, Labor & Land Legal Aid',
    city: 'Adama',
    languages: ['am', 'om'],
    case_types: ['domestic_violence', 'family', 'labor', 'property'],
    fees: 'Free (Public Legal Aid)',
    phone: '+251-22-555-0204',
    bio: 'Public legal aid desk providing free advice on family law, workplace rights, and property protection.',
    verified_at: '2026-11-23',
  },
];

const SEED_NEARBY = [
  {
    id: 'plc-hosp-1',
    kind: 'hospital',
    name: 'Zewditu Memorial Hospital & One-Stop Unit',
    city: 'Addis Ababa',
    address: 'Churchill Ave / Kirkos, Addis Ababa',
    phone: '+251-11-551-8085',
    lat: 9.0183,
    lng: 38.7525,
    hours: '24/7 Emergency',
    accessibility_notes: 'Step-free emergency entrance, trained female nursing staff.',
  },
  {
    id: 'plc-pol-1',
    kind: 'police',
    name: 'Kirkos Women & Child Protection Police Desk',
    city: 'Addis Ababa',
    address: 'Kirkos Sub-City, Addis Ababa',
    phone: '991',
    lat: 9.0068,
    lng: 38.7611,
    hours: '24/7',
    accessibility_notes: 'Dedicated private intake room on ground floor.',
  },
  {
    id: 'plc-shl-1',
    kind: 'shelter',
    name: 'Enat Safe Haven Shelter (District Office)',
    city: 'Addis Ababa',
    address: 'Bole Referral Hub, Addis Ababa',
    phone: '7711',
    lat: 8.9975,
    lng: 38.7869,
    hours: '24/7 Referral Intake',
    accessibility_notes: 'Tactile signage and screen-reader-friendly intake forms.',
  },
  {
    id: 'plc-leg-1',
    kind: 'legal_aid',
    name: 'Addis Free Legal Aid & Mediation Centre',
    city: 'Addis Ababa',
    address: 'Arada / Piassa, Addis Ababa',
    phone: '+251-11-555-0203',
    lat: 9.0331,
    lng: 38.7501,
    hours: 'Mon–Fri 08:30–17:00',
    accessibility_notes: 'Ground-floor consultation room, audio guidance available.',
  },
  {
    id: 'plc-hosp-2',
    kind: 'hospital',
    name: 'Adama Hospital Medical College Emergency',
    city: 'Adama',
    address: 'Adama City Centre',
    phone: '+251-22-111-4560',
    lat: 8.54,
    lng: 39.27,
    hours: '24/7',
    accessibility_notes: 'Wheelchair & guided escort available at main gate.',
  },
  {
    id: 'plc-hosp-3',
    kind: 'hospital',
    name: 'Hawassa Referral Women’s Health Wing',
    city: 'Hawassa',
    address: 'Hawassa University Campus Rd',
    phone: '+251-46-220-5555',
    lat: 7.0504,
    lng: 38.4955,
    hours: '24/7',
    accessibility_notes: 'Step-free access and private counselling bay.',
  },
];

async function seedIfEmpty() {
  const existingProviders = await dbGet('SELECT COUNT(*) AS count FROM providers');
  if (!existingProviders || Number(existingProviders.count) === 0) {
    for (const p of SEED_PROVIDERS) {
      await dbRun(
        `INSERT INTO providers
          (id, category, sub_type, name, specialty, city, languages, case_types, fees, phone, bio, verified_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id,
          p.category,
          p.sub_type,
          p.name,
          p.specialty,
          p.city,
          JSON.stringify(p.languages),
          JSON.stringify(p.case_types),
          p.fees,
          p.phone,
          p.bio,
          p.verified_at,
        ]
      );
    }
  }

  const existingPlaces = await dbGet('SELECT COUNT(*) AS count FROM nearby_places');
  if (!existingPlaces || Number(existingPlaces.count) === 0) {
    for (const place of SEED_NEARBY) {
      await dbRun(
        `INSERT INTO nearby_places
          (id, kind, name, city, address, phone, lat, lng, hours, accessibility_notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          place.id,
          place.kind,
          place.name,
          place.city,
          place.address,
          place.phone,
          place.lat,
          place.lng,
          place.hours,
          place.accessibility_notes,
        ]
      );
    }
  }
}

export async function initDb() {
  if (usePostgres) {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    });
  } else {
    const dataDir = path.resolve(process.cwd(), 'data');
    fs.mkdirSync(dataDir, { recursive: true });
    sqliteDb = new DatabaseSync(path.join(dataDir, 'enat.db'));
  }

  for (const stmt of SCHEMA_STATEMENTS) {
    await dbRun(stmt);
  }
  // Safe additive column migration for pre-existing local SQLite/Postgres databases
  try {
    await dbRun(
      "ALTER TABLE nearby_places ADD COLUMN last_verified TEXT NOT NULL DEFAULT '2026-11-24'"
    );
  } catch {
    // Column already exists
  }

  // Enforce PostgreSQL / Supabase Row Level Security (RLS) on every table
  if (usePostgres) {
    const rlsStatements = [
      'ALTER TABLE users ENABLE ROW LEVEL SECURITY',
      'ALTER TABLE password_resets ENABLE ROW LEVEL SECURITY',
      'ALTER TABLE providers ENABLE ROW LEVEL SECURITY',
      'ALTER TABLE nearby_places ENABLE ROW LEVEL SECURITY',
      'ALTER TABLE safe_callbacks ENABLE ROW LEVEL SECURITY',
      'ALTER TABLE provider_requests ENABLE ROW LEVEL SECURITY',
      'ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY',
      'ALTER TABLE loan_applications ENABLE ROW LEVEL SECURITY',
      'DROP POLICY IF EXISTS "Public read providers" ON providers',
      'CREATE POLICY "Public read providers" ON providers FOR SELECT TO anon, authenticated USING (true)',
      'DROP POLICY IF EXISTS "Public read nearby places" ON nearby_places',
      'CREATE POLICY "Public read nearby places" ON nearby_places FOR SELECT TO anon, authenticated USING (true)',
      'DROP POLICY IF EXISTS "Anonymous write-only safe callbacks" ON safe_callbacks',
      'CREATE POLICY "Anonymous write-only safe callbacks" ON safe_callbacks FOR INSERT TO anon, authenticated WITH CHECK (char_length(anon_ref) BETWEEN 6 AND 32)',
    ];
    for (const stmt of rlsStatements) {
      try {
        await dbRun(stmt);
      } catch {
        // Non-Supabase plain Postgres without anon/authenticated roles still keeps ENABLE ROW LEVEL SECURITY active
      }
    }
  }

  await seedIfEmpty();
}
