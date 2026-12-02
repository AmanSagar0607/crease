'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ExternalLink, Globe } from 'lucide-react';
import { CountButton } from '@/components/examples/c-button-45';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DNS_PROVIDERS, type DnsProviderId, type DnsProviderResult } from '@/lib/dns-providers';
import d from './domains.module.css';

export default function DnsProviderHint({ projectId, dnsName }: { projectId: string; dnsName: string }) {
  const providerId = useId();
  const [result, setResult] = useState<DnsProviderResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [choice, setChoice] = useState<DnsProviderId | 'other' | ''>('');
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function findProvider() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller; setBusy(true); setError(''); setChoice('');
    try {
      const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/dns-provider`, {
        credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
      });
      const value = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error(typeof value.detail === 'string' ? value.detail : 'Could not look up your DNS provider.');
      if (!Array.isArray(value.nameservers) || !value.nameservers.every((item: unknown) => typeof item === 'string') ||
        (value.providerId !== null && !DNS_PROVIDERS.some(item => item.id === value.providerId)) ||
        (value.zone !== null && typeof value.zone !== 'string')) throw new Error('Invalid DNS provider response.');
      setResult(value);
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not look up your DNS provider.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const provider = DNS_PROVIDERS.find(item => item.id === (choice || result?.providerId));
  const relativeName = result?.providerId && provider?.id === result.providerId && result.zone &&
    dnsName.toLowerCase().endsWith(`.${result.zone}`) ? dnsName.slice(0, -(result.zone.length + 1)) : null;
  return <section className={d.provider} aria-label="Where to add the DNS record">
    <div className={d.providerHead}><div><strong><Globe aria-hidden="true" />Where do I add this record?</strong><p>Find the service that manages your DNS records. It may differ from where you bought the domain.</p></div><CountButton type="button" aria-busy={busy} disabled={busy} onClick={() => void findProvider()}>{busy ? 'Finding provider…' : result ? 'Check provider again' : error ? 'Retry lookup' : 'Find DNS provider'}</CountButton></div>
    <div aria-live="polite" aria-atomic="true">
      {busy && <p role="status">Checking nameservers…</p>}
      {error && <p className={d.error} role="alert">{error}</p>}
      {result && !busy && <p>{result.providerId ? `Your nameservers point to ${DNS_PROVIDERS.find(item => item.id === result.providerId)?.name}. Add the TXT record there.` : result.nameservers.length ? "We found your nameservers, but couldn't identify the provider. Choose it below or ask the person who manages your DNS." : "We couldn't find nameservers for this domain. Check your domain's DNS settings or choose your provider below."}</p>}
    </div>
    <div className={d.providerSelect}>
      <label htmlFor={providerId}>DNS provider</label>
      <Select value={choice || 'auto'} onValueChange={value => setChoice(value === 'auto' ? '' : value as typeof choice)}>
        <SelectTrigger id={providerId}><SelectValue /></SelectTrigger>
        <SelectContent position="popper" align="start">
          <SelectGroup>
            <SelectItem value="auto">{result?.providerId ? 'Use detected provider' : 'Choose a provider (optional)'}</SelectItem>
            {DNS_PROVIDERS.map(item => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}
            <SelectItem value="other">Other / not sure</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
    {provider && <div className={d.providerGuide}><strong>{choice ? `Add the record at ${provider.name}` : `${provider.name} DNS instructions`}</strong><p>{provider.instructions}</p><a href={provider.helpUrl} target="_blank" rel="noopener noreferrer">Open {provider.name} guide <ExternalLink size={13} aria-hidden="true" /></a>{relativeName && <p>If the dashboard automatically appends <code>{result?.zone}</code>, enter only <code>{relativeName}</code> in its Host/Name field. Keep the TXT value exactly as shown.</p>}</div>}
    {choice === 'other' && <p>Open the DNS zone at your current DNS hosting service and add a TXT record using the exact name and value below. You do not need to transfer your domain or change nameservers.</p>}
    {!!result?.nameservers.length && <details className={d.nameservers}><summary>Nameservers used for detection</summary><ul>{result.nameservers.map(name => <li key={name}><code>{name}</code></li>)}</ul></details>}
  </section>;
}
