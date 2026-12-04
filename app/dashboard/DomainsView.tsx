"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, CircleAlert, CircleDashed, Copy, Globe, Plus, Search, Star } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CountButton } from '@/components/examples/c-button-45';
import { Skeleton } from '@/components/ui/skeleton';
import type { Project } from './DashboardView';
import DnsProviderHint from './DnsProviderHint';
import { compareProjectPriority } from './project-order';
import { useInstallationEvidence } from './useInstallationEvidence';
import h from './home-dashboard.module.css';
import d from './domains.module.css';

type Verification = { verified: boolean; verified_at: string | null; record: string; dns_name: string };
type Checked = { verified: boolean; method: string | null; checked_at: string };
type Props = { projects: Project[]; selected: Project | null; onOpen: (project: Project) => void; onAll: () => void; onAdd: () => void; onVerified: (id: string, verified: boolean) => void };

async function read<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, credentials: 'same-origin', cache: 'no-store', signal: !init.method || init.method === 'GET' ? init.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000) : init.signal });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error = new Error(typeof body?.detail === 'string' ? body.detail : `Verification request failed (${response.status}).`);
    Object.assign(error, { retryAfter: response.status === 429 ? Math.max(15, Number(response.headers.get('retry-after')) || 60) : 15 });
    throw error;
  }
  return response.json() as Promise<T>;
}

function DomainVerification({ project, onVerified, installationConfirmed }: { project: Project; onVerified: Props['onVerified']; installationConfirmed: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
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
  const partial = !verified && (installationConfirmed || Boolean(project.last_event_at));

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
  return <div className={d.detail}>
    <div className={d.heading}><h3 ref={heading} tabIndex={-1}>{verified ? 'Domain verified' : partial ? 'Domain verification pending' : 'Verification required'}</h3><p>{verified ? 'Domain ownership has been verified. Keep your TXT record in place.' : 'Zappa rejects events until the domain proves ownership. Add the TXT record at your DNS provider, then check again.'}</p>{verified && record?.verified_at && <p>Verified {new Date(record.verified_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}.</p>}</div>
    {!record && !error && <div className={d.loading} role="status" aria-label="Loading DNS record"><Skeleton className={d.placeholder} /><Skeleton className={d.placeholder} /></div>}
    {record && !verified && <>
      <DnsProviderHint key={project.id} projectId={project.id} dnsName={record.dns_name} />
      <div className={d.records}><div><span>Type</span><strong>TXT</strong></div>{[[record.dns_name, 'TXT name'], [record.record, 'TXT value']].map(([value, label]) => <div key={label}><span className={d.recordLabel}>{label}</span><div className={d.copyRow}><code tabIndex={0}>{value}</code><CountButton type="button" size="icon-sm" aria-label={`Copy ${label}`} onClick={() => void copy(value, label)}>{copied === label ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}</CountButton></div></div>)}</div>
      <div className={d.actions}><CountButton type="button" disabled={checking || remaining > 0} aria-busy={checking} onClick={() => void check()}>{checking ? 'Checking DNS…' : remaining ? `Check again in ${remaining}s` : 'Check verification'}</CountButton><label className={d.auto}><input type="checkbox" checked={autoCheck} onChange={event => setAutoCheck(event.target.checked)} />Check automatically every 30 seconds</label></div>
    </>}
    <div aria-live="polite" aria-atomic="true">{notice && <p className={d.notice}>{notice}</p>}{error && <div className={d.error} role="alert"><p>{error}</p>{!record && <CountButton type="button" onClick={() => setReload(value => value + 1)}>Retry</CountButton>}</div>}{checkedAt && <p className={d.checked}>Last checked: {new Date(checkedAt).toLocaleTimeString()}</p>}</div>
  </div>;
}

export function DomainStatusBadge({ verified, partial }: { verified: boolean; partial: boolean }) {
  const Icon = verified ? Check : partial ? CircleDashed : CircleAlert;
  return <span className={d.status} data-state={verified ? 'verified' : partial ? 'partial' : 'unverified'}><Icon size={13} aria-hidden="true" />{verified ? 'Verified' : partial ? 'Partly verified' : 'Unverified'}</span>;
}

function DomainRow({ project, expanded, onOpen, onClose, onVerified }: { project: Project; expanded: boolean; onOpen: () => void; onClose: () => void; onVerified: Props['onVerified'] }) {
  const installed = useInstallationEvidence(project.id, project.verified !== true && !project.last_event_at);
  const verified = project.verified === true;
  const partial = !verified && (installed || Boolean(project.last_event_at));
  const reduceMotion = useReducedMotion();
  const triggerId = `domain-toggle-${project.id}`, panelId = `domain-panel-${project.id}`;
  const lastEvent = project.last_event_at ? Date.parse(project.last_event_at) : 0;
  const receiving = Number.isFinite(lastEvent) && lastEvent > 0 && Date.now() - lastEvent < 120_000;
  function close() { onClose(); window.requestAnimationFrame(() => document.getElementById(triggerId)?.focus()); }
  return <div className={d.domainRow}>
    <div className={d.rowHeader}><div className={d.rowIdentity}><div className={d.rowTitle}><strong>{project.domain}</strong>{project.is_favorite && <Star size={12} fill="currentColor" aria-label="Favourite project" />}<DomainStatusBadge verified={verified} partial={partial} /></div><p className={d.rowProject}>{project.name}</p></div><CountButton id={triggerId} type="button" className={!verified && !expanded ? d.verifyButton : undefined} aria-expanded={expanded} aria-controls={panelId} onClick={expanded ? close : onOpen}>{expanded ? 'Close' : verified ? 'Details' : 'Verify domain'}<ChevronDown size={13} className={expanded ? d.chevronOpen : undefined} aria-hidden="true" /></CountButton></div>
    <p className={d.rowHint}>{verified ? 'Ownership verified. Keep the TXT record in place.' : partial ? 'Tracker installation confirmed. DNS ownership verification is still pending.' : 'Add a DNS TXT record to confirm you control this domain.'}</p>
    {verified && receiving && <p className={d.eventLine}><span className={h.liveDot} aria-hidden="true" />Receiving events</p>}
    <AnimatePresence initial={false}>{expanded && <motion.div id={panelId} role="region" aria-labelledby={triggerId} key={project.id} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduceMotion ? 0 : .2 }} className={d.panel} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); } }}><DomainVerification project={project} onVerified={onVerified} installationConfirmed={installed} /></motion.div>}</AnimatePresence>
  </div>;
}

