import { Decisions } from './Scenario';
import { useState } from 'react';
import { GradientDescent, Tokenizer, Attention, NextToken, Overfit } from './Play';
import { useProgress } from './useProgress';

const labs = {
  'what-is-optimisation': [
    'Find the minimum',
    'Position',
    -5,
    5,
    0.1,
    'Find a position with loss below 0.05.',
    'The lowest point is where the slope changes sign.',
  ],
  'stochastic-gradient-descent': [
    'Sample a noisy gradient',
    'Batch size',
    1,
    32,
    1,
    'Reduce the typical error below 0.2.',
    'Independent samples reduce standard error by the square root of batch size.',
  ],
  'momentum-and-adam': [
    'Smooth a noisy signal',
    'Momentum',
    0,
    0.95,
    0.05,
    'Keep the final six filtered gradients within 0.15 of 1.',
    'A running average smooths alternating gradients. Too much memory slows the initial response.',
  ],
  'practical-optimisation': [
    'Choose a checkpoint',
    'Epoch',
    1,
    20,
    1,
    'Pick the lowest validation loss.',
    'Training loss keeps falling after validation loss begins to rise. Keep the best validation checkpoint.',
  ],
  'linear-regression-with-scikit-learn': [
    'Fit a line',
    'Slope',
    0,
    2,
    0.05,
    'Bring mean squared error below 0.02.',
    'Each residual is a vertical distance. Squaring makes large misses expensive.',
  ],
  'decision-trees': [
    'Separate two classes',
    'Split',
    1,
    9,
    1,
    'Make both leaves pure.',
    'A leaf with one class has zero Gini impurity.',
  ],
  'classification-metrics': [
    'Screen a queue',
    'Threshold',
    0.1,
    0.9,
    0.1,
    'Catch all positives with at most one false alarm.',
    'Points at or above the threshold are flagged. Lower it to catch more cases.',
  ],
  'approximate-search': [
    'Probe a vector index',
    'Clusters searched',
    1,
    8,
    1,
    'Recover at least 9 of 10 neighbors within 12 ms.',
    'In this toy index each extra cluster costs 2 ms. Wider search gives diminishing returns.',
  ],
} as const;
type Key = keyof typeof labs;
export function Experiment({ id }: { id: Key }) {
  const [title, label, min, max, step, goal, why] = labs[id];
  const [v, set] = useState<number>(min);
  const [seed, reroll] = useState(1);
  const [state, store] = useProgress();
  const [error, say] = useState('');
  const seq = (n: number, fn: (i: number) => number) => Array.from({ length: n }, (_, i) => fn(i));
  let line: number[] = [],
    other: number[] = [],
    dots: number[] = [],
    marker = -1,
    score = '',
    ok = false,
    classes: boolean[] = [];
  switch (id) {
    case 'what-is-optimisation': {
      line = seq(101, (i) => (i / 10 - 7) ** 2 / 49);
      marker = (v + 5) / 10;
      const loss = (v - 2) ** 2;
      score = 'Loss ' + loss.toFixed(2);
      ok = loss < 0.05;
      break;
    }
    case 'stochastic-gradient-descent': {
      let r = seed;
      line = seq(
        28,
        () =>
          0.5 +
          (0.45 * seq(v, () => ((r = (r * 16807) % 2147483647) % 2 ? 1 : -1)).reduce((a, b) => a + b, 0)) / v,
      );
      other = [0.5, 0.5];
      score = 'Standard error ' + (1 / Math.sqrt(v)).toFixed(3);
      ok = v > 25;
      break;
    }
    case 'momentum-and-adam': {
      let avg = 0;
      other = seq(24, (i) => (i % 2 ? 0.95 : 0.05));
      line = other.map((x) => (avg = v * avg + (1 - v) * x));
      ok = line.slice(-6).every((x) => Math.abs(2 * x - 1) < 0.15);
      score = 'Final filtered gradient ' + (2 * avg).toFixed(2);
      break;
    }
    case 'practical-optimisation': {
      other = seq(20, (i) => 0.8 / (i + 1));
      line = seq(20, (i) => 0.15 + 0.005 * (i - 8) ** 2);
      marker = (v - 1) / 19;
      score = 'Validation ' + line[v - 1].toFixed(3) + ' · Training ' + other[v - 1].toFixed(3);
      ok = v === 9;
      break;
    }
    case 'linear-regression-with-scikit-learn': {
      dots = [0, 0.12, 0.28, 0.36, 0.53, 0.64, 0.8];
      line = [0, v / 2];
      const mse = dots.reduce((s, y, i) => s + (2 * y - (v * i) / 6) ** 2, 0) / 7;
      score = 'MSE ' + mse.toFixed(3);
      ok = mse < 0.02;
      break;
    }
    case 'decision-trees': {
      dots = seq(10, (i) => 0.36 + 0.08 * (i % 4));
      classes = dots.map((_, i) => i >= 6);
      marker = (v - 0.5) / 9;
      const g = (n: number, k: number) => (2 * k * (n - k)) / n / 10;
      score = 'Weighted Gini ' + (g(v, Math.min(6, v)) + g(10 - v, Math.max(0, 6 - v))).toFixed(3);
      ok = v === 6;
      break;
    }
    case 'classification-metrics': {
      dots = [0.21, 0.16, 0.48, 0.36, 0.62, 0.55, 0.78, 0.91];
      classes = dots.map((_, i) => [4, 6, 7].includes(i));
      const tp = dots.filter((y, i) => y >= v && classes[i]).length,
        fp = dots.filter((y, i) => y >= v && !classes[i]).length;
      score = tp + '/3 positives · ' + fp + ' false alarms';
      ok = tp === 3 && fp <= 1;
      break;
    }
    case 'approximate-search': {
      line = [0.2, 0.5, 0.6, 0.7, 0.8, 0.9, 0.9, 1];
      marker = (v - 1) / 7;
      score = line[v - 1] * 10 + '/10 neighbors · ' + 2 * v + ' ms';
      ok = v === 6;
      break;
    }
  }
  const x = (i: number, n: number) => 15 + (i * 330) / (n - 1),
    y = (a: number) => 166 - 145 * a;
  return (
    <section className="studio lab">
      <small>Experiment</small>
      <h2>{title}</h2>
      <p>{goal}</p>
      <svg viewBox="0 0 360 185" role="img" aria-label={title + '. ' + score}>
        {seq(6, (i) => i).map((i) => (
          <path key={i} d={'M15 ' + y(i / 5) + 'h330'} stroke="var(--air-border)" />
        ))}
        {[line, other].map(
          (a, j) =>
            a.length > 0 && (
              <polyline
                key={j}
                points={a.map((p, i) => x(i, a.length) + ',' + y(p)).join(' ')}
                fill="none"
                stroke={j ? 'currentColor' : 'var(--air-brand)'}
                strokeDasharray={j ? '4 4' : ''}
                strokeWidth={j ? 1 : 3}
              />
            ),
        )}
        {marker >= 0 && (
          <path d={'M' + (15 + 330 * marker) + ' 12v160'} stroke="var(--air-success)" strokeWidth="2" />
        )}
        {id === 'classification-metrics' && <path d={'M15 ' + y(v) + 'h330'} stroke="currentColor" />}
        {dots.map((p, i) => (
          <circle
            key={i}
            cx={x(i, dots.length)}
            cy={y(p)}
            r="5"
            stroke="var(--air-brand)"
            strokeWidth="2"
            fill={classes[i] === false ? 'var(--air-bg)' : 'var(--air-brand)'}
          />
        ))}
      </svg>
      {classes.length > 0 && <small>Filled = positive · Hollow = negative</small>}
      {other.length > 0 && (
        <small>
          Dashed ={' '}
          {id === 'practical-optimisation'
            ? 'training loss'
            : id === 'momentum-and-adam'
              ? 'raw gradient'
              : 'expected gradient'}
        </small>
      )}
      <label>
        {label} · {v}
        <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(+e.target.value)} />
      </label>
      <strong aria-live="polite">
        {score} {ok ? '✓ Goal reached' : ''}
      </strong>
      <div className="air-row">
        {id === 'stochastic-gradient-descent' && <button onClick={() => reroll(seed + 1)}>Resample</button>}
        <button onClick={() => set(min)}>Reset</button>
        {ok && !state.exercises[id]?.passed && (
          <button
            onClick={() => {
              const result = store.update((s) => ({
                ...s,
                exercises: { ...s.exercises, [id]: { passed: true, updatedAt: new Date().toISOString() } },
              }));
              if (!result.ok) say('Unable to save progress.');
            }}
          >
            Save discovery
          </button>
        )}
        {state.exercises[id]?.passed && 'Completed ✓'}
        {error}
      </div>
      <details open={ok}>
        <summary>Explain the pattern</summary>
        {why}
      </details>
    </section>
  );
}
const demos = {
  'Gradient descent': GradientDescent,
  Overfitting: Overfit,
  Tokenization: Tokenizer,
  'Next token': NextToken,
  Attention: Attention,
};
export function Labs() {
  const [choice, pick] = useState('Gradient descent');
  const Demo = demos[choice as keyof typeof demos];
  return (
    <div className="studio">
      <label>
        Choose an experiment
        <select value={choice} onChange={(e) => pick(e.target.value)}>
          {Object.keys(demos).map((d) => (
            <option key={d}>{d}</option>
          ))}
          {Object.entries(labs).map(([k, l]) => (
            <option key={k} value={k}>
              {l[0]}
            </option>
          ))}
        </select>
      </label>
      {Demo ? <Demo /> : <Experiment key={choice} id={choice as Key} />}
      <Decisions />
    </div>
  );
}
