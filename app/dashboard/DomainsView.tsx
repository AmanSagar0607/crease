"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Globe, Plus } from 'lucide-react';
import { CountBadge, CountButton } from '@/components/examples/c-button-45';
import { Skeleton } from '@/components/ui/skeleton';
import type { Project } from './DashboardView';
import ProjectIcon from './ProjectIcon';
import { useInstallationEvidence } from './useInstallationEvidence';
import VerifiedBadge from './VerifiedBadge';
import h from './home-dashboard.module.css';
import d from './domains.module.css';

type Verification = { verified: boolean; verified_at: string | null; record: string; dns_name: string };
type Checked = { verified: boolean; method: string | null; checked_at: string };
type Props = { projects: Project[]; selected: Project | null; onOpen: (project: Project) => void; onAll: () => void; onAdd: () => void; onVerified: (id: string, verified: boolean) => void };

async function read<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error = new Error(typeof body?.detail === 'string' ? body.detail : `Verification request failed (${response.status}).`);
    Object.assign(error, { retryAfter: response.status === 429 ? Math.max(15, Number(response.headers.get('retry-after')) || 60) : 15 });
    throw error;
  }
  return response.json() as Promise<T>;
}

function DomainVerification({ project, onVerified }: { project: Project; onVerified: Props['onVerified'] }) {
  const [record, setRecord] = useState<Verification | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [checking, setChecking] = useState(false);
  const [autoCheck, setAutoCheck] = useState(true);
  const [reload, setReload] = useState(0);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [copied, setCopied] = useState('');
  const [clock, setClock] = useState(0);
  const nextCheck = useRef(0);
  const running = useRef(false);
  const checkRequest = useRef<AbortController | null>(null);
  const verified = record?.verified ?? project.verified === true;
  const installed = useInstallationEvidence(project.id, !verified && !project.last_event_at);
  const partial = !verified && (installed || Boolean(project.last_event_at));

  useEffect(() => {
    const controller = new AbortController();
    setRecord(null); setError('');
    void read<Verification>(`/api/projects/${encodeURIComponent(project.id)}/verification`, { signal: controller.signal })
      .then(value => {
        if (controller.signal.aborted) return;
        if (typeof value.verified !== 'boolean' || typeof value.record !== 'string' || typeof value.dns_name !== 'string') throw new Error('Invalid verification response.');
        setRecord(value); onVerified(project.id, value.verified);
      })
      .catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load domain verification.'); });
    return () => { controller.abort(); checkRequest.current?.abort(); };
  }, [project.id, reload, onVerified]);

  useEffect(() => {
    setClock(Date.now());
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const check = useCallback(async () => {
    if (!record || verified || running.current || Date.now() < nextCheck.current) return;
    const controller = new AbortController();
    checkRequest.current = controller; running.current = true;
    nextCheck.current = Date.now() + 15_000;
    setChecking(true); setError(''); setNotice(''); setClock(Date.now());
    try {
      const result = await read<Checked>(`/api/projects/${encodeURIComponent(project.id)}/verification/check`, { method: 'POST', signal: controller.signal });
      if (controller.signal.aborted) return;
      if (typeof result.verified !== 'boolean' || typeof result.checked_at !== 'string') throw new Error('Invalid verification response.');
      setCheckedAt(result.checked_at);
      setRecord(value => value ? { ...value, verified: result.verified, verified_at: result.verified ? result.checked_at : value.verified_at } : value);
      onVerified(project.id, result.verified);
      setNotice(result.verified ? 'Domain ownership verified. Zappa can now accept events from this domain.' : 'No matching DNS TXT record found yet. DNS changes can take a few minutes to propagate.');
    } catch (reason) {
      if (!controller.signal.aborted) {
        const retryAfter = Number((reason as { retryAfter?: number })?.retryAfter) || 15;
        nextCheck.current = Date.now() + retryAfter * 1000;
        setError(reason instanceof Error ? reason.message : 'Could not check domain verification.');
      }
    } finally {
      if (!controller.signal.aborted) setChecking(false);
      running.current = false;
    }
  }, [record, verified, project.id, onVerified]);

  useEffect(() => {
    if (!autoCheck || !record || verified) return;
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void check(); }, 30_000);
    return () => window.clearInterval(timer);
  }, [autoCheck, record, verified, check]);

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setCopied(label); }
    catch { setError('Could not copy. Select and copy the record manually.'); }
  }
  const remaining = Math.max(0, Math.ceil((nextCheck.current - clock) / 1000));
  return <article className={`${h.card} ${d.detail}`}>
    <div className={h.cardHead}><ProjectIcon project={project} /><span className={h.cardName}><strong>{project.name}</strong><small>{project.domain}{verified && <VerifiedBadge />}</small></span></div>
    <div className={d.heading}><span className={h.statusPill} data-status={verified ? 'active' : 'attention'}>{verified ? 'Verified domain' : partial ? 'Partly verified · Domain verification pending' : 'Verification required'}</span><h2>{project.domain}</h2><p>{verified ? 'Domain ownership has been verified. Zappa accepts events for this domain.' : 'Zappa rejects events until the domain proves ownership. Add the TXT record at your DNS provider, then check again.'}</p></div>
    {!record && !error && <div className={d.loading} role="status" aria-label="Loading DNS record"><Skeleton className={d.placeholder} /><Skeleton className={d.placeholder} /></div>}
    {record && !verified && <>
      <div className={d.records}><div><span>Type</span><strong>TXT</strong></div>{[[record.dns_name, 'TXT name'], [record.record, 'TXT value']].map(([value, label]) => <div key={label}><span className={d.recordLabel}>{label}</span><div className={d.copyRow}><code tabIndex={0}>{value}</code><CountButton type="button" size="icon-sm" aria-label={`Copy ${label}`} onClick={() => void copy(value, label)}>{copied === label ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}</CountButton></div></div>)}</div>
      <div className={d.actions}><CountButton type="button" disabled={checking || remaining > 0} aria-busy={checking} onClick={() => void check()}>{checking ? 'Checking DNS…' : remaining ? `Check again in ${remaining}s` : 'Check verification'}</CountButton><label className={d.auto}><input type="checkbox" checked={autoCheck} onChange={event => setAutoCheck(event.target.checked)} />Check automatically every 30 seconds</label></div>
    </>}
    <div aria-live="polite" aria-atomic="true">{notice && <p className={d.notice}>{notice}</p>}{error && <div className={d.error} role="alert"><p>{error}</p>{!record && <CountButton type="button" onClick={() => setReload(value => value + 1)}>Retry</CountButton>}</div>}{checkedAt && <p className={d.checked}>Last checked: {new Date(checkedAt).toLocaleTimeString()}</p>}</div>
  </article>;
}

