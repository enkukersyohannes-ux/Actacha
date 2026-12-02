import { useState } from 'react';
import { evaluateExpression } from '../lib/calculatorMath';

export default function CalculatorTool({ onHaptic }) {
  const [expression, setExpression] = useState('');
  const [display, setDisplay] = useState('0');
  const [evaluated, setEvaluated] = useState(false);

  const press = (val) => {
    onHaptic?.();
    if (val === 'C') {
      setExpression('');
      setDisplay('0');
      setEvaluated(false);
      return;
    }
    if (val === '⌫') {
      if (evaluated) {
        press('C');
        return;
      }
      const next = expression.slice(0, -1);
      setExpression(next);
      setDisplay(next || '0');
      return;
    }
    if (val === '=') {
      if (!expression) return;
      const res = evaluateExpression(expression);
      setDisplay(res);
      setExpression(res === 'Error' ? '' : res);
      setEvaluated(true);
      return;
    }

    const base = evaluated && !'+-×÷'.includes(val) ? '' : expression;
    setEvaluated(false);
    const next = base === '0' && !'+-×÷.'.includes(val) ? val : `${base}${val}`;
    setExpression(next);
    setDisplay(next);
  };

  const keys = [
    'C', '⌫', '%', '÷',
    '7', '8', '9', '×',
    '4', '5', '6', '-',
    '1', '2', '3', '+',
    '0', '.', '=',
  ];

  return (
    <section className="card stack-md" aria-label="Calculator tool">
      <h2 className="card-title" style={{ margin: 0 }}>
        🧮 Calculator
      </h2>
      <div className="calc-display" aria-live="polite">
        <div className="muted" style={{ minHeight: 20 }}>
          {evaluated ? '' : expression}
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 800 }}>{display}</div>
      </div>

      <div className="calc-grid">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            className={`calc-btn ${k === '=' ? 'calc-btn--eq' : ''} ${k === '0' ? 'calc-btn--zero' : ''}`}
            onClick={() => press(k)}
          >
            {k}
          </button>
        ))}
      </div>
    </section>
  );
}
