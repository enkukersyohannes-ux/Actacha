import crypto from 'node:crypto';
import express from 'express';
import { dbGet, dbQuery, dbRun } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function parseProvider(row) {
  return {
    id: row.id,
    category: row.category,
    subType: row.sub_type,
    name: row.name,
    specialty: row.specialty,
    city: row.city,
    languages: JSON.parse(row.languages || '[]'),
    caseTypes: JSON.parse(row.case_types || '[]'),
    fees: row.fees,
    phone: row.phone,
    bio: row.bio,
    verifiedAt: row.verified_at,
  };
}

router.get('/providers', async (req, res) => {
  try {
    const category = req.query.category;
    const subType = req.query.subType;
    const city = req.query.city;
    const caseType = req.query.caseType;
    const language = req.query.language;

    const rows = category
      ? await dbQuery('SELECT * FROM providers WHERE category = ? ORDER BY name ASC', [category])
      : await dbQuery('SELECT * FROM providers ORDER BY category ASC, name ASC');

    let list = rows.map(parseProvider);

    if (subType && subType !== 'all') {
      list = list.filter((p) => p.subType === subType);
    }
    if (city && city !== 'all') {
      list = list.filter((p) => p.city.toLowerCase() === String(city).toLowerCase());
    }
    if (caseType && caseType !== 'all') {
      list = list.filter((p) => p.caseTypes.includes(caseType));
    }
    if (language && language !== 'all') {
      list = list.filter((p) => p.languages.includes(language));
    }

    return res.json({ providers: list });
  } catch {
    return res.status(500).json({ error: 'Unable to load providers.' });
  }
});

router.get('/requests', requireAuth, async (req, res) => {
  try {
    const rows = await dbQuery(
      `SELECT r.id, r.provider_id, r.request_type, r.case_type, r.preferred_time, r.note, r.status, r.created_at,
              p.name AS provider_name, p.category AS provider_category
       FROM provider_requests r
       LEFT JOIN providers p ON p.id = r.provider_id
       WHERE r.user_id = ?
       ORDER BY r.created_at DESC`,
      [req.auth.userId]
    );
    return res.json({ requests: rows });
  } catch {
    return res.status(500).json({ error: 'Unable to load your requests.' });
  }
});

router.post('/requests', requireAuth, async (req, res) => {
  try {
    const providerId = String(req.body?.providerId || '').trim();
    const requestType = String(req.body?.requestType || '').trim();
    const caseType = req.body?.caseType ? String(req.body.caseType).trim() : null;
    const preferredTime = req.body?.preferredTime ? String(req.body.preferredTime).trim() : null;
    const note = String(req.body?.note || '').trim().slice(0, 800);

    const allowedTypes = ['message', 'appointment', 'callback', 'consultation'];
    if (!providerId || !allowedTypes.includes(requestType)) {
      return res.status(400).json({ error: 'Valid provider and request type are required.' });
    }

    const provider = await dbGet('SELECT id, name FROM providers WHERE id = ?', [providerId]);
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found.' });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO provider_requests
        (id, user_id, provider_id, request_type, case_type, preferred_time, note, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Submitted', ?)`,
      [id, req.auth.userId, providerId, requestType, caseType, preferredTime, note || null, now]
    );

    return res.status(201).json({
      request: {
        id,
        provider_id: providerId,
        provider_name: provider.name,
        request_type: requestType,
        case_type: caseType,
        preferred_time: preferredTime,
        note,
        status: 'Submitted',
        created_at: now,
      },
    });
  } catch {
    return res.status(500).json({ error: 'Could not save your request.' });
  }
});

router.get('/chats/:providerId', requireAuth, async (req, res) => {
  try {
    const rows = await dbQuery(
      `SELECT id, sender, body, created_at
       FROM chat_messages
       WHERE user_id = ? AND provider_id = ?
       ORDER BY created_at ASC`,
      [req.auth.userId, req.params.providerId]
    );
    return res.json({ messages: rows });
  } catch {
    return res.status(500).json({ error: 'Unable to load confidential chat.' });
  }
});

router.post('/chats/:providerId', requireAuth, async (req, res) => {
  try {
    const body = String(req.body?.body || '').trim();
    if (!body || body.length > 1000) {
      return res.status(400).json({ error: 'Message must be 1–1000 characters.' });
    }

    const provider = await dbGet('SELECT id, name FROM providers WHERE id = ?', [
      req.params.providerId,
    ]);
    if (!provider) {
      return res.status(404).json({ error: 'Provider not found.' });
    }

    const now = new Date().toISOString();
    const userMsg = {
      id: crypto.randomUUID(),
      sender: 'user',
      body,
      created_at: now,
    };

    await dbRun(
      `INSERT INTO chat_messages (id, user_id, provider_id, sender, body, created_at)
       VALUES (?, ?, ?, 'user', ?, ?)`,
      [userMsg.id, req.auth.userId, provider.id, body, now]
    );

    const replyBody =
      `Thank you for reaching out privately to ${provider.name}. Your message is saved confidentially (demo placeholder reply). If you need urgent help right now, call 7711 or 991.`;
    const replyTime = new Date(Date.now() + 10).toISOString();
    const replyMsg = {
      id: crypto.randomUUID(),
      sender: 'provider',
      body: replyBody,
      created_at: replyTime,
    };

    await dbRun(
      `INSERT INTO chat_messages (id, user_id, provider_id, sender, body, created_at)
       VALUES (?, ?, ?, 'provider', ?, ?)`,
      [replyMsg.id, req.auth.userId, provider.id, replyBody, replyTime]
    );

    return res.status(201).json({ messages: [userMsg, replyMsg] });
  } catch {
    return res.status(500).json({ error: 'Could not send message.' });
  }
});

export default router;