export default function DomainsView({ projects, selected, onOpen, onAll, onAdd, onVerified }: Props) {
  return <div className={`${h.columns} ${h.withProjects}`}><section className={h.projects} aria-label="Domains"><header className={h.projectsHead}><h2>Domains <CountBadge count={projects.length} className={h.projectCount} /></h2>{selected ? <CountButton type="button" onClick={onAll}>All domains</CountButton> : <CountButton type="button" onClick={onAdd}><Plus aria-hidden="true" />Add domain</CountButton>}</header>
    {selected ? <DomainVerification key={selected.id} project={selected} onVerified={onVerified} /> : projects.length ? <><p className={d.summary}>{projects.filter(item => item.verified === true).length} verified · {projects.filter(item => item.verified !== true).length} awaiting verification</p><div className={h.cards}>{projects.map(item => <article className={`${h.card} ${d.domainCard}`} key={item.id}><div className={h.cardHead}><ProjectIcon project={item} /><span className={h.cardName}><strong>{item.name}</strong><small>{item.domain}{item.verified === true && <VerifiedBadge />}</small></span></div><div className={d.cardBody}><Globe aria-hidden="true" /><strong>{item.domain}</strong><span className={h.statusPill} data-status={item.verified === true ? 'active' : 'attention'}>{item.verified === true ? 'Verified domain' : 'Verification required'}</span></div><CountButton type="button" onClick={() => onOpen(item)}>{item.verified === true ? 'Domain details' : 'Verify domain'}</CountButton></article>)}</div></> : <div className={d.empty}><Globe aria-hidden="true" /><h2>No domains yet</h2><p>Add a website to get its domain ownership record.</p><CountButton type="button" onClick={onAdd}>Add domain</CountButton></div>}
  </section></div>;
}
