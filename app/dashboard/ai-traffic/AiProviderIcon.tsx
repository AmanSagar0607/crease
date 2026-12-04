'use client';
import { useEffect, useState, type CSSProperties } from 'react';
import { providerIcon, providerMonogram } from './provider-icons';
import s from './provider-icon.module.css';
import { useProviderProject } from './ProviderIconScope';
import { discoverProviderIcon } from './discover-provider-icon';

export default function AiProviderIcon({ name, organization, size = 20 }: { name: string; organization?: string; size?: number }) {
  const icon = providerIcon(name, organization);
  const projectId = useProviderProject();
  const [discovered, setDiscovered] = useState<{ key: string; src: string } | null>(null);
  const key = `${projectId}:${name}`;
  useEffect(() => {
    if (icon || !projectId || /^(Unknown|Headless browser)/i.test(name)) return;
    let cancelled = false;
    void discoverProviderIcon(projectId, name).then(src => { if (!cancelled && src) setDiscovered({ key, src }); });
    return () => { cancelled = true; };
  }, [icon, projectId, name, key]);
  const [failed, setFailed] = useState<string | null>(null);
  const src = icon ? `/icons/ai-providers/${icon.file}` : discovered?.key === key ? discovered.src : null;
  return <span className={`${s.icon} ${icon?.darkFile ? s.themed : ''}`} style={{ '--icon-size': `${size}px` } as CSSProperties} aria-hidden="true">
    {src && failed !== src ? <>
      {/* Local immutable assets: regular img preserves SVG/ICO support without optimization. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" width={size} height={size} className={icon?.darkFile ? s.light : undefined} onError={() => setFailed(src)} />
      {icon?.darkFile && <img src={`/icons/ai-providers/${icon.darkFile}`} alt="" width={size} height={size} className={s.dark} onError={() => setFailed(src)} />}
    </> : <span className={s.monogram}>{providerMonogram(name)}</span>}
  </span>;
}
