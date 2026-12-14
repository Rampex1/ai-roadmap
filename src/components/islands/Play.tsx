// Small hands-on demos used inside lessons. Each is a named export mounted with client:only.
import { useId, useMemo, useState, type CSSProperties, type ReactNode } from 'react';

const W = 320,
  H = 180,
  PAD = 14;
const fmt = (n: number, d = 2) =>
  Math.abs(n) >= 1e4 ? n.toExponential(1) : Math.abs(n) >= 10 ? n.toFixed(0) : n.toFixed(d);

function Frame({ title, children, note }: { title: string; children: ReactNode; note?: string }) {
  const id = useId();
  return (
    <section className="air-play not-content" aria-labelledby={id}>
      <h3 id={id} className="air-play-title">
        <span aria-hidden="true">▶</span> Try it: {title}
      </h3>
      {children}
      {note && <p className="air-play-note">{note}</p>}
    </section>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  show,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  show?: string;
}) {
  return (
    <label className="air-play-slider">
      <span>
        {label} <strong>{show ?? value}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

/** Maps data coordinates onto the SVG box. */
const scale = (x0: number, x1: number, y0: number, y1: number) => ({
  x: (x: number) => PAD + ((x - x0) / (x1 - x0)) * (W - 2 * PAD),
  y: (y: number) => H - PAD - ((y - y0) / (y1 - y0)) * (H - 2 * PAD),
});
const path = (pts: [number, number][]) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');

/* ---------- Gradient descent ---------- */

export function GradientDescent() {
  const [term, focus] = useState(0);
  const [lr, setLr] = useState(0.3);
  const [start, setStart] = useState(-4);
  const [xs, setXs] = useState<number[]>([-4]);
  const f = (x: number) => 0.5 * x * x; // gradient is x, so each step multiplies x by (1 - lr)
  const step = (n: number) =>
    setXs((h) => {
      const out = [...h];
      for (let i = 0; i < n; i++) {
        const x = out[out.length - 1];
        out.push(x - lr * x);
      }
      return out;
    });
  const reset = (s = start) => setXs([s]);
  const s = scale(-5, 5, 0, 12.5);
  const curve = path(
    Array.from({ length: 81 }, (_, i) => {
      const x = -5 + i / 8;
      return [s.x(x), s.y(f(x))];
    }),
  );
  const x = xs[xs.length - 1];
  const blown = Math.abs(x) > 5;
  const clamp = (v: number) => Math.max(-5, Math.min(5, v));
  return (
    <Frame
      title="roll down the loss"
      note="The ball is your parameter; the curve is the loss. Try a learning rate of 0.3, then 1.5, then 2.1."
    >
      <p>From −4, reach loss below 0.01 in ten steps or fewer. Predict what happens at 2.1 before you try it.</p>
      <div className="air-row">
        {['x', '− η', '× gradient'].map((t, i) => (
          <button
            className="air-btn"
            key={t}
            aria-pressed={term === i}
            onMouseEnter={() => focus(i)}
            onFocus={() => focus(i)}
            onClick={() => focus(i)}
          >
            {t}
          </button>
        ))}{' '}
        = {fmt(x - lr * x)}
      </div>
      <small>
        {
          [
            'Current position: ' + fmt(x),
            'Learning rate: ' + lr + ' scales the step.',
            'Slope: ' + fmt(x) + ' for this bowl. Follow the tangent downhill.',
          ][term]
        }
      </small>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="air-play-svg"
        role="img"
        aria-label={`Loss curve with ${xs.length - 1} steps taken`}
      >
        {term === 2 && (
          <path
            d={path([x - 1, x + 1].map((z) => [s.x(z), s.y(f(x) + x * (z - x))]))}
            stroke="var(--air-success)"
            strokeWidth="2"
          />
        )}
        {term === 1 && (
          <line
            x1={s.x(x)}
            x2={s.x(x - lr * x)}
            y1={s.y(f(x))}
            y2={s.y(f(x))}
            stroke="var(--air-success)"
            strokeWidth="4"
          />
        )}
        <path d={curve} className="air-play-line" />
        <path d={path(xs.map((v) => [s.x(clamp(v)), s.y(Math.min(12.5, f(v)))]))} className="air-play-trail" />
        {xs.map((v, i) => (
          <circle
            key={i}
            cx={s.x(clamp(v))}
            cy={s.y(Math.min(12.5, f(v)))}
            r={i === xs.length - 1 ? 6 : 2.5}
            className={i === xs.length - 1 ? 'air-play-ball' : 'air-play-dot'}
          />
        ))}
      </svg>
      <div className="air-play-controls">
        <Slider
          label="Learning rate"
          value={lr}
          min={0.05}
          max={2.2}
          step={0.05}
          onChange={(v) => {
            setLr(v);
            reset();
          }}
        />
        <Slider
          label="Start at"
          value={start}
          min={-4.5}
          max={4.5}
          step={0.5}
          onChange={(v) => {
            setStart(v);
            reset(v);
          }}
        />
      </div>
      <div className="air-row">
        <button type="button" className="air-btn air-btn-primary" onClick={() => step(1)} disabled={blown}>
          Step
        </button>
        <button type="button" className="air-btn" onClick={() => step(10)} disabled={blown}>
          10 steps
        </button>
        <button type="button" className="air-btn" onClick={() => reset()}>
          Reset
        </button>
      </div>
      <p className="air-play-readout" aria-live="polite">
        Step {xs.length - 1}: x = {fmt(x)}, loss = {fmt(f(x))}.{' '}
        {start === -4 && xs.length <= 11 && f(x) < 0.01 ? 'Challenge solved! ' : ''}
        {blown
          ? 'It blew up: every step overshoots by more than the last.'
          : lr === 2
            ? 'Each step flips the sign without reducing loss.'
            : lr > 1 && xs.length > 2
              ? 'Overshooting: it bounces across the valley.'
              : Math.abs(x) < 0.01
                ? 'Reached the bottom.'
                : ''}
      </p>
    </Frame>
  );
}

/* ---------- Byte-pair encoding ---------- */

const CORPUS = `the quick brown fox jumps over the lazy dog. the dog is sleeping and the fox is running.
she is reading and writing. they were playing in the garden and singing together. this is the best thing.
learning is better than guessing. the teacher is teaching the learners. reading, writing, thinking, testing.
there is nothing better than another evening of reading. the models are learning from the training data.
tokens are pieces of words. the tokenizer is splitting the text into tokens. unbelievable, unthinkable, undo.`;

type Pair = [string, string];
const words = (t: string) => t.toLowerCase().match(/ ?[a-z]+| ?[^a-z\s]+/g) ?? [];

function learnMerges(text: string, n: number): Pair[] {
  const counts = new Map<string, number>();
  for (const w of words(text)) counts.set(w, (counts.get(w) ?? 0) + 1);
  let split = [...counts].map(([w, c]) => ({ parts: [...w], c }));
  const merges: Pair[] = [];
  for (let k = 0; k < n; k++) {
    const pairs = new Map<string, number>();
    for (const { parts, c } of split)
      for (let i = 0; i < parts.length - 1; i++) {
        const key = parts[i] + '\u0000' + parts[i + 1];
        pairs.set(key, (pairs.get(key) ?? 0) + c);
      }
    let best = '',
      bestN = 1;
    for (const [key, c] of pairs) if (c > bestN) [best, bestN] = [key, c];
    if (!best) break;
    const pair = best.split('\u0000') as Pair;
    merges.push(pair);
    split = split.map(({ parts, c }) => ({ parts: apply(parts, pair), c }));
  }
  return merges;
}
function apply(parts: string[], [a, b]: Pair): string[] {
  const out: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === a && parts[i + 1] === b) {
      out.push(a + b);
      i++;
    } else out.push(parts[i]);
  }
  return out;
}
export const tokenize = (text: string, merges: Pair[]) => words(text).flatMap((w) => merges.reduce(apply, [...w]));

