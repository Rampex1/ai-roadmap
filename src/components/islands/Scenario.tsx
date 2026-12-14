import { useState } from 'react';

const cases = {
  'diagnose-rag-failures': {
    title: 'Trace a missing citation',
    prompt:
      'A support assistant quotes an old return policy. The new policy appears third in retrieval results. Only the first two passages reach the model. Which change would you test first?',
    options: [
      [
        'Fine-tune on recent answers',
        'The model would need another update each time the policy changes. Inspect the evidence it actually receives.',
      ],
      [
        'Rerank passages by relevance and effective date',
        'This targets the evidence cut-off. Replay the query and check whether the current policy reaches the prompt and gets cited.',
      ],
      [
        'Increase the retrieval limit',
        'Retrieval already found the right passage. The packing stage still keeps just two.',
      ],
    ],
    answer: 1,
  },
  'workflows-versus-agents': {
    title: 'Design a support workflow',
    prompt:
      'Every refund request follows three known steps. Look up the order, check the return window, then ask a reviewer. Which design makes the sequence easiest to verify?',
    options: [
      [
        'Use a fixed workflow with explicit transitions',
        'Each transition can be tested separately. The reviewer remains responsible for the decision.',
      ],
      [
        'Let a model select each next action',
        'Dynamic planning adds variability without solving an unknown sequence here.',
      ],
      [
        'Run all three steps in parallel',
        'The return-window check needs the order date. The reviewer needs the result.',
      ],
    ],
    answer: 0,
  },
  'write-an-eval': {
    title: 'Choose a release metric',
    prompt:
      'A retrieval change improves overall answer accuracy from 91% to 93%. Accuracy on the small multilingual subset drops from 80% to 55%. What would you do before rollout?',
    options: [
      [
        'Ship based on overall accuracy',
        'A large majority can hide a substantial regression for a smaller group.',
      ],
      [
        'Discard multilingual examples',
        'Removing difficult cases makes the report less representative of real users.',
      ],
      [
        'Inspect paired failures and expand the subset',
        'Compare the same queries across versions and estimate uncertainty before setting a release threshold for each language.',
      ],
    ],
    answer: 2,
  },
};
export function Scenario({ id }: { id: keyof typeof cases }) {
  const [choice, pick] = useState(-1);
  const c = cases[id];
  return (
    <section className="studio lab">
      <small>Engineering decision</small>
      <h2>{c.title}</h2>
      <p>{c.prompt}</p>
      {c.options.map(([label], i) => (
        <button key={label} aria-pressed={choice === i} onClick={() => pick(i)}>
          {label}
        </button>
      ))}
      <p role="status">
        {choice >= 0 && (
          <>
            <strong>{choice === c.answer ? 'Good choice. ' : 'Consider the trade-off. '}</strong>
            {c.options[choice][1]}
          </>
        )}
      </p>
    </section>
  );
}
export function Decisions() {
  const [id, choose] = useState<keyof typeof cases>('diagnose-rag-failures');
  return (
    <>
      <label>
        Choose a scenario
        <select value={id} onChange={(e) => choose(e.target.value as keyof typeof cases)}>
          {Object.entries(cases).map(([key, c]) => (
            <option key={key} value={key}>
              {c.title}
            </option>
          ))}
        </select>
      </label>
      <Scenario key={id} id={id} />
    </>
  );
}
