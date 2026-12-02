import crypto from 'node:crypto';
import express from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { dbGet, dbRun } from '../db.js';
import {
  clearAuthCookie,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
});

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many reset attempts. Please wait 15 minutes and try again.' },
});

function normalizeContact(raw) {
  return String(raw || '').trim().toLowerCase().replace(/\s+/g, '');
}

function isValidContact(contact) {
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const isPhone = /^\+?[0-9]{7,15}$/.test(contact);
  return isEmail || isPhone;
}

function serializeUser(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    contact: row.contact,
    preferredLanguage: row.preferred_language,
    usesScreenReader: Boolean(row.uses_screen_reader),
    accessibilityMode: Boolean(row.accessibility_mode),
    largeText: Boolean(row.large_text),
    highContrast: Boolean(row.high_contrast),
    darkMode: Boolean(row.dark_mode),
  };
}

router.post('/register', async (req, res) => {
  try {
    const fullName = String(req.body?.fullName || '').trim();
    const contact = normalizeContact(req.body?.contact);
    const password = String(req.body?.password || '');
    const preferredLanguage = req.body?.preferredLanguage === 'en' ? 'en' : 'am';
    const usesScreenReader = Boolean(req.body?.usesScreenReader);

    if (fullName.length < 2 || fullName.length > 80) {
      return res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
    }
    if (!isValidContact(contact)) {
      return res.status(400).json({ error: 'Please enter a valid phone number or email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const existing = await dbGet('SELECT id FROM users WHERE contact = ?', [contact]);
    if (existing) {
      return res.status(409).json({ error: 'An account with that phone or email already exists.' });
    }

    const id = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString();
    const srFlag = usesScreenReader ? 1 : 0;

    await dbRun(
      `INSERT INTO users
        (id, full_name, contact, password_hash, preferred_language, uses_screen_reader, accessibility_mode, large_text, high_contrast, dark_mode, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)`,
      [id, fullName, contact, passwordHash, preferredLanguage, srFlag, srFlag, srFlag, now]
    );

    const created = await dbGet('SELECT * FROM users WHERE id = ?', [id]);
    const token = signAuthToken(created);
    setAuthCookie(res, token);

    return res.status(201).json({ user: serializeUser(created), token });
  } catch (err) {
    return res.status(500).json({ error: 'Could not complete registration. Please try again.' });
  }
});

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const contact = normalizeContact(req.body?.contact);
    const password = String(req.body?.password || '');

    if (!contact || !password) {
      return res.status(400).json({ error: 'Phone/email and password are required.' });
    }

    const user = await dbGet('SELECT * FROM users WHERE contact = ?', [contact]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid phone/email or password.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid phone/email or password.' });
    }

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    return res.json({ user: serializeUser(user), token });
  } catch {
    return res.status(500).json({ error: 'Could not log in right now.' });
  }
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
});

router.post('/request-reset', resetLimiter, async (req, res) => {
  try {
    const contact = normalizeContact(req.body?.contact);
    if (!isValidContact(contact)) {
      return res.status(400).json({ error: 'Please enter a valid phone number or email address.' });
    }

    const user = await dbGet('SELECT id FROM users WHERE contact = ?', [contact]);
    if (!user) {
      return res.json({
        message: 'If an account matches that contact, a reset code has been prepared.',
      });
    }

    const code = String(crypto.randomInt(100000, 999999));
    const tokenHash = crypto.createHash('sha256').update(code).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    await dbRun(
      'INSERT INTO password_resets (id, user_id, token_hash, expires_at, used_at) VALUES (?, ?, ?, ?, NULL)',
      [crypto.randomUUID(), user.id, tokenHash, expiresAt]
    );

    return res.json({
      message: 'Reset code created (15-minute expiry).',
      demoResetCode: code,
    });
  } catch {
    return res.status(500).json({ error: 'Unable to start password reset.' });
  }
});

router.post('/reset-password', resetLimiter, async (req, res) => {
  try {
    const contact = normalizeContact(req.body?.contact);
    const code = String(req.body?.code || '').trim();
    const newPassword = String(req.body?.newPassword || '');

    if (!contact || !code || newPassword.length < 8) {
      return res.status(400).json({
        error: 'Contact, 6-digit reset code, and new password (min 8 chars) are required.',
      });
    }

    const user = await dbGet('SELECT id FROM users WHERE contact = ?', [contact]);
    if (!user) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }

    const tokenHash = crypto.createHash('sha256').update(code).digest('hex');
    const resetRow = await dbGet(
      `SELECT * FROM password_resets
       WHERE user_id = ? AND token_hash = ? AND used_at IS NULL
       ORDER BY expires_at DESC LIMIT 1`,
      [user.id, tokenHash]
    );

    if (!resetRow || new Date(resetRow.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }

    const nextHash = await bcrypt.hash(newPassword, 10);
    await dbRun('UPDATE users SET password_hash = ? WHERE id = ?', [nextHash, user.id]);
    await dbRun('UPDATE password_resets SET used_at = ? WHERE id = ?', [
      new Date().toISOString(),
      resetRow.id,
    ]);

    return res.json({ ok: true, message: 'Password updated. You may now log in.' });
  } catch {
    return res.status(500).json({ error: 'Unable to reset password.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await dbGet('SELECT * FROM users WHERE id = ?', [req.auth.userId]);
  if (!user) {
    clearAuthCookie(res);
    return res.status(401).json({ error: 'User not found.' });
  }
  return res.json({ user: serializeUser(user) });
});

router.patch('/preferences', requireAuth, async (req, res) => {
  const current = await dbGet('SELECT * FROM users WHERE id = ?', [req.auth.userId]);
  if (!current) return res.status(404).json({ error: 'User not found.' });

  const preferredLanguage =
    req.body?.preferredLanguage === 'en' || req.body?.preferredLanguage === 'am'
      ? req.body.preferredLanguage
      : current.preferred_language;
  const accessibilityMode =
    typeof req.body?.accessibilityMode === 'boolean'
      ? req.body.accessibilityMode
        ? 1
        : 0
      : current.accessibility_mode;
  const largeText =
    typeof req.body?.largeText === 'boolean' ? (req.body.largeText ? 1 : 0) : current.large_text;
  const highContrast =
    typeof req.body?.highContrast === 'boolean'
      ? req.body.highContrast
        ? 1
        : 0
      : current.high_contrast;
  const darkMode =
    typeof req.body?.darkMode === 'boolean' ? (req.body.darkMode ? 1 : 0) : current.dark_mode;

  await dbRun(
    `UPDATE users
     SET preferred_language = ?, accessibility_mode = ?, large_text = ?, high_contrast = ?, dark_mode = ?
     WHERE id = ?`,
    [preferredLanguage, accessibilityMode, largeText, highContrast, darkMode, current.id]
  );

  const updated = await dbGet('SELECT * FROM users WHERE id = ?', [current.id]);
  return res.json({ user: serializeUser(updated) });
});

export default router;
