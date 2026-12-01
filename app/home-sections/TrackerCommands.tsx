'use client';

import { useState } from 'react';
import h from '../home.module.css';

const commands = {
  npm: 'npm install @aman-sagar06077/zappa-analytics',
  pnpm: 'pnpm add @aman-sagar06077/zappa-analytics',
  script: `<script src="https://www.zappa.in/Zappa.js" defer></script>
<script>
  window.addEventListener('Zappa:consent', function () {
    Zappa.init({
      projectId: 'YOUR_PROJECT_ID',
      writeKey: 'Zappa_YOUR_PROJECT_WRITE_KEY',
      endpoint: 'https://www.zappa.in/api/events'
    });
  }, { once: true });
</script>`,
} as const;

export default function TrackerCommands({ initialMethod = 'npm', methods = ['npm', 'pnpm', 'script'] }: { initialMethod?: keyof typeof commands; methods?: Array<keyof typeof commands> }) {
  const [selected, setSelected] = useState<keyof typeof commands>(initialMethod);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  async function copy() {
    try {
      await navigator.clipboard.writeText(commands[selected]);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 1600);
    } catch {
      setCopyStatus('error');
    }
  }

  return (
    <div className={h.commandWindow}>
      <div className={h.commandTabs} role="group" aria-label="Install method">
        {methods.map((method) => (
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
