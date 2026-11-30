'use client';

import { useState } from 'react';
import h from '../home.module.css';

const commands = {
  npm: 'npm install @aman-sagar06077/zappa-analytics',
  pnpm: 'pnpm add @aman-sagar06077/zappa-analytics',
  script: '<script src="https://www.zappa.in/Zappa.js" defer></script>',
} as const;

export default function TrackerCommands() {
  const [selected, setSelected] = useState<keyof typeof commands>('npm');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(commands[selected]);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
  }

  return (
    <div className={h.commandWindow}>
      <div className={h.commandTabs} role="group" aria-label="Install method">
        {(Object.keys(commands) as Array<keyof typeof commands>).map((method) => (
          <button key={method} type="button" aria-pressed={selected === method} onClick={() => { setSelected(method); setCopyStatus('idle'); }}>
            {method === 'script' ? 'Script tag' : method}
          </button>
        ))}
      </div>
      <code>{commands[selected]}</code>
      <button type="button" onClick={copy} aria-label="Copy install command">{copyStatus === 'copied' ? 'Copied' : 'Copy command'}</button>
      <span className={h.srOnly} role="status" aria-live="polite">{copyStatus === 'copied' ? 'Install command copied' : copyStatus === 'error' ? 'Could not copy. Select and copy the command above.' : ''}</span>
    </div>
  );
}