export default function DomainsView({ projects, selected, onOpen, onAll, onAdd, onVerified }: Props) {
  const [query, setQuery] = useState('');
  const visible = projects.filter(project => project.id === selected?.id || `${project.domain} ${project.name}`.toLowerCase().includes(query.trim().toLowerCase())).sort(compareProjectPriority);
  const verified = projects.filter(project => project.verified === true).length;
  return <div className={`${h.columns} ${h.withProjects}`}><section className={h.projects} aria-label="Domains"><header className={d.pageHeader}><h1>Domains</h1><p>Verify ownership so Zappa accepts events from your sites.</p></header>
    {projects.length > 5 && <label className={d.search}><Search size={16} aria-hidden="true" /><input type="search" aria-label="Search domains" placeholder="Search domains…" value={query} onChange={event => setQuery(event.target.value)} /></label>}
    <div className={`${h.card} ${d.domainsCard}`}><div className={d.cardHeader}><h2><span className={d.globeTile}><Globe size={15} aria-hidden="true" /></span>Domains</h2><span>{verified} of {projects.length} verified</span></div>
      <div className={d.rows}>{visible.map(project => <DomainRow key={project.id} project={project} expanded={selected?.id === project.id} onOpen={() => onOpen(project)} onClose={onAll} onVerified={onVerified} />)}{!projects.length && <div className={d.empty}><Globe aria-hidden="true" /><h3>No domains yet</h3><p>Add a website to get its ownership verification record.</p></div>}{projects.length > 0 && visible.length === 0 && <p className={d.noResults}>No domains match your search.</p>}</div>
      <button className={d.addDomain} type="button" onClick={onAdd}><Plus size={16} aria-hidden="true" /><span>Add a domain, such as example.com</span></button>
    </div>
  </section></div>;
}
