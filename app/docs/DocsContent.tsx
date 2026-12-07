'use client';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronRight, Copy, ExternalLink, FileText, List, Menu, Search, X } from 'lucide-react';
import ThemeToggle from '../theme-toggle';
import ZappaWordmark from '../zappa-wordmark';
import s from './docs.module.css';
import DocsAccount from './DocsAccount';
import { docsFont } from './font';
import { Dialog as DialogPrimitive } from 'radix-ui';

const pages = [
  { slug: 'introduction', title: 'Introduction', group: 'Getting started', description: 'Understand what Zappa collects, how tracking works, and where to go next.' },
  { slug: 'quickstart', title: 'Quickstart', group: 'Getting started', description: 'Install the browser tracker and send your first page views.' },
  { slug: 'nextjs', title: 'Next.js', group: 'Integrations', description: 'Install the Zappa Analytics package in a Next.js application.' },
  { slug: 'custom-events', title: 'Custom events', group: 'Tracking', description: 'Capture meaningful actions in your product alongside automatic page views.' },
  { slug: 'ai-crawlers', title: 'AI crawler tracking', group: 'AI analytics', description: 'Collect server-side visits from crawlers that do not execute browser JavaScript.' },
  { slug: 'collector-api', title: 'Collector API', group: 'Reference', description: 'Understand the public event ingestion endpoint and its request contract.' },
];
const groups = [
  { title: 'Getting started', slugs: ['introduction', 'quickstart'] },
  { title: 'Integrations', slugs: ['nextjs'] },
  { title: 'Tracking', slugs: ['custom-events'] },
  { title: 'AI analytics', slugs: ['ai-crawlers'] },
  { title: 'Reference', slugs: ['collector-api'] },
];
const content: Record<string, { id: string; title: string; body: string[] }[]> = {
  introduction: [
    { id: 'how-it-works', title: 'How it works', body: ['Create a project in your Zappa dashboard and verify the website domain.', 'Install the browser tracker or Next.js SDK using the project-specific setup shown in Installation.', 'Enable tracking only when your consent policy allows it. Zappa records page views after consent-enabled initialization.', 'Open your project dashboard to review traffic and event data.'] },
    { id: 'privacy-boundaries', title: 'Privacy boundaries', body: ['The browser SDK removes query strings and fragments from stored page paths, reduces referrers to hostnames, and only captures documented UTM fields. Custom event properties currently accept numbers and booleans.', 'Do not send personal information, credentials, or sensitive values in event names, properties, campaign parameters, or URL paths.'] },
    { id: 'next-steps', title: 'Next steps', body: ['Follow the Quickstart to add the browser tracker.', 'Use the Next.js guide if your application uses the official package.', 'Read Custom events to send product events.', 'Configure AI crawler collection separately from browser analytics.'] },
  ],
  quickstart: [
    { id: 'add-tracker', title: '1. Add the tracker', body: ['The dashboard shows this snippet with your project ID and write key filled in. Zappa records page views after Zappa:consent fires.'] },
    { id: 'deploy', title: '2. Deploy and visit your site', body: ['Deploy the change, visit your website, then open your Zappa project to see page views. Content blockers can prevent browser analytics from loading.'] },
    { id: 'verify', title: '3. Verify events', body: ['If no events appear, confirm the project ID, write key, verified domain, consent event, and collector endpoint.'] },
  ],
  nextjs: [
    { id: 'install', title: 'Install the package', body: ['Install the official Zappa Analytics package in your Next.js application.'] },
    { id: 'environment', title: 'Configure environment variables', body: ['Copy the project-specific NEXT_PUBLIC_ZAPPA_* values from your project’s Installation setup into .env.local and configure the same values in your hosting provider for production.'] },
    { id: 'component', title: 'Add the Analytics component', body: ['Connect enabled to your existing consent state. Do not enable tracking before your consent policy permits it.'] },
  ],
  'custom-events': [
    { id: 'capture', title: 'Capture an event', body: ['Call Zappa.capture with an event name and optional properties.'] },
    { id: 'properties', title: 'Event properties', body: ['Property values must be numbers or booleans, with at most 20 properties per event. Sensitive-looking property names are rejected by the SDK. Do not put personal information or secrets in event names or properties.'] },
    { id: 'pageviews', title: 'Automatic page views', body: ['Pages and referrers are recorded automatically after consent-enabled initialization. The SDK observes pushState, replaceState, and browser back/forward navigation without blocking navigation, and suppresses duplicate route notifications.'] },
  ],
  'ai-crawlers': [
    { id: 'create-key', title: '1. Create a crawler key', body: ['In your Zappa project, open Overview → AI Traffic → AI crawlers and generate or rotate a private crawler key.'] },
    { id: 'configure', title: '2. Configure server-only variables', body: ['Set ZAPPA_PROJECT_ID and ZAPPA_CRAWLER_KEY in your server or edge runtime. Never use a NEXT_PUBLIC_ prefix for the private key, commit it, or put it in browser code.'] },
    { id: 'install-package', title: '3. Install the collector package', body: ['Install @aman-sagar06077/zappa-analytics.'] },
    { id: 'connect-runtime', title: '4. Connect your server or edge runtime', body: ['Call createWebCrawlerCollector from @aman-sagar06077/zappa-analytics/web-crawler in your existing server or edge request hook and schedule its task with that runtime’s background-task API. For Next.js, createNextCrawlerProxy is available from @aman-sagar06077/zappa-analytics/next-crawler. Preserve existing authentication and routing logic, and include public page routes in the request matcher.'] },
    { id: 'limits', title: 'What crawler reporting detects', body: ['Collection records crawler-like GET and HEAD page requests, strips query strings, and sends no IP address or request body. It recognizes named providers and uses generic unverified labels for new bot-, crawler-, spider-, agent-, assistant-, and fetcher-style User-Agents. It cannot identify an agent that presents itself as an ordinary browser.', 'AI referrals require a human click-through from a recognized AI source. Crawler requests do not create referral sessions.'] },
  ],
  'collector-api': [
    { id: 'ingest', title: 'Ingest events', body: ['The collector accepts a JSON batch of up to 20 events. Send the project write key in the X-Zappa-Key header.'] },
    { id: 'event-fields', title: 'Event fields', body: ['Each event contains id, name, timestamp, path, optional visitorId, optional sessionId, referrer, and numeric or boolean properties. Reusing an event ID within one project is idempotent. Event paths exclude query strings and fragments. The server assigns the authoritative session.'] },
    { id: 'responses', title: 'Responses', body: ['The collector may return 401 for an invalid write key, 403 for an unverified project or rejected origin, 404 for an unknown project, 413 for an oversized request, 422 for an invalid event, or 429 when a configured shared database rate limit is reached.'] },
  ],
};
const snippets: Record<string, { language: string; code: string }[]> = {
  quickstart: [{ language: 'html', code: '<script src="https://www.zappa.in/Zappa.js" defer></script>\n<script>\n  window.addEventListener("Zappa:consent", function () {\n    Zappa.init({\n      projectId: "YOUR_PROJECT_ID",\n      writeKey: "Zappa_YOUR_PROJECT_WRITE_KEY",\n      endpoint: "https://www.zappa.in/api/events"\n    });\n  }, { once: true });\n</script>' }],
  nextjs: [
    { language: 'bash', code: 'npm install @aman-sagar06077/zappa-analytics' },
    { language: 'tsx', code: 'import { Analytics } from "@aman-sagar06077/zappa-analytics/next";\n\n<Analytics\n  projectId={process.env.NEXT_PUBLIC_ZAPPA_PROJECT_ID!}\n  writeKey={process.env.NEXT_PUBLIC_ZAPPA_WRITE_KEY!}\n  endpoint={process.env.NEXT_PUBLIC_ZAPPA_ENDPOINT}\n  enabled={consentGranted}\n/>' },
  ],
  'custom-events': [{ language: 'javascript', code: 'window.Zappa.capture("signup_completed", {\n  plan: 1,\n  trial: true\n});' }],
  'ai-crawlers': [
    { language: 'dotenv', code: 'ZAPPA_PROJECT_ID=your_project_id\nZAPPA_CRAWLER_KEY=your_private_crawler_key' },
    { language: 'bash', code: 'npm install @aman-sagar06077/zappa-analytics' },
  ],
  'collector-api': [{ language: 'http', code: 'POST /api/events\nContent-Type: application/json\nX-Zappa-Key: <project-write-key>' }],
};
const slugFor = (path: string) => path.split('/').filter(Boolean)[1] || 'introduction';
const hrefFor = (slug: string) => slug === 'introduction' ? '/docs' : '/docs/' + slug;