export function Tokenizer() {
  const [text, setText] = useState('How many r letters are in strawberry? Tokenization is unbelievable.');
  const [n, setN] = useState(60);
  const all = useMemo(() => learnMerges(CORPUS, 200), []);
  const merges = all.slice(0, n);
  const toks = tokenize(text, merges);
  const inputId = useId();
  return (
    <Frame
      title="watch byte-pair encoding cut up your text"
      note="The merges were learned from a tiny English paragraph, so common chunks like ' the' and 'ing' merge first. Real tokenizers learn about 100,000 merges from far more text. Spaces show as ·."
    >
      <label htmlFor={inputId} className="air-play-label">
        Type anything
      </label>
      <textarea
        id={inputId}
        className="air-text"
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <Slider label="Merges learned" value={n} min={0} max={all.length} step={1} onChange={setN} />
      <p className="air-play-tokens" aria-label={`${toks.length} tokens`}>
        {toks.map((t, i) => (
          <span key={i} className={`air-tok air-tok-${i % 5}`}>
            {t.replace(/ /g, '·')}
          </span>
        ))}
      </p>
      <p className="air-play-readout" aria-live="polite">
        {text.length} characters → <strong>{toks.length} tokens</strong>.{' '}
        {n === 0
          ? 'With no merges, every character is its own token.'
          : merges.length
            ? `Latest merge: "${merges[merges.length - 1].join('')}".`
            : ''}
      </p>
    </Frame>
  );
}

