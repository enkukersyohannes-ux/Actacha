/**
 * Single configurable file for Enat Bank Loan placeholder rates, tiers, and eligibility rules.
 * Clearly labeled placeholder data — NO real bank integration yet.
 */

export const ENAT_LOAN_CONFIG = {
  disclaimer:
    'Placeholder Enat Bank loan rates and eligibility rules for demonstration only. No real bank API is connected.',
  currency: 'ETB',
  minAmountEtb: 5000,
  maxAmountEtb: 500000,
  defaultAmountEtb: 50000,
  defaultAnnualRatePct: 12.5,
  allowedTermsMonths: [6, 12, 18, 24, 36],
  defaultTermMonths: 12,
  eligibilityRules: {
    minAge: 18,
    minMonthlyIncomeEtb: 3000,
    maxPaymentToIncomeRatio: 0.45,
  },
  products: [
    {
      id: 'women_enterprise',
      name: 'Enat Women Micro-Enterprise Loan (Placeholder)',
      annualRatePct: 12.5,
      maxAmountEtb: 300000,
      description: 'Working capital for women-owned shops, crafts, and agro-processing.',
    },
    {
      id: 'skills_education',
      name: 'Enat Skills & Education Support (Placeholder)',
      annualRatePct: 10.0,
      maxAmountEtb: 150000,
      description: 'Training, certification, or equipment financing with flexible repayment.',
    },
    {
      id: 'household_bridge',
      name: 'Enat Emergency Stability Loan (Placeholder)',
      annualRatePct: 11.0,
      maxAmountEtb: 100000,
      description: 'Short-term housing, health, or family stability bridge financing.',
    },
  ],
};
