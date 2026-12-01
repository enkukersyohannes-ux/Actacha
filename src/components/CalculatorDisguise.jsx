import { useState, useEffect, useCallback } from 'react';

const SECRET_EXPRESSION = '12+34';

/**
 * Safe arithmetic evaluator (no eval/Function) supporting +, -, *, /, decimals, and %.
 */
function evaluateExpression(expr) {
  const sanitized = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!sanitized || /[^0-9+\-*/.%]/.test(sanitized)) return 'Error';

  const tokens = [];
  let i = 0;
  while (i < sanitized.length) {
    const ch = sanitized[i];
    if ('+-*/'.includes(ch)) {
      // Handle leading unary minus or unary minus after operator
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

  // Pass 1: * and /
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

  // Pass 2: + and -
  let result = pass1[0];
  for (let idx = 1; idx < pass1.length; idx += 2) {
    const op = pass1[idx];
    const rhs = pass1[idx + 1];
    result = op === '+' ? result + rhs : result - rhs;
  }

  if (!Number.isFinite(result)) return 'Error';
  return String(Number(result.toPrecision(12)));
}

export default function CalculatorDisguise({ onUnlock }) {
  const [expression, setExpression] = useState('');
  const [display, setDisplay] = useState('0');
  const [justEvaluated, setJustEvaluated] = useState(false);

  const handleClear = useCallback(() => {
    setExpression('');
    setDisplay('0');
    setJustEvaluated(false);
  }, []);

  const handleBackspace = useCallback(() => {
    if (justEvaluated) {
      handleClear();
      return;
    }
    setExpression((prev) => {
      const next = prev.slice(0, -1);
      setDisplay(next || '0');
      return next;
    });
  }, [justEvaluated, handleClear]);

  const handleInput = useCallback(
    (char) => {
      const isOp = ['+', '-', '×', '÷'].includes(char);
      setExpression((prev) => {
        let base = prev;
        if (justEvaluated) {
          base = isOp && display !== 'Error' ? display : '';
          setJustEvaluated(false);
        }

        if (isOp) {
          if (!base) {
            if (char === '-') {
              setDisplay('-');
              return '-';
            }
            return '';
          }
          const last = base[base.length - 1];
          const next = ['+', '-', '×', '÷'].includes(last) ? base.slice(0, -1) + char : base + char;
          setDisplay(next);
          return next;
        }

        if (char === '.') {
          const lastPart = base.split(/[+\-×÷]/).pop() || '';
          if (lastPart.includes('.')) return base;
          const next = lastPart === '' ? `${base}0.` : `${base}.`;
          setDisplay(next);
          return next;
        }

        if (char === '%') {
          if (!base || ['+', '-', '×', '÷', '%'].includes(base[base.length - 1])) return base;
          const next = `${base}%`;
          setDisplay(next);
          return next;
        }

        const next = base === '0' ? char : `${base}${char}`;
        setDisplay(next);
        return next;
      });
    },
    [display, justEvaluated]
  );

  const handleToggleSign = useCallback(() => {
    setExpression((prev) => {
      const src = prev || (display !== '0' && display !== 'Error' ? display : '');
      if (!src) return '';
      const next = src.startsWith('-') ? src.slice(1) : `-${src}`;
      setDisplay(next);
      setJustEvaluated(false);
      return next;
    });
  }, [display]);

  const handleEquals = useCallback(() => {
    const normalized = expression.replace(/\s+/g, '');
    if (normalized === SECRET_EXPRESSION) {
      setExpression('');
      setDisplay('0');
      setJustEvaluated(false);
      onUnlock();
      return;
    }

    if (!normalized) return;
    const result = evaluateExpression(normalized);
    setDisplay(result);
    setExpression(result === 'Error' ? '' : result);
    setJustEvaluated(true);
  }, [expression, onUnlock]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        handleInput(e.key);
      } else if (e.key === '+') {
        handleInput('+');
      } else if (e.key === '-') {
        handleInput('-');
      } else if (e.key === '*') {
        handleInput('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleInput('÷');
      } else if (e.key === '.' || e.key === '%') {
        handleInput(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') {
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleInput, handleEquals, handleBackspace, handleClear]);

  return (
    <main className="calc-page" aria-label="Calculator">
      <section className="calc-shell">
        <div className="calc-topbar">
          <span>Simple Calc</span>
          <span>STD</span>
        </div>

        <div className="calc-display" aria-live="polite">
          <div className="calc-expression">{justEvaluated ? '' : expression || ' '}</div>
          <div className="calc-value" data-testid="calc-display">
            {display}
          </div>
        </div>

        <div className="calc-grid">
          <button type="button" className="calc-btn calc-btn--fn" onClick={handleClear}>
            C
          </button>
          <button type="button" className="calc-btn calc-btn--fn" onClick={handleToggleSign}>
            ±
          </button>
          <button type="button" className="calc-btn calc-btn--fn" onClick={() => handleInput('%')}>
            %
          </button>
          <button type="button" className="calc-btn calc-btn--op" onClick={() => handleInput('÷')}>
            ÷
          </button>

          <button type="button" className="calc-btn" onClick={() => handleInput('7')}>
            7
          </button>
          <button type="button" className="calc-btn" onClick={() => handleInput('8')}>
            8
          </button>
          <button type="button" className="calc-btn" onClick={() => handleInput('9')}>
            9
          </button>
          <button type="button" className="calc-btn calc-btn--op" onClick={() => handleInput('×')}>
            ×
          </button>

          <button type="button" className="calc-btn" onClick={() => handleInput('4')}>
            4
          </button>
          <button type="button" className="calc-btn" onClick={() => handleInput('5')}>
            5
          </button>
          <button type="button" className="calc-btn" onClick={() => handleInput('6')}>
            6
          </button>
          <button type="button" className="calc-btn calc-btn--op" onClick={() => handleInput('-')}>
            -
          </button>

          <button type="button" className="calc-btn" onClick={() => handleInput('1')}>
            1
          </button>
          <button type="button" className="calc-btn" onClick={() => handleInput('2')}>
            2
          </button>
          <button type="button" className="calc-btn" onClick={() => handleInput('3')}>
            3
          </button>
          <button type="button" className="calc-btn calc-btn--op" onClick={() => handleInput('+')}>
            +
          </button>

          <button type="button" className="calc-btn calc-btn--zero" onClick={() => handleInput('0')}>
            0
          </button>
          <button type="button" className="calc-btn" onClick={() => handleInput('.')}>
            .
          </button>
          <button type="button" className="calc-btn calc-btn--eq" onClick={handleEquals}>
            =
          </button>
        </div>

        <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="calc-btn calc-btn--fn"
            style={{ minHeight: 40, padding: '0 14px', fontSize: '0.95rem' }}
            onClick={handleBackspace}
            aria-label="Backspace"
          >
            ⌫
          </button>
        </div>
      </section>
    </main>
  );
}