/* ---------- Next-token sampling ---------- */

const NEXT = [
  ['mat', 3.2],
  ['floor', 2.6],
  ['sofa', 2.3],
  ['chair', 2.0],
  ['roof', 1.2],
  ['keyboard', 0.9],
  ['moon', -0.4],
  ['banana', -1.4],
] as const;

export function NextToken() {
  const [temp, setTemp] = useState(1);
  const [topP, setTopP] = useState(1);
  const [samples, setSamples] = useState<string[]>([]);
  const ex = NEXT.map(([, l]) => Math.exp(l / temp));
  const sum = ex.reduce((a, b) => a + b, 0);
  const probs = ex.map((e) => e / sum);
  // Top-p keeps the smallest set of most likely words whose probabilities add up to p.
  const order = probs.map((p, i) => [p, i] as const).sort((a, b) => b[0] - a[0]);
  const kept = new Set<number>();
  let acc = 0;
  for (const [p, i] of order) {
    if (acc >= topP) break;
    kept.add(i);
    acc += p;
  }
  const keptSum = [...kept].reduce((a, i) => a + probs[i], 0);
  const final = probs.map((p, i) => (kept.has(i) ? p / keptSum : 0));
  const draw = () => {
    const out: string[] = [];
    for (let k = 0; k < 10; k++) {
      let r = Math.random(),
        i = 0;
      while (i < final.length - 1 && (r -= final[i]) > 0) i++;
      out.push(NEXT[i][0]);
    }
    setSamples(out);
  };
  return (
    <Frame
      title="temperature and top-p"
      note="These scores are made up, but real models work the same way, just with about 100,000 candidate tokens instead of eight."
    >
      <p className="air-play-prompt">
        The cat sat on the <span className="air-play-blank">___</span>
      </p>
      <ul className="air-play-bars">
        {NEXT.map(([w], i) => (
          <li key={w} className={kept.has(i) ? '' : 'is-cut'}>
            <span className="air-play-bar-label">{w}</span>
            <span className="air-play-bar">
              <span style={{ width: `${final[i] * 100}%` }} />
            </span>
            <span className="air-play-bar-num">{kept.has(i) ? `${Math.round(final[i] * 100)}%` : 'cut'}</span>
          </li>
        ))}
      </ul>
      <div className="air-play-controls">
        <Slider
          label="Temperature"
          value={temp}
          min={0.1}
          max={2.5}
          step={0.1}
          onChange={setTemp}
          show={temp.toFixed(1)}
        />
        <Slider
          label="Top-p"
          value={topP}
          min={0.1}
          max={1}
          step={0.05}
          onChange={setTopP}
          show={topP.toFixed(2)}
        />
      </div>
      <div className="air-row">
        <button type="button" className="air-btn air-btn-primary" onClick={draw}>
          Sample 10 words
        </button>
      </div>
      <p className="air-play-readout" aria-live="polite">
        {samples.length
          ? samples.join(', ')
          : 'Low temperature: almost always "mat". High temperature: bananas start to appear.'}
      </p>
    </Frame>
  );
}

