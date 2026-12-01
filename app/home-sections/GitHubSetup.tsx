'use client';

import Link from 'next/link';
import { useState, type KeyboardEvent } from 'react';
import TrackerCommands from './TrackerCommands';
import h from '../home.module.css';

const steps = [
  { title: 'Add your domain', description: 'Create a project for the site you want to measure.' },
  { title: 'Connect your repo', description: 'Zappa prepares a pull request to add the tracker.' },
  { title: 'Review and merge', description: 'Inspect the diff and merge it when you’re ready.' },
  { title: 'Verify tracking', description: 'Deploy and visit the site to verify your tracker.' },
];

export default function GitHubSetup() {
  const [active, setActive] = useState(0);
  const onKeys = (event: KeyboardEvent<HTMLOListElement>) => {
    const next = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? (active + 1) % steps.length : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? (active + steps.length - 1) % steps.length : -1;
    if (next < 0) return;
    event.preventDefault(); setActive(next); event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };
  return <section id="how" className={`${h.band} ${h.setupSection}`}>
    <p className={h.label}>GitHub setup</p><h2>From your first push to your first visit.</h2>
    <div className={h.setupGrid}>
      <ol className={h.setupSteps} role="tablist" aria-label="GitHub setup steps" onKeyDown={onKeys}>{steps.map((step, index) => <li key={step.title}><button id={`setup-tab-${index}`} type="button" role="tab" aria-selected={active === index} aria-controls="setup-panel" tabIndex={active === index ? 0 : -1} onClick={() => setActive(index)}><span>{String(index + 1).padStart(2, '0')}</span><strong>{step.title}</strong>{active === index && <p>{step.description}</p>}</button></li>)}</ol>
      <div id="setup-panel" role="tabpanel" aria-labelledby={`setup-tab-${active}`} className={h.setupPanel} tabIndex={0}><p className={h.installEyebrow}>Install your way</p><h3>{active === 0 ? 'Add the tracker' : steps[active].title}</h3><p>{steps[active].description}</p>{active === 0 ? <TrackerCommands /> : <div className={h.setupExample}><span>Example</span>{active === 1 && <p>Add Zappa tracker · Pull request</p>}{active === 2 && <code>+ &lt;script src="https://www.zappa.in/Zappa.js" defer&gt;&lt;/script&gt;</code>}{active === 3 && <p>✓ Tracking verified</p>}</div>}<Link href="/docs">Read the installation docs ↗</Link></div>
    </div>
  </section>;
}
