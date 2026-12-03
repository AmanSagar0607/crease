'use client';
import { useState, type CSSProperties } from 'react';
import { Bot } from 'lucide-react';
import { providerIcon } from './provider-icons';
import s from './provider-icon.module.css';

export default function AiProviderIcon({ name, organization, size = 20 }: { name: string; organization?: string; size?: number }) {
  const icon = providerIcon(name, organization);
  const [failed, setFailed] = useState<string | null>(null);
  const src = icon ? `/icons/ai-providers/${icon.file}` : null;
  return <span className={`${s.icon} ${icon?.darkFile ? s.themed : ''}`} style={{ '--icon-size': `${size}px` } as CSSProperties} aria-hidden="true">
    {src && failed !== src ? <>
      {/* Local immutable assets: regular img preserves SVG/ICO support without optimization. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={size} height={size} className={icon?.darkFile ? s.light : undefined} onError={() => setFailed(src)} />
      {icon?.darkFile && <img src={`/icons/ai-providers/${icon.darkFile}`} alt="" width={size} height={size} className={s.dark} onError={() => setFailed(src)} />}
    </> : <Bot size={Math.max(12, size - 4)} />}
  </span>;
}