function CopyCode({ code, markdown = false }: { code: string; markdown?: boolean }) {
  const [state, setState] = useState<'idle' | 'copying' | 'copied' | 'error'>('idle');
  useEffect(() => { if (state !== 'copied' && state !== 'error') return; const timer = window.setTimeout(() => setState('idle'), 2500); return () => window.clearTimeout(timer); }, [state]);
  async function copy() {
    setState('copying');
    try { await navigator.clipboard.writeText(code); setState('copied'); } catch { setState('error'); }
  }
  return <button type="button" className={markdown ? s.copyMarkdown : s.copy} onClick={copy} disabled={state === 'copying'} aria-label={markdown ? 'Copy page as Markdown' : 'Copy code'}><span aria-live="polite">{state === 'copied' ? <><Check size={14} aria-hidden="true"/> Copied</> : state === 'error' ? 'Copy failed. Retry' : <>{markdown && <Copy size={14} aria-hidden="true"/>}{state === 'copying' ? 'Copying…' : markdown ? 'Copy Markdown' : 'Copy'}</>}</span></button>;
}

export default function DocsContent({ authEnabled }: { authEnabled: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(()=>{const followLegacyAnchor=()=>{if(pathname==='/docs' && window.location.hash==='#ai-crawlers')router.replace('/docs/ai-crawlers');};followLegacyAnchor();window.addEventListener('hashchange',followLegacyAnchor);return()=>window.removeEventListener('hashchange',followLegacyAnchor);},[pathname,router]);
  const slug = slugFor(pathname);
  const page = pages.find((p) => p.slug === slug) || pages[0];
  const sections = content[slug] || [];
  const introductions: Record<string, string> = {
    introduction: 'Zappa is privacy-focused web analytics for developers. Understand page views, sessions, acquisition sources, custom events, and AI-related traffic without adding a complex analytics stack.',
    quickstart: 'This guide adds the Zappa browser tracker to a JavaScript website. Use the project-specific project ID and write key shown in your dashboard’s Installation screen.',
    nextjs: 'Install the official Zappa Analytics package and connect tracking to your existing consent state.',
    'custom-events': 'Capture product actions alongside automatic page views to understand the events that matter to your application.',
    'ai-crawlers': 'Browser analytics cannot see crawlers that do not run JavaScript. Crawler collection is a separate server or edge integration.',
    'collector-api': 'The collector endpoint accepts authenticated event batches from the browser SDK and supported integrations.',
  };
  const markdownNotes: Record<string, string> = {
    'privacy-boundaries': '> **Consent first**\n> Call Zappa.init only after your consent policy permits analytics. If consent is withdrawn, call Zappa.optOut() in the browser SDK.',
    configure: '> **Keep this key private**\n> Never expose ZAPPA_CRAWLER_KEY in browser code or a NEXT_PUBLIC_ environment variable.',
    limits: '> **Crawlers and referrals are different**\n> AI referrals require a human click-through from a recognized AI source. Crawler requests do not create referral sessions.',
  };
  const markdown = [
    `# ${page.title}`, page.description, introductions[slug],
    ...(snippets[slug] || []).map(item => `\`\`\`${item.language}\n${item.code}\n\`\`\``),
    ...sections.map(section => [`## ${section.title}`, ...section.body, markdownNotes[section.id]].filter(Boolean).join('\n\n')),
    slug === 'collector-api' ? '| Status | Meaning |\n| --- | --- |\n| 401 | Invalid write key |\n| 403 | Unverified project or rejected origin |\n| 404 | Unknown project |\n| 413 | Payload too large |\n| 422 | Invalid event |\n| 429 | Configured rate limit reached |' : '',
    slug === 'custom-events' ? '> **Supported properties**\n> Numbers and booleans only, up to 20 properties per event.' : '',
  ].filter(Boolean).join('\n\n');

  const [expanded, setExpanded] = useState(groups.map((g) => g.title));
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [active, setActive] = useState('');
  const filtered = useMemo(() => pages.filter((p) => (p.title + ' ' + p.description + ' ' + p.group).toLowerCase().includes(query.toLowerCase())), [query]);
  const index = pages.findIndex((p) => p.slug === slug);
  const prev = pages[index - 1];
  const next = pages[index + 1];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setMobileOpen(false); setSearchOpen(true); } if (e.key === 'Escape') { setSearchOpen(false); setMobileOpen(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const nodes = sections.map((h) => document.getElementById(h.id)).filter(Boolean) as HTMLElement[];
    if (!nodes.length) return;
    const observer = new IntersectionObserver((entries) => { const current = entries.filter((e) => e.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (current) setActive(current.target.id); }, { rootMargin: '-12% 0px -72% 0px' });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [slug]);

  const navigation = (prefix: string) => <>
    <nav className={s.sideScroll} aria-label="Documentation pages">{groups.map(group => <section className={s.group} key={group.title}>
      <button type="button" className={s.groupButton} onClick={() => setExpanded(value => value.includes(group.title) ? value.filter(item => item !== group.title) : [...value, group.title])} aria-expanded={expanded.includes(group.title)} aria-controls={`${prefix}-group-${group.title.replaceAll(' ', '-')}`}>{group.title}<ChevronDown size={13} aria-hidden="true" className={expanded.includes(group.title) ? '' : s.closed}/></button>
      <div id={`${prefix}-group-${group.title.replaceAll(' ', '-')}`} hidden={!expanded.includes(group.title)}>{group.slugs.map(itemSlug => { const item = pages.find(candidate => candidate.slug === itemSlug)!; return <Link key={item.slug} href={hrefFor(item.slug)} onClick={() => setMobileOpen(false)} className={slug === item.slug ? s.activeLink : s.navLink} aria-current={slug === item.slug ? 'page' : undefined}>{item.title}</Link>; })}</div>
    </section>)}</nav>
    <div className={s.sideFoot}><Link href="/docs/quickstart"><BookOpen size={16} aria-hidden="true"/><span>Quickstart</span></Link><a href="https://github.com/AmanSagar0607/crease/issues" target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden="true"/><span>Get help</span></a></div>
  </>;

  return <div className={s.docs}>
    <a className={s.skip} href="#doc-content">Skip to content</a>
    <header className={s.header}>
      <div className={s.headerInner}>
        <Link href="/" className={s.brand} aria-label="Zappa home"><ZappaWordmark/></Link>
        <DialogPrimitive.Root open={searchOpen} onOpenChange={setSearchOpen}>
          <DialogPrimitive.Trigger asChild><button type="button" className={s.searchTrigger} aria-label="Search documentation"><Search size={15} aria-hidden="true"/><span>Search...</span><kbd>Ctrl K</kbd></button></DialogPrimitive.Trigger>
          <DialogPrimitive.Portal><DialogPrimitive.Overlay className={s.overlay}/><DialogPrimitive.Content className={`${docsFont.variable} ${s.dialog}`} aria-describedby="docs-search-description">
            <DialogPrimitive.Title className="sr-only">Search documentation</DialogPrimitive.Title><p className="sr-only" id="docs-search-description">Find a Zappa guide or API reference. Tab through results and press Enter to open one.</p>
            <div className={s.searchInput}><Search size={17} aria-hidden="true"/><input aria-label="Search documentation" autoFocus placeholder="Search documentation…" value={query} onChange={event => setQuery(event.target.value)}/><kbd>Esc</kbd><DialogPrimitive.Close asChild><button type="button" aria-label="Close search"><X size={16}/></button></DialogPrimitive.Close></div>
            <div className={s.results}>{filtered.map(item => <Link href={hrefFor(item.slug)} key={item.slug} onClick={() => setSearchOpen(false)}><FileText size={16} aria-hidden="true"/><span><strong>{item.title}</strong><small>{item.group} · {item.description}</small></span><ArrowRight size={14} aria-hidden="true"/></Link>)}{!filtered.length && <p role="status">No guides found. Try “events” or “Next.js”.</p>}</div><footer>Search Zappa documentation <span>Tab to navigate · Enter to open</span></footer>
          </DialogPrimitive.Content></DialogPrimitive.Portal>
        </DialogPrimitive.Root>
        <div className={s.headerActions}><a className={s.github} href="https://github.com/AmanSagar0607/crease" target="_blank" rel="noreferrer">GitHub <ExternalLink size={13} aria-hidden="true"/></a><ThemeToggle iconOnly className={s.themeControl}/><DocsAccount authEnabled={authEnabled}/></div>
        <DialogPrimitive.Root open={mobileOpen} onOpenChange={setMobileOpen}><DialogPrimitive.Trigger asChild><button type="button" className={s.menu} aria-label="Open documentation navigation"><Menu size={20}/></button></DialogPrimitive.Trigger><DialogPrimitive.Portal><DialogPrimitive.Overlay className={s.overlay}/><DialogPrimitive.Content className={`${docsFont.variable} ${s.mobileDialog}`} aria-describedby={undefined}><div className={s.mobileHeading}><DialogPrimitive.Title>Documentation</DialogPrimitive.Title><DialogPrimitive.Close asChild><button type="button" aria-label="Close navigation"><X size={20}/></button></DialogPrimitive.Close></div>{navigation('mobile')}</DialogPrimitive.Content></DialogPrimitive.Portal></DialogPrimitive.Root>
      </div>
      <nav className={s.topLinks} aria-label="Documentation sections"><Link href="/docs" className={slug !== 'nextjs' && slug !== 'collector-api' ? s.activeTab : undefined}>Docs</Link><Link href="/docs/nextjs" className={slug === 'nextjs' ? s.activeTab : undefined}>Integrations</Link><Link href="/docs/collector-api" className={slug === 'collector-api' ? s.activeTab : undefined}>API Reference</Link></nav>
    </header>
    <div className={s.layout}>
      <aside className={s.sidebar} aria-label="Documentation navigation">{navigation('desktop')}</aside>
      <main className={s.article} id="doc-content" tabIndex={-1}>
        <div className={s.articleHead}><h1>{page.title}</h1><p>{page.description}</p><div className={s.articleActions}><CopyCode code={markdown} markdown/><Link href="/dashboard/home" className={s.openDashboard}>Open dashboard <ArrowRight size={13} aria-hidden="true"/></Link></div></div>
        <div className={s.body}>
          {introductions[slug] && <p>{introductions[slug]}</p>}
          {(snippets[slug] || []).map((item, i) => <div className={s.codeWrap} key={i}><div className={s.codeHead}>{item.language}<CopyCode code={item.code}/></div><pre className={s.code}><code>{item.code}</code></pre></div>)}
          {sections.map((section, i) => <section key={section.id}><h2 id={section.id}>{section.title}</h2>{section.body.map((line, j) => <p key={j}>{line}</p>)}
            {slug === 'introduction' && section.id === 'privacy-boundaries' && <aside className={s.callout}><strong>Consent first</strong><p>Call Zappa.init only after your consent policy permits analytics. If consent is withdrawn, call Zappa.optOut() in the browser SDK.</p></aside>}
            {slug === 'ai-crawlers' && section.id === 'configure' && <aside className={s.callout}><strong>Keep this key private</strong><p>Never expose ZAPPA_CRAWLER_KEY in browser code or a NEXT_PUBLIC_ environment variable.</p></aside>}
            {slug === 'ai-crawlers' && section.id === 'limits' && <aside className={s.callout}><strong>Crawlers and referrals are different</strong><p>AI referrals require a human click-through from a recognized AI source. Crawler requests do not create referral sessions.</p></aside>}
          </section>)}
          {slug === 'collector-api' && <div className={s.tableWrap}><Table><TableHeader><TableRow><TableHead>Status</TableHead><TableHead>Meaning</TableHead></TableRow></TableHeader><TableBody>{[['401','Invalid write key'],['403','Unverified project or rejected origin'],['404','Unknown project'],['413','Payload too large'],['422','Invalid event'],['429','Configured rate limit reached']].map((r) => <TableRow key={r[0]}><TableCell>{r[0]}</TableCell><TableCell>{r[1]}</TableCell></TableRow>)}</TableBody></Table></div>}
          {slug === 'custom-events' && <div className={s.callout}><strong>Supported properties</strong><p>Numbers and booleans only, up to 20 properties per event.</p></div>}
        </div>
        <nav className={s.prevNext}>{prev ? <Link href={hrefFor(prev.slug)}><small><ArrowLeft size={12}/> Previous</small><strong>{prev.title}</strong></Link> : <span/>}{next ? <Link href={hrefFor(next.slug)} className={s.next}><small>Next <ArrowRight size={12}/></small><strong>{next.title}</strong></Link> : <span/>}</nav>
        <footer className={s.articleFooter}>Need help? <a href="https://github.com/AmanSagar0607/crease/issues" target="_blank" rel="noreferrer">Open an issue <ExternalLink size={11}/></a><span>Privacy-first analytics, built for developers.</span></footer>
      </main>
      <aside className={s.toc} aria-label="On this page"><div><List size={16} aria-hidden="true"/>On this page</div><nav>{sections.map(section => <a key={section.id} className={active === section.id ? s.tocActive : ''} aria-current={active === section.id ? 'location' : undefined} href={'#' + section.id}>{section.title}</a>)}</nav></aside>
    </div>
  </div>;
}