/* ---------- Attention ---------- */

const SENTENCES = {
  tired: {
    words: 'The animal did not cross the street because it was too tired'.split(' '),
    it: { 1: 0.62, 5: 0.12, 6: 0.08 },
  },
  wide: {
    words: 'The animal did not cross the street because it was too wide'.split(' '),
    it: { 1: 0.1, 5: 0.06, 6: 0.6 },
  },
} as const;

/** Hand-made, illustrative weights: "it" follows the noun the sentence implies; other words look at themselves and their neighbour. */
function weights(words: readonly string[], q: number, it: Record<number, number>): number[] {
  const w = words.map((_, k) => (k > q ? 0 : k === q ? 0.35 : k === q - 1 ? 0.25 : 0.4 / Math.max(1, q - 1)));
  if (words[q] === 'it') {
    const rest = 1 - Object.values(it).reduce((a, b) => a + b, 0);
    words.forEach((_, k) => (w[k] = k <= q ? (it[k] ?? rest / (q + 1 - Object.keys(it).length)) : 0));
  }
  const s = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / s);
}

export function Attention() {
  const [which, setWhich] = useState<keyof typeof SENTENCES>('tired');
  const { words, it } = SENTENCES[which];
  const [q, setQ] = useState(words.indexOf('it'));
  const w = weights(words, q, it);
  const top = w
    .map((x, k) => [x, k] as const)
    .filter(([, k]) => k !== q)
    .sort((a, b) => b[0] - a[0])[0];
  return (
    <Frame
      title="what does “it” look at?"
      note="The weights here are made up to show the idea; a trained model learns its own. A word can only look back at earlier words, never ahead (the causal mask)."
    >
      <div className="air-row" role="group" aria-label="Sentence ending">
        {(['tired', 'wide'] as const).map((k) => (
          <button
            key={k}
            type="button"
            className={`air-btn ${which === k ? 'air-btn-primary' : ''}`}
            aria-pressed={which === k}
            onClick={() => setWhich(k)}
          >
            …too {k}
          </button>
        ))}
      </div>
      <p className="air-play-hint">Point at or tab to a word to see where it looks.</p>
      <p className="air-play-tokens">
        {words.map((t, k) => (
          <button
            key={k}
            type="button"
            className={`air-attn ${k === q ? 'is-query' : ''}`}
            style={{ '--w': k === q ? 0 : w[k] } as CSSProperties}
            onMouseEnter={() => setQ(k)}
            onFocus={() => setQ(k)}
            onClick={() => setQ(k)}
            aria-label={`${t}${k === q ? ' (selected)' : `, weight ${Math.round(w[k] * 100)}%`}`}
          >
            {t}
          </button>
        ))}
      </p>
      <p className="air-play-readout" aria-live="polite">
        “{words[q]}”{' '}
        {top ? (
          <>
            pays most attention to “{words[top[1]]}” ({Math.round(top[0] * 100)}%).
          </>
        ) : (
          'is the first word, so it can only look at itself.'
        )}
      </p>
    </Frame>
  );
}

/* ---------- Overfitting ---------- */

