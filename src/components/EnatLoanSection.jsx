import { useEffect, useMemo, useState } from 'react';
import { ENAT_LOAN_CONFIG } from '../config/loanConfig';
import { calculateLoanSummary } from '../lib/calculatorMath';
import { apiRequest } from '../lib/api';

export default function EnatLoanSection({ user, onSpeak }) {
  const [selectedProductId, setSelectedProductId] = useState(ENAT_LOAN_CONFIG.products[0].id);
  const [amountEtb, setAmountEtb] = useState(ENAT_LOAN_CONFIG.defaultAmountEtb);
  const [annualRate, setAnnualRate] = useState(ENAT_LOAN_CONFIG.defaultAnnualRatePct);
  const [termMonths, setTermMonths] = useState(ENAT_LOAN_CONFIG.defaultTermMonths);

  // Eligibility inputs
  const [age, setAge] = useState(26);
  const [monthlyIncome, setMonthlyIncome] = useState(12000);
  const [existingDebt, setExistingDebt] = useState(0);
  const [eligibilityResult, setEligibilityResult] = useState(null);

  // Application form & tracker
  const [purpose, setPurpose] = useState('Small retail shop inventory');
  const [loans, setLoans] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const summary = useMemo(
    () => calculateLoanSummary(amountEtb, annualRate, termMonths),
    [amountEtb, annualRate, termMonths]
  );

  useEffect(() => {
    apiRequest('/api/loans')
      .then((res) => setLoans(res.loans || []))
      .catch(() => setLoans([]));
  }, []);

  const handleSelectProduct = (prodId) => {
    setSelectedProductId(prodId);
    const prod = ENAT_LOAN_CONFIG.products.find((p) => p.id === prodId);
    if (prod) {
      setAnnualRate(prod.annualRatePct);
      if (amountEtb > prod.maxAmountEtb) setAmountEtb(prod.maxAmountEtb);
    }
  };

  const handleCheckEligibility = (e) => {
    e.preventDefault();
    const rules = ENAT_LOAN_CONFIG.eligibilityRules;
    const totalMonthlyObligation = Number(existingDebt) + summary.monthlyPayment;
    const ratio = monthlyIncome > 0 ? totalMonthlyObligation / monthlyIncome : 1;

    const reasons = [];
    if (Number(age) < rules.minAge) reasons.push(`Minimum age is ${rules.minAge}.`);
    if (Number(monthlyIncome) < rules.minMonthlyIncomeEtb) {
      reasons.push(`Minimum placeholder monthly income is ${rules.minMonthlyIncomeEtb} ETB.`);
    }
    if (ratio > rules.maxPaymentToIncomeRatio) {
      reasons.push(
        `Monthly repayment + debt (${Math.round(totalMonthlyObligation)} ETB) exceeds ${Math.round(
          rules.maxPaymentToIncomeRatio * 100
        )}% of monthly income.`
      );
    }

    setEligibilityResult({
      eligible: reasons.length === 0,
      reasons,
    });
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg('');
    try {
      const res = await apiRequest('/api/loans', {
        method: 'POST',
        body: JSON.stringify({
          fullName: user.fullName,
          amountEtb: Number(amountEtb),
          termMonths: Number(termMonths),
          annualRate: Number(annualRate),
          monthlyIncomeEtb: Number(monthlyIncome),
          purpose,
          eligible: eligibilityResult ? eligibilityResult.eligible : true,
        }),
      });
      if (res?.loan) {
        setLoans((prev) => [res.loan, ...prev]);
      }
      setStatusMsg('Placeholder Enat Bank loan application submitted to tracker.');
    } catch (err) {
      setStatusMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvanceDemo = async (loanId) => {
    try {
      const res = await apiRequest(`/api/loans/${loanId}/advance-demo`, { method: 'POST' });
      if (res?.loan) {
        setLoans((prev) => prev.map((l) => (l.id === loanId ? res.loan : l)));
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="stack-md">
      <section className="card stack-sm">
        <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
          <h2 className="card-title" style={{ margin: 0 }}>
            🏦 Enat Bank Loan (Placeholder Demo)
          </h2>
          {onSpeak && (
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() =>
                onSpeak(
                  `Enat Bank Loan calculator. Estimated monthly payment is ${summary.monthlyPayment} Ethiopian Birr for ${termMonths} months.`
                )
              }
            >
              🔊 Read
            </button>
          )}
        </div>
        <div className="alert alert--info" role="note">
          <span>ℹ️</span>
          <span>{ENAT_LOAN_CONFIG.disclaimer}</span>
        </div>
      </section>

      {/* 1. Loan Calculator */}
      <section className="card stack-md" aria-labelledby="loan-calc-title">
        <h3 id="loan-calc-title" className="card-title" style={{ margin: 0 }}>
          1. Loan Calculator (Reuses Calculator Math)
        </h3>

        <div>
          <label className="field-label" htmlFor="loan-product">
            Loan Product (Configurable Placeholder)
          </label>
          <select
            id="loan-product"
            className="select"
            value={selectedProductId}
            onChange={(e) => handleSelectProduct(e.target.value)}
          >
            {ENAT_LOAN_CONFIG.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.annualRatePct}% APR)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor="loan-amount">
            Amount ({ENAT_LOAN_CONFIG.currency}): {Number(amountEtb).toLocaleString()}
          </label>
          <input
            id="loan-amount"
            type="number"
            className="input"
            min={ENAT_LOAN_CONFIG.minAmountEtb}
            max={ENAT_LOAN_CONFIG.maxAmountEtb}
            step={1000}
            value={amountEtb}
            onChange={(e) => setAmountEtb(Number(e.target.value))}
          />
        </div>

        <div className="row-wrap">
          <div style={{ flex: '1 1 140px' }}>
            <label className="field-label" htmlFor="loan-rate">
              Annual Rate (%)
            </label>
            <input
              id="loan-rate"
              type="number"
              step="0.5"
              min="0"
              max="40"
              className="input"
              value={annualRate}
              onChange={(e) => setAnnualRate(Number(e.target.value))}
            />
          </div>

          <div style={{ flex: '1 1 140px' }}>
            <label className="field-label" htmlFor="loan-term">
              Term (Months)
            </label>
            <select
              id="loan-term"
              className="select"
              value={termMonths}
              onChange={(e) => setTermMonths(Number(e.target.value))}
            >
              {ENAT_LOAN_CONFIG.allowedTermsMonths.map((m) => (
                <option key={m} value={m}>
                  {m} months
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className="row-wrap"
          style={{
            justifyContent: 'space-between',
            padding: 14,
            borderRadius: 14,
            background: 'var(--primary-soft)',
          }}
          aria-live="polite"
        >
          <div>
            <div className="muted">Monthly Payment</div>
            <strong style={{ fontSize: '1.25rem' }}>
              {summary.monthlyPayment.toLocaleString()} ETB
            </strong>
          </div>
          <div>
            <div className="muted">Total Interest</div>
            <strong>{summary.totalInterest.toLocaleString()} ETB</strong>
          </div>
          <div>
            <div className="muted">Total Repayment</div>
            <strong>{summary.totalPayment.toLocaleString()} ETB</strong>
          </div>
        </div>
      </section>

      {/* 2. Eligibility Check */}
      <form className="card stack-md" onSubmit={handleCheckEligibility}>
        <h3 className="card-title" style={{ margin: 0 }}>
          2. Eligibility Check
        </h3>

        <div className="row-wrap">
          <div style={{ flex: '1 1 110px' }}>
            <label className="field-label" htmlFor="elig-age">
              Age
            </label>
            <input
              id="elig-age"
              type="number"
              className="input"
              value={age}
              onChange={(e) => setAge(Number(e.target.value))}
            />
          </div>

          <div style={{ flex: '1 1 140px' }}>
            <label className="field-label" htmlFor="elig-income">
              Monthly Income (ETB)
            </label>
            <input
              id="elig-income"
              type="number"
              className="input"
              value={monthlyIncome}
              onChange={(e) => setMonthlyIncome(Number(e.target.value))}
            />
          </div>

          <div style={{ flex: '1 1 140px' }}>
            <label className="field-label" htmlFor="elig-debt">
              Existing Monthly Debt (ETB)
            </label>
            <input
              id="elig-debt"
              type="number"
              className="input"
              value={existingDebt}
              onChange={(e) => setExistingDebt(Number(e.target.value))}
            />
          </div>
        </div>

        <button type="submit" className="btn btn--secondary">
          ✓ Check Placeholder Eligibility
        </button>

        {eligibilityResult && (
          <div
            className={`alert ${eligibilityResult.eligible ? 'alert--info' : 'alert--danger'}`}
            role="status"
          >
            <span>{eligibilityResult.eligible ? '✅' : '⚠️'}</span>
            <span>
              {eligibilityResult.eligible
                ? 'Eligible under placeholder rules! You can submit a demo application below.'
                : `Not yet eligible: ${eligibilityResult.reasons.join(' ')}`}
            </span>
          </div>
        )}
      </form>

      {/* 3. Application Form */}
      <form className="card stack-md" onSubmit={handleApply}>
        <h3 className="card-title" style={{ margin: 0 }}>
          3. Loan Application Form (Placeholder)
        </h3>

        <div>
          <label className="field-label" htmlFor="loan-purpose">
            Purpose of Loan
          </label>
          <input
            id="loan-purpose"
            type="text"
            className="input"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            required
          />
        </div>

        {statusMsg && (
          <div className="alert alert--info" role="status">
            {statusMsg}
          </div>
        )}

        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? '...' : '📩 Submit Placeholder Application'}
        </button>
      </form>

      {/* 4. Status Tracker */}
      <section className="card stack-sm" aria-label="Loan status tracker">
        <h3 className="card-title" style={{ margin: 0 }}>
          4. Application Status Tracker
        </h3>
        {loans.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            No applications submitted yet.
          </p>
        ) : (
          loans.map((l) => (
            <article
              key={l.id}
              className="stack-sm"
              style={{
                padding: 12,
                borderRadius: 12,
                background: 'var(--surface-soft)',
                border: '1px solid var(--border)',
              }}
            >
              <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
                <strong>
                  {Number(l.amount_etb).toLocaleString()} ETB • {l.term_months} mo ({l.annual_rate}%)
                </strong>
                <span
                  className={`status-pill ${
                    l.status === 'Approved (Demo)'
                      ? 'status-pill--confirmed'
                      : l.status === 'Under Review'
                        ? 'status-pill--pending'
                        : ''
                  }`}
                >
                  {l.status === 'Approved (Demo)' ? '✅' : l.status === 'Under Review' ? '⏳' : '📝'}{' '}
                  {l.status}
                </span>
              </div>
              <div>
                {(() => {
                  const stage =
                    l.status === 'Approved (Demo)' ? 3 : l.status === 'Under Review' ? 2 : 1;
                  const pct = Math.round((stage / 3) * 100);
                  return (
                    <div className="stack-sm">
                      <div className="row-wrap" style={{ justifyContent: 'space-between', fontSize: '0.82rem' }}>
                        <span>Stage {stage} of 3</span>
                        <strong>{pct}% Complete</strong>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })()}
              </div>
              <div className="muted">
                Purpose: {l.purpose} • Monthly: {Number(l.monthly_payment).toLocaleString()} ETB
              </div>
              {l.status !== 'Approved (Demo)' && (
                <div>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => handleAdvanceDemo(l.id)}
                  >
                    Simulate Next Review Stage
                  </button>
                </div>
              )}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
