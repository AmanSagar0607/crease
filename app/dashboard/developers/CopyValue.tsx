'use client';
import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import s from './developers.module.css';
export default function CopyValue({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState('');
  useEffect(() => { if (!state) return; const timer = setTimeout(() => setState(''), 1500); return () => clearTimeout(timer); }, [state]);
  return <div className={s.code}><code title={value}>{value}</code><button type="button" aria-label={`Copy ${label}`} onClick={async () => { try { await navigator.clipboard.writeText(value); setState('Copied'); } catch { setState('Copy failed. Select and copy manually.'); } }}>{state === 'Copied' ? <Check size={15}/> : <Copy size={15}/>}</button><span className={s.srOnly} role="status">{state}</span></div>;
}
