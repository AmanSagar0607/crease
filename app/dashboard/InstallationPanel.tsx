"use client";

import { useRef, useState } from 'react';
import { Check, CircleDashed, Code2, Copy, ExternalLink, Globe, Radio } from 'lucide-react';
import { CountButton } from '@/components/examples/c-button-45';
import { CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockTitle } from '@/components/ui/code-block';
import { Skeleton } from '@/components/ui/skeleton';
import type { Project } from './DashboardView';
import c from './installation-panel.module.css';

type Props = {
  project: Project;
  verification: { verified: boolean; verified_at: string | null; record: string; dns_name?: string } | null;
  installationConfirmed: boolean;
  writeKey: string; snippet: string; endpoint: string;
  showWriteKey: boolean; copied: boolean; keyNotice: string;
  verificationBusy: boolean; verificationNotice: string;
  setupChecking: boolean; setupNotice: string; lastChecked: string | null; lastEvent: string;
  onToggleKey: () => void; onGenerateKey: () => void;
  onCopyCode: () => void; onVerify: () => void; onCheckEvents: () => void;
  onOpenGuide: () => void; onOpenDomains: () => void; onOpenIntegrations: () => void;
};

export default function InstallationPanel(props: Props) {
  const { project, verification } = props;
  const verified = verification?.verified ?? project.verified === true;
  const received = Boolean(project.last_event_at);
  const installed = props.installationConfirmed || received;
  const completed = Number(verified) + Number(installed) + Number(received);
  const [copiedRecord, setCopiedRecord] = useState('');
  const [copyError, setCopyError] = useState('');
  const dnsHeading = useRef<HTMLHeadingElement>(null), codeHeading = useRef<HTMLHeadingElement>(null);
  function focus(target: HTMLHeadingElement | null) {
    target?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    target?.focus({ preventScroll: true });
  }
  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setCopiedRecord(label); setCopyError(''); }
    catch { setCopyError('Could not copy. Select the record and copy it manually.'); }
  }
  return <div className={c.layout}>
    <header className={c.header}><div><p className={c.eyebrow}>Website setup</p><h2>Connect {project.domain}</h2><p>Verify ownership, add the tracker, then confirm your first event.</p></div><CountButton type="button" onClick={props.onOpenGuide}>Open setup guide</CountButton></header>
    <div className={c.columns}>
      <div className={c.stack}>
        <section className={c.card} aria-label="Setup progress"><div className={c.cardHeading}><h3>Setup progress</h3><span>{completed} of 3 complete</span></div><ol className={c.steps}>
          <li><span className={c.stepIcon} data-complete={verified}>{verified ? <Check size={15} /> : <span>1</span>}</span><div><strong>Verify your domain</strong><p>{verified ? 'Ownership confirmed.' : 'Add your DNS TXT record to allow event collection.'}</p></div><CountButton type="button" size="sm" onClick={() => focus(dnsHeading.current)}>{verified ? 'Details' : 'Verify'}</CountButton></li>
          <li><span className={c.stepIcon} data-complete={installed}>{installed ? <Check size={15} /> : <span>2</span>}</span><div><strong>Install the tracker</strong><p>{installed ? 'Installation confirmed for this project.' : 'Add the code to your site after any required consent.'}</p></div><CountButton type="button" size="sm" onClick={() => focus(codeHeading.current)}>View code</CountButton></li>
          <li><span className={c.stepIcon} data-complete={received}>{received ? <Check size={15} /> : <span>3</span>}</span><div><strong>{received ? 'First event received' : 'Send the first event'}</strong><p>{received ? `Last event ${props.lastEvent}.` : !verified ? 'Available after domain verification.' : 'Open your site to send a page view.'}</p></div></li>
        </ol>
        <div className={c.eventStatus} data-ready={received}><Radio size={16} aria-hidden="true" /><div><strong>{received ? 'Events received' : !verified ? 'Collection blocked until DNS is verified' : installed ? 'Waiting for the first event' : 'Ready to install'}</strong><p>{!verified ? 'Complete the DNS step below first.' : received ? `Last event ${props.lastEvent}.` : 'After installation, open your website. Zappa checks for events every 10 seconds.'}</p>{props.lastChecked && <small>Last checked {props.lastChecked}</small>}{props.setupNotice && verified && !received && <small>{props.setupNotice}</small>}</div>{verified && <CountButton type="button" size="sm" onClick={props.onCheckEvents} disabled={props.setupChecking}>{props.setupChecking ? 'Checking…' : 'Check events'}</CountButton>}</div>
        </section>
        <section className={c.card} aria-label="Domain verification"><div className={c.cardHeading}><h3 ref={dnsHeading} tabIndex={-1}><Globe size={16} aria-hidden="true" />Domain ownership</h3><span className={c.badge} data-state={verified ? 'verified' : installed ? 'partial' : 'pending'}>{verified ? <Check size={12} aria-hidden="true" /> : <CircleDashed size={12} aria-hidden="true" />}{verified ? 'Verified' : installed ? 'Partly verified' : 'Pending'}</span></div><p className={c.description}>{verified ? `${project.domain} is verified. Keep the TXT record in place.` : `Add this TXT record at your DNS provider. Zappa accepts events only after ownership is verified.`}</p>
          {!verified && (verification ? <dl className={c.records}><div><dt>Type</dt><dd>TXT</dd></div>{[[verification.dns_name || `_Zappa-verification.${project.domain}`, 'Name'], [verification.record, 'Value']].map(([value, label]) => <div key={label}><dt>{label}</dt><dd><code title={value} tabIndex={0}>{value}</code><CountButton type="button" size="icon-sm" aria-label={`Copy TXT ${label.toLowerCase()}`} onClick={() => void copy(value, label)}>{copiedRecord === label ? <Check size={14} /> : <Copy size={14} />}</CountButton></dd></div>)}</dl> : <div className={c.skeletons} role="status" aria-label="Loading DNS record"><Skeleton className={c.skeleton} /><Skeleton className={c.skeleton} /></div>)}
          <div className={c.actions}>{!verified && <CountButton type="button" disabled={props.verificationBusy || !verification} aria-busy={props.verificationBusy} onClick={props.onVerify}>{props.verificationBusy ? 'Checking DNS…' : 'Check verification'}</CountButton>}<CountButton type="button" onClick={props.onOpenDomains}>Manage domain <ExternalLink size={13} aria-hidden="true" /></CountButton></div>
          <div aria-live="polite">{props.verificationNotice && <p className={c.feedback}>{props.verificationNotice}</p>}{copyError && <p className={c.feedback} role="alert">{copyError}</p>}</div>
        </section>
      </div>
      <section className={`${c.card} ${c.codeCard}`} aria-label="Tracker installation"><div className={c.cardHeading}><h3 ref={codeHeading} tabIndex={-1}><Code2 size={16} aria-hidden="true" />Install the tracker</h3><span className={c.caption}>JavaScript</span></div><p className={c.description}>Place this code in your document head so it is available on every page.</p>
        <div className={c.keySection}><span className={c.fieldLabel}>Public browser write key</span>{props.writeKey ? <><div className={c.keyRow}><code>{props.showWriteKey ? props.writeKey : `${props.writeKey.slice(0, 9)}${'•'.repeat(18)}`}</code><CountButton type="button" size="sm" onClick={props.onToggleKey}>{props.showWriteKey ? 'Hide' : 'Reveal'}</CountButton></div><div className={c.keyActions}><small>This key identifies your project in the browser.</small><CountButton type="button" size="sm" onClick={props.onGenerateKey}>Rotate key</CountButton></div></> : <><p>{project.has_write_key ? 'A key exists, but its value is not stored in this browser. Rotating it stops the current key from working; update all installed copies.' : 'Generate a write key before copying the installation code.'}</p><CountButton type="button" onClick={props.onGenerateKey}>{project.has_write_key ? 'Rotate & reveal key' : 'Generate write key'}</CountButton></>}{props.keyNotice && <p className={c.feedback} role="status">{props.keyNotice}</p>}</div>
        <CodeBlock className={c.code}><CodeBlockHeader className={c.codeHeader}><CodeBlockTitle>Installation code</CodeBlockTitle><CodeBlockActions><CodeBlockCopyButton value={props.snippet} disabled={!props.writeKey} variant="outline" /></CodeBlockActions></CodeBlockHeader><CodeBlockContent wrap>{props.writeKey ? props.snippet : 'Generate or reveal a write key above to show your installation code.'}</CodeBlockContent></CodeBlock>
        <div className={c.endpoint}><span className={c.fieldLabel}>Collector endpoint</span><code>{props.endpoint}</code></div><p className={c.consent}>Only initialize tracking after any required visitor consent. Your collector must be publicly reachable.</p><div className={c.actions}><CountButton type="button" onClick={props.onCopyCode} disabled={!props.writeKey}>{props.copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}{props.copied ? 'Copied' : 'Copy installation code'}</CountButton><CountButton type="button" onClick={props.onOpenIntegrations}>Open integrations</CountButton></div><p className={c.projectId}>Project <code>{project.id}</code></p>
      </section>
    </div>
  </div>;
}
