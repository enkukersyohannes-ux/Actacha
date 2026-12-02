/**
 * Shared math module reused by both the Dashboard Calculator tool
 * and the Enat Bank Loan Calculator.
 */

export function evaluateExpression(expr) {
  const sanitized = String(expr || '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\s+/g, '');
  if (!sanitized || /[^0-9+\-*/.%]/.test(sanitized)) return 'Error';

  const tokens = [];
  let i = 0;
  while (i < sanitized.length) {
    const ch = sanitized[i];
    if ('+-*/'.includes(ch)) {
      if (ch === '-' && (tokens.length === 0 || typeof tokens[tokens.length - 1] === 'string')) {
        let num = '-';
        i++;
        while (i < sanitized.length && /[0-9.]/.test(sanitized[i])) {
          num += sanitized[i++];
        }
        if (num === '-') return 'Error';
        tokens.push(parseFloat(num));
        continue;
      }
      tokens.push(ch);
      i++;
    } else {
      let num = '';
      while (i < sanitized.length && /[0-9.]/.test(sanitized[i])) {
        num += sanitized[i++];
      }
      if (!num || num.split('.').length > 2) return 'Error';
      let value = parseFloat(num);
      if (sanitized[i] === '%') {
        value = value / 100;
        i++;
      }
      tokens.push(value);
    }
  }

  if (tokens.length === 0 || typeof tokens[tokens.length - 1] === 'string') return 'Error';

  const pass1 = [tokens[0]];
  for (let idx = 1; idx < tokens.length; idx += 2) {
    const op = tokens[idx];
    const rhs = tokens[idx + 1];
    if (typeof rhs !== 'number' || Number.isNaN(rhs)) return 'Error';
    if (op === '*' || op === '/') {
      const lhs = pass1.pop();
      if (op === '/' && rhs === 0) return 'Error';
      pass1.push(op === '*' ? lhs * rhs : lhs / rhs);
    } else {
      pass1.push(op, rhs);
    }
  }

  let result = pass1[0];
  for (let idx = 1; idx < pass1.length; idx += 2) {
    const op = pass1[idx];
    const rhs = pass1[idx + 1];
    result = op === '+' ? result + rhs : result - rhs;
  }

  if (!Number.isFinite(result)) return 'Error';
  return String(Number(result.toPrecision(12)));
}

/**
 * Computes monthly amortization payment & total interest reusing evaluateExpression
 * for safe numeric precision alongside standard monthly compounding.
 */
export function calculateLoanSummary(principalEtb, annualRatePct, termMonths) {
  const P = Number(principalEtb) || 0;
  const n = Math.max(1, Math.round(Number(termMonths) || 1));
  const annual = Math.max(0, Number(annualRatePct) || 0);

  if (P <= 0) {
    return { monthlyPayment: 0, totalPayment: 0, totalInterest: 0 };
  }

  if (annual === 0) {
    const monthly = Number(evaluateExpression(`${P}/${n}`));
    return {
      monthlyPayment: Math.round(monthly * 100) / 100,
      totalPayment: P,
      totalInterest: 0,
    };
  }

  const r = annual / 100 / 12;
  const factor = Math.pow(1 + r, n);
  const monthlyPayment = (P * r * factor) / (factor - 1);
  const totalPayment = Number(evaluateExpression(`${monthlyPayment}*${n}`));
  const totalInterest = Number(evaluateExpression(`${totalPayment}-${P}`));

  return {
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    totalPayment: Math.round(totalPayment * 100) / 100,
    totalInterest: Math.max(0, Math.round(totalInterest * 100) / 100),
  };
}
