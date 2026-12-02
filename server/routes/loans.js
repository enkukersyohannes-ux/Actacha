import crypto from 'node:crypto';
import express from 'express';
import { dbGet, dbQuery, dbRun } from '../db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

function computeLoan(amountEtb, annualRatePct, termMonths) {
  const P = Number(amountEtb);
  const n = Math.max(1, Math.round(Number(termMonths)));
  const annual = Math.max(0, Number(annualRatePct));
  if (annual === 0) {
    const monthly = Math.round((P / n) * 100) / 100;
    return { monthlyPayment: monthly, totalInterest: 0 };
  }
  const r = annual / 100 / 12;
  const factor = Math.pow(1 + r, n);
  const monthlyPayment = (P * r * factor) / (factor - 1);
  const totalInterest = Math.max(0, monthlyPayment * n - P);
  return {
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
  };
}

router.get('/loans', requireAuth, async (req, res) => {
  try {
    const rows = await dbQuery(
      'SELECT * FROM loan_applications WHERE user_id = ? ORDER BY created_at DESC',
      [req.auth.userId]
    );
    return res.json({ loans: rows });
  } catch {
    return res.status(500).json({ error: 'Unable to fetch loan applications.' });
  }
});

router.post('/loans', requireAuth, async (req, res) => {
  try {
    const fullName = String(req.body?.fullName || '').trim();
    const amountEtb = Number(req.body?.amountEtb);
    const termMonths = Math.round(Number(req.body?.termMonths));
    const annualRate = Number(req.body?.annualRate);
    const monthlyIncomeEtb = Number(req.body?.monthlyIncomeEtb);
    const purpose = String(req.body?.purpose || '').trim().slice(0, 200);
    const eligible = req.body?.eligible ? 1 : 0;

    if (fullName.length < 2) {
      return res.status(400).json({ error: 'Applicant full name is required.' });
    }
    if (!Number.isFinite(amountEtb) || amountEtb < 1000 || amountEtb > 1000000) {
      return res.status(400).json({ error: 'Please enter a valid loan amount.' });
    }
    if (!Number.isFinite(termMonths) || termMonths < 1 || termMonths > 120) {
      return res.status(400).json({ error: 'Please choose a valid loan term in months.' });
    }
    if (!Number.isFinite(monthlyIncomeEtb) || monthlyIncomeEtb < 0) {
      return res.status(400).json({ error: 'Please enter a valid monthly income.' });
    }
    if (!purpose) {
      return res.status(400).json({ error: 'Please describe the loan purpose.' });
    }

    const { monthlyPayment, totalInterest } = computeLoan(amountEtb, annualRate, termMonths);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO loan_applications
        (id, user_id, full_name, amount_etb, term_months, annual_rate, monthly_payment, total_interest, purpose, monthly_income_etb, eligible, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted', ?)`,
      [
        id,
        req.auth.userId,
        fullName,
        amountEtb,
        termMonths,
        annualRate,
        monthlyPayment,
        totalInterest,
        purpose,
        monthlyIncomeEtb,
        eligible,
        now,
      ]
    );

    const created = await dbGet('SELECT * FROM loan_applications WHERE id = ?', [id]);
    return res.status(201).json({ loan: created });
  } catch {
    return res.status(500).json({ error: 'Could not submit loan application.' });
  }
});

router.post('/loans/:id/advance-demo', requireAuth, async (req, res) => {
  try {
    const loan = await dbGet(
      'SELECT * FROM loan_applications WHERE id = ? AND user_id = ?',
      [req.params.id, req.auth.userId]
    );
    if (!loan) return res.status(404).json({ error: 'Application not found.' });

    const nextStatus =
      loan.status === 'Submitted'
        ? 'Under Review'
        : loan.status === 'Under Review'
          ? 'Approved (Demo)'
          : 'Approved (Demo)';

    await dbRun('UPDATE loan_applications SET status = ? WHERE id = ?', [nextStatus, loan.id]);
    const updated = await dbGet('SELECT * FROM loan_applications WHERE id = ?', [loan.id]);
    return res.json({ loan: updated });
  } catch {
    return res.status(500).json({ error: 'Unable to update application status.' });
  }
});

export default router;