function rng(seed: number) {
  return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
}
function makeData(seed: number) {
  const r = rng(seed);
  const gauss = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  const pt = (x: number) => [x, Math.sin(Math.PI * x) + 0.25 * gauss()] as [number, number];
  // Training points spread evenly (with jitter) so the curve is judged on overfitting, not on empty gaps.
  return {
    train: Array.from({ length: 12 }, (_, i) => pt(-0.95 + (i + r() * 0.8) * (1.9 / 12))),
    test: Array.from({ length: 40 }, () => pt(r() * 1.9 - 0.95)),
  };
}
/** Least-squares polynomial fit via the normal equations, solved by Gaussian elimination with pivoting. */
export function polyfit(pts: [number, number][], deg: number): number[] {
  const n = deg + 1;
  const A = Array.from({ length: n }, (_, i) =>
    Array.from(
      { length: n + 1 },
      (_, j) => pts.reduce((s, [x, y]) => s + x ** i * (j < n ? x ** j : y), 0) + (i === j ? 1e-9 : 0),
    ),
  );
  for (let c = 0; c < n; c++) {
    const p = A.reduce((best, row, r) => (r >= c && Math.abs(row[c]) > Math.abs(A[best][c]) ? r : best), c);
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < n; r++)
      if (r !== c) {
        const k = A[r][c] / A[c][c];
        for (let j = c; j <= n; j++) A[r][j] -= k * A[c][j];
      }
  }
  return A.map((row, i) => row[n] / row[i]);
}
const evalPoly = (w: number[], x: number) => w.reduce((s, c, i) => s + c * x ** i, 0);
const mse = (w: number[], pts: [number, number][]) =>
  pts.reduce((s, [x, y]) => s + (evalPoly(w, x) - y) ** 2, 0) / pts.length;

export function Overfit() {
  const [deg, setDeg] = useState(3);
  const [seed, setSeed] = useState(7);
  const { train, test } = useMemo(() => makeData(seed), [seed]);
  const w = polyfit(train, deg);
  const s = scale(-1, 1, -2.2, 2.2);
  const curve = path(
    Array.from({ length: 121 }, (_, i) => {
      const x = -1 + i / 60;
      return [s.x(x), s.y(Math.max(-2.2, Math.min(2.2, evalPoly(w, x))))];
    }),
  );
  const tr = mse(w, train),
    te = mse(w, test);
  return (
    <Frame
      title="fit a curve, then check it on new data"
      note="Filled dots are the 12 training points the curve sees. Hollow dots are new data it never saw. Training error always falls as the curve gets wigglier; new-data error falls, then shoots up."
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="air-play-svg"
        role="img"
        aria-label={`Degree ${deg} polynomial fit`}
      >
        <defs>
          <clipPath id="air-overfit-clip">
            <rect x={PAD} y={PAD} width={W - 2 * PAD} height={H - 2 * PAD} />
          </clipPath>
        </defs>
        {test.map(([x, y], i) => (
          <circle key={`t${i}`} cx={s.x(x)} cy={s.y(y)} r={2.5} className="air-play-hollow" />
        ))}
        {train.map(([x, y], i) => (
          <circle key={i} cx={s.x(x)} cy={s.y(y)} r={4} className="air-play-dot" />
        ))}
        <path d={curve} className="air-play-line" clipPath="url(#air-overfit-clip)" />
      </svg>
      <Slider
        label="Curve wiggliness (polynomial degree)"
        value={deg}
        min={1}
        max={11}
        step={1}
        onChange={setDeg}
      />
      <div className="air-row">
        <button type="button" className="air-btn" onClick={() => setSeed((x) => x + 1)}>
          New data
        </button>
      </div>
      <p className="air-play-readout" aria-live="polite">
        Training error <strong>{fmt(tr, 3)}</strong> · New-data error <strong>{fmt(te, 3)}</strong>.{' '}
        {deg <= 1
          ? 'Too stiff: it misses the pattern (underfitting).'
          : te > 3 * tr && deg >= 7
            ? 'It memorised the noise: great on training data, bad on new data (overfitting).'
            : 'About right.'}
      </p>
    </Frame>
  );
}
