'use client';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from '@/components/ui/empty';


import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import DeveloperApis from './developers/DeveloperApis';
import ApiKeysPage from './developers/api-keys/ApiKeysPage';
import { DEVELOPER_NAV, developerHref, developerRoute } from './developers/navigation';
import useOverviewReport from './useOverviewReport';
import { dateRange } from './reporting';
import { CountButton, CountBadge } from '@/components/examples/c-button-45';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Toggle } from '@/components/ui/toggle';
import { Spinner } from '@/components/ui/spinner';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChartSkeleton, ProjectCardSkeleton } from './loading-ui';
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts';
import { now } from 'timezone-date-utils';
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BarChart3, BookOpen, ExternalLink, ChevronDown, ChevronLeft, ChevronRight, FolderOpen, Globe, Home, MoreHorizontal, PanelLeft, Plus, Settings, Star } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ProjectDeleteDialog } from '@/components/ui/project-delete-dialog';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import ZappaWordmark from '../zappa-wordmark';
import VerifiedBadge from './VerifiedBadge';
import ProjectIcon from './ProjectIcon';
import DomainsView from './DomainsView';
import { compareProjectPriority } from './project-order';
import { useInstallationEvidence } from './useInstallationEvidence';
import WebsiteSetupStepper from './WebsiteSetupStepper';
import { NAV_GROUPS, PROJECT_ICONS, PROJECT_NAV } from './navigation';
import DashboardView, { type Project } from './DashboardView';
import s from './dashboard.module.css';
import h from './home-dashboard.module.css';

type Props = {
  developerContext?: {projectId:string;section:string};
  developerApiOrigin?: string;
  setup: ReactNode;
  onExitSetup: () => void;
  user: { login: string } | null; projects: Project[]; busy: boolean; error: string; saving: boolean;
  name: string; domain: string; deleting: boolean; deleteTarget: Project | null; dark: boolean;
  onDomainVerified: (id: string, verified: boolean) => void;
  onFavourite: (id: string, favorite: boolean) => Promise<void>;
  setName: (value: string) => void; setDomain: (value: string) => void;
  onCreate: (event: FormEvent<HTMLFormElement>) => void; onRetry: () => void; onSignOut: () => void;
  onTheme: () => void; onDelete: (project: Project | null) => void; onConfirmDelete: () => void;
};

type TrafficPoint = { date: string; visitors: number; events: number };
type CardTraffic = { series: TrafficPoint[]; metrics: { visitors: number; events: number }; last_event_at?: string | null };

function ProjectActivity({ project, timestamp, onVerify }: { project: Project; timestamp: string | null; onVerify: () => void }) {
  const installed = useInstallationEvidence(project.id, project.verified === false && !project.last_event_at);
  const partial = project.verified === false && (installed || Boolean(project.last_event_at) || Boolean(timestamp));
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setClock(Date.now()), 15_000);
    return () => window.clearInterval(interval);
  }, []);
  const age = timestamp ? Math.max(clock, Date.now()) - new Date(timestamp).getTime() : Infinity;
  const receiving = Number.isFinite(age) && age >= -5000 && age < 120_000;
  const lastEvent = project.last_event_at ? new Date(project.last_event_at).getTime() : 0;
  const recent = lastEvent > 0 && clock - lastEvent < 7 * 864e5;
  const status = project.verified === false ? 'attention' : receiving ? 'live' : recent ? 'active' : 'quiet';
  const label = partial ? 'Partly verified' : project.verified === false ? 'Verification required' : receiving ? 'Receiving events' : recent ? 'Recent activity' : 'No recent events';
  if (project.verified === false) return <button type="button" className={`${h.statusPill} ${h.statusAction}`} data-status="attention" id={`project-status-${project.id}`} title={partial ? 'Tracker found. Domain ownership verification is pending.' : 'Verify domain ownership'} onClick={onVerify}>{label}{partial && <span> · Domain verification pending</span>}</button>;
  return <span
    id={`project-status-${project.id}`}
    className={h.statusPill}
    data-status={status}
    title={receiving ? 'Event received in the last 2 minutes. Updated as live events arrive.' : undefined}
  >
    {receiving && <span className={h.liveDot} aria-hidden="true" />}
    {label}
  </span>;
}
function ProjectTraffic({ projectId, onActivity }: { projectId: string; onActivity: (id: string, timestamp: string | null) => void }) {
  const [data, setData] = useState<CardTraffic | null>(null);
  const [error, setError] = useState(false);
  const chartRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let disposed = false;
    let visible = !('IntersectionObserver' in window);
    let request: AbortController | null = null;
    let stream: EventSource | null = null;
    let refreshTimer = 0;
    let pending = false;
    const refresh = async () => {
      if (disposed || document.hidden || !visible) return;
      if (request) { pending = true; return; }
      pending = false;
      const controller = new AbortController(); request = controller;
      try {
        const today = now('Asia/Kolkata');
        const end = today.format('YYYY-MM-DD');
        const start = today.clone().subtract(6, 'days').format('YYYY-MM-DD');
        const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/summary?days=7&start=${start}&end=${end}&timezone=Asia%2FKolkata`, { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]) });
        if (!response.ok) throw new Error('Summary unavailable');
        const payload: CardTraffic = await response.json();
        if (!Array.isArray(payload.series) || !payload.metrics) throw new Error('Invalid summary');
        if (!disposed) { setData(payload); setError(false); onActivity(projectId, payload.last_event_at ?? null); }
      } catch { if (!disposed && !controller.signal.aborted) { setError(true); } }
      finally { if (request === controller) { request = null; if (pending && !disposed && visible && !document.hidden) void refresh(); } }
    };
    const syncStream = () => {
      if (disposed || document.hidden || !visible) {
        stream?.close();
        stream = null;
        window.clearTimeout(refreshTimer);
        request?.abort();
        return;
      }
      if (!stream) {
        stream = new EventSource(`/api/events/stream?projectId=${encodeURIComponent(projectId)}`, { withCredentials: true });

        stream.addEventListener('analytics-event', () => {
          // Coalesce bursts without dropping events that arrive during a summary request.
          window.clearTimeout(refreshTimer);
          refreshTimer = window.setTimeout(() => { void refresh(); }, 150);
        });
        stream.onerror = () => { void refresh(); };
      }
    };
    const onVisible = () => { syncStream(); if (!document.hidden) void refresh(); };
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncStream(); if (visible) void refresh(); }, { rootMargin: '100px' }) : null;
    if (observer && chartRef.current) observer.observe(chartRef.current); else void refresh();
    const interval = window.setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('online', onVisible);
    return () => { disposed = true; stream?.close(); window.clearTimeout(refreshTimer); observer?.disconnect(); request?.abort(); window.clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('focus', onVisible); window.removeEventListener('online', onVisible); };
  }, [projectId, onActivity]);
  const points = data?.series ?? [];
  const max = Math.max(0, ...points.map((point) => point.visitors));
  const description = points.map((point) => `${point.date}: ${point.visitors} visitors`).join(', ');
  return <div ref={chartRef} className={h.trafficChart}>
    <span id={`project-traffic-${projectId}`} className={h.visuallyHidden}>{!data ? (error ? 'Traffic unavailable.' : 'Loading traffic.') : `${data.metrics.visitors} visitors and ${data.metrics.events} events in the last 7 IST calendar days. ${description}. ${error ? 'The latest refresh failed.' : 'Updates as live events arrive while visible.'}`}</span>
    <div className={h.trafficHead}><span>Visitors <small>· last 7 days IST</small></span><span role="status">{error ? 'Update unavailable' : ''}</span></div>
    {!data && !error ? <ChartSkeleton compact /> : !data ? <div className={h.chartMessage} role="status">Traffic unavailable</div> : points.length === 0 || max === 0 ? <Empty className={h.emptyTraffic}><EmptyHeader><EmptyMedia variant="icon"><BarChart3 aria-hidden="true" /></EmptyMedia><EmptyTitle>No visitors yet</EmptyTitle><EmptyDescription>Visits will appear here once your tracker receives events.</EmptyDescription></EmptyHeader></Empty> : <>
      <div className={h.projectArea} role="img" aria-label={`Daily visitors, IST. ${description}`}>
        <div className={h.projectMetric}><strong>{data.metrics.visitors.toLocaleString()}</strong><span>visitors this week</span></div>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={points} margin={{ top: 30, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`project-fill-${projectId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00b889" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#00b889" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <Tooltip cursor={false} position={{ y: 24 }} content={({ active, payload }) => {
              const point = payload?.[0]?.payload as TrafficPoint | undefined;
              return active && point ? <div className={h.projectTooltip}><strong>{point.visitors.toLocaleString()} visitors</strong><span>{point.date} · IST</span></div> : null;
            }} />
            <Area type="monotone" dataKey="visitors" stroke="#00b889" strokeWidth={2} fill={`url(#project-fill-${projectId})`} dot={false} activeDot={{ r: 5, fill: '#00b889', stroke: '#fff', strokeWidth: 3 }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </>}
    {!data && !error ? <div className={h.chartTotal} aria-hidden="true"><span className={h.trafficPlaceholder} /></div> : data && <div className={h.chartTotal}><strong>{data.metrics.visitors.toLocaleString()}</strong> visitors <span>·</span> <strong>{data.metrics.events.toLocaleString()}</strong> events</div>}
  </div>;
}

type SidebarPanel = 'main' | 'projects' | 'analytics' | 'domains' | 'developers';

export default function HomeDashboard({ developerContext, developerApiOrigin, setup, onExitSetup, user, projects, busy, error, saving, name, domain, deleting, deleteTarget, dark, setName, setDomain, onDomainVerified, onFavourite, onCreate, onRetry, onSignOut, onTheme, onDelete, onConfirmDelete }: Props) {
  const orderedProjects = [...projects].sort(compareProjectPriority);
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const reduceMotion = useReducedMotion();
  const toggleProject = (id: string) => {
    setExpandedProject((current) => current === id ? null : id);
    if (expandedProject === id) document.getElementById(`project-toggle-${id}`)?.focus();
  };
  const [favoriteBusy, setFavoriteBusy] = useState<string | null>(null);
  const [favoriteError, setFavoriteError] = useState('');
  async function toggleFavourite(project: Project, favorite: boolean) {
    setFavoriteBusy(project.id);
    setFavoriteError('');
    try {
      await onFavourite(project.id, favorite);
    } catch (error) {
      setFavoriteError(error instanceof Error ? error.message : 'Could not save favourite. Try again.');
    } finally {
      setFavoriteBusy(null);
    }
  }
  const [activity, setActivity] = useState<Record<string, string | null>>({});
  const onActivity = useCallback((id: string, timestamp: string | null) => {
    setActivity((current) => current[id] === timestamp ? current : { ...current, [id]: timestamp });
  }, []);
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023px)');
    const sync = () => setMobile(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  const pathname = usePathname();
  const router = useRouter();
  const developer = developerContext || developerRoute(pathname);
  const routeProject = developer?.projectId || '';
  const routeSection = developer?.section || '';
  const [activeSection, setActiveSection] = useState('overview');
  useEffect(() => {
    const syncSection = () => setActiveSection(routeSection || window.location.hash.slice(1) || 'overview');
    syncSection();
    window.addEventListener('hashchange', syncSection);
    return () => window.removeEventListener('hashchange', syncSection);
  }, [routeSection]);
  const [panelOverride, setPanelOverride] = useState<SidebarPanel | null>(null);
  const sidebarNav = useRef<HTMLElement>(null);
  const focusSidebarNav = useRef(false);
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [sidebarProjectId, setSidebarProjectId] = useState('');
  useEffect(() => {
    const syncProject = () => {
      setPanelOverride(null);
      setSidebarProjectId(routeProject || new URLSearchParams(window.location.search).get('projectId') || '');
      setActiveSection(routeSection || window.location.hash.slice(1) || 'overview');
      setAddOpen(new URLSearchParams(window.location.search).get('new')==='1');
    };
    syncProject();
    window.addEventListener('popstate', syncProject);
    return () => window.removeEventListener('popstate', syncProject);
  }, [routeProject,routeSection]);
  const [developerRange] = useState(() => dateRange('30'));
  const collectorState = useOverviewReport({projectId:routeProject || sidebarProjectId,range:developerRange,model:'first_touch',conversionEvent:'',refresh:0,enabled:!!user && !!routeProject && ['apis','installation','logs','api-keys'].includes(routeSection)});
  const sidebarProject = projects.find((item) => item.id === sidebarProjectId);
  const showDomains = activeSection === 'domains' && !addOpen && !setup;
  const showDashboard = Boolean(sidebarProject && !addOpen && !setup);
  const sidebarGroups = [
    { id: 'projects', label: 'Projects', icon: FolderOpen, disabled: false },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, disabled: !sidebarProject },
    { id: 'domains', label: 'Domains', icon: Globe, disabled: false },
    { id: 'developers', label: 'Developers', icon: PROJECT_ICONS.installation, disabled: !sidebarProject },
  ] as const;
  const routePanel = routeSection && sidebarProject ? 'developers'
    : showDomains ? 'domains'
    : showDashboard && NAV_GROUPS.some(({ items }) => items.some(({ id }) => id === activeSection)) ? 'analytics'
    : 'main';
  const requestedPanel = panelOverride ?? routePanel;
  const requiresProject = requestedPanel === 'analytics' || requestedPanel === 'developers';
  const panel = (collapsed && !mobile) || (requiresProject && !sidebarProject) ? 'main' : requestedPanel;
  useEffect(() => {
    if (!focusSidebarNav.current) return;
    focusSidebarNav.current = false;
    sidebarNav.current?.focus();
  }, [panel]);
  const changePanel = (next: SidebarPanel) => {
    focusSidebarNav.current = true;
    setPanelOverride(next);
    if (collapsed && !mobile) setCollapsed(false);
  };
  const openSection = () => { setAddOpen(false); setDrawer(false); };
  const openProject = (project: Project, section = 'overview') => {
    setDrawer(false);
    if (developer) { router.push(`/dashboard/home?projectId=${encodeURIComponent(project.id)}#${section}`); return; }
    onExitSetup();
    const url = new URL(window.location.href);
    url.searchParams.set('projectId', project.id);
    url.hash = section;
    window.history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
    setSidebarProjectId(project.id);
    setActiveSection(section);
    setAddOpen(false);
    setDrawer(false);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  };
  useEffect(()=>{if(!developer&&sidebarProjectId&&activeSection==='installation')router.replace(developerHref(sidebarProjectId,'installation'));},[activeSection,sidebarProjectId,developer,router]);
  const toggleSidebar = () => {
    if (mobile) {
      setDrawer((value) => !value);
    } else {
      setCollapsed(!collapsed);
    }
  };
  const showProjects = () => {
    if (developer) { router.push('/dashboard/home'); return; }
    onExitSetup();
    const url = new URL(window.location.href);
    url.searchParams.delete('projectId');
    url.hash = '';
    window.history.pushState(null, '', `${url.pathname}${url.search}`);
    setSidebarProjectId('');
    setActiveSection('overview');
    setAddOpen(false);
    setDrawer(false);
  };
  const showDomainsList = () => {
    setDrawer(false);
    if (developer) { router.push('/dashboard/home#domains'); return; }
    onExitSetup();
    const url = new URL(window.location.href);
    url.searchParams.delete('projectId');
    url.hash = 'domains';
    window.history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`);
    setSidebarProjectId(''); setActiveSection('domains'); setAddOpen(false); setDrawer(false);
  };
  const openCreate = () => { if(developer){router.push('/dashboard/home?new=1');return;} onExitSetup(); setAddOpen(true); setDrawer(false); window.setTimeout(() => document.getElementById('home-project-name')?.focus(), 0); };

  return (
    <div className={`${s.dashboard} ${h.homeDashboard} ${collapsed ? h.isCollapsed : ''}`}>
      <a className={s.skip} href="#home-main">Skip to content</a>
      {drawer && <button className={h.backdrop} aria-label="Close navigation" onClick={() => setDrawer(false)} />}
      <aside id="dashboard-home-sidebar" className={`${h.sidebar} ${drawer ? h.sidebarOpen : ''}`}>
        <div className={h.sidebarHead}><Link href="/" aria-label="Zappa home" className={h.sidebarBrand}><span className={h.brandFull}><ZappaWordmark /></span><span className={h.brandCompact} aria-hidden="true">z</span></Link><DropdownMenu><DropdownMenuTrigger asChild><button type="button" className={h.switcher} title="Switch project"><span>Switch</span> <ChevronDown /></button></DropdownMenuTrigger><DropdownMenuContent align="end">{orderedProjects.map((item) => <DropdownMenuItem key={item.id} onSelect={() => openProject(item)}>{item.name}{sidebarProject?.id === item.id ? ' ✓' : ''}</DropdownMenuItem>)}<DropdownMenuItem onSelect={openCreate}>New project</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>
        <ScrollArea className={h.sidebarScroll}>
          <nav key={panel} ref={sidebarNav} tabIndex={-1} className={h.nav} aria-label={panel === 'main' ? 'Main' : panel}>
            {panel === 'main' ? <>
              <button type="button" className={!sidebarProject && !addOpen && !showDomains ? h.active : undefined} aria-current={!sidebarProject && !addOpen && !showDomains ? "page" : undefined} aria-label="Home" title="Home" onClick={showProjects}><Home aria-hidden="true" /><span>Home</span></button>
              {sidebarGroups.map(({ id, label, icon: Icon, disabled }) => (
                <button key={id} type="button" title={label} aria-label={label} disabled={disabled} onClick={() => changePanel(id)}>
                  <Icon aria-hidden="true" /><span>{label}</span><ChevronRight className={h.groupChevron} aria-hidden="true" />
                </button>
              ))}
              <div className={h.navGroup}><p>Project</p>{PROJECT_NAV.filter(section=>section==='integrations').map((section) => { const Icon = PROJECT_ICONS[section]; const label = section[0].toUpperCase() + section.slice(1); return sidebarProject ? <a key={section} href={developer ? `/dashboard/home?projectId=${encodeURIComponent(sidebarProject.id)}#${section}` : `#${section}`} aria-label={label} title={label} aria-current={showDashboard && activeSection === section ? 'page' : undefined} onClick={openSection}><Icon aria-hidden="true" /><span>{label}</span></a> : <span key={section} className={h.disabled} title="Create a project first"><Icon aria-hidden="true" /><span>{label}</span></span>; })}</div>
              <p>Resources</p><Link href="/docs" aria-label="Docs" title="Docs"><BookOpen aria-hidden="true" /><span>Docs</span></Link>
            </> : <>
              <button type="button" className={h.navBack} aria-label="Back to main navigation" onClick={() => changePanel('main')}>
                <ChevronLeft aria-hidden="true" /><span>{sidebarGroups.find(({ id }) => id === panel)?.label}</span>
              </button>
              {panel === 'projects' && (<div className={h.projectNav}>{(showAllProjects ? orderedProjects : orderedProjects.slice(0, 5)).map((item) => <a key={item.id} href={`/dashboard/home?projectId=${encodeURIComponent(item.id)}#overview`} onClick={(event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); openProject(item); }} aria-current={sidebarProject?.id === item.id ? "page" : undefined} title={item.name}><ProjectIcon project={item} /><span className={h.navProjectName}>{item.name}</span>{item.verified === true && <VerifiedBadge />}</a>)}{projects.length > 5 && <button type="button" aria-expanded={showAllProjects} onClick={() => setShowAllProjects((current) => !current)}>{showAllProjects ? "See less" : `See more (${projects.length - 5})`}</button>}<button type="button" onClick={openCreate}>+ New project</button></div>)}
              {panel === 'analytics' && (sidebarProject && <div className={`${h.navGroup} ${h.analyticsNav}`} aria-label="Analytics sections">{NAV_GROUPS.flatMap((group) => group.items).map(({ id, label, icon: Icon }) => <Link key={id} href={developer ? `/dashboard/home?projectId=${encodeURIComponent(sidebarProject.id)}#${id}` : `#${id}`} aria-label={label} title={label} aria-current={showDashboard && activeSection === id ? 'page' : undefined} onClick={event => { openSection(); if (!developer && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); openProject(sidebarProject, id); } }}><Icon aria-hidden="true" /><span>{label}</span></Link>)}</div>)}
              {panel === 'domains' && (<div className={h.projectNav} aria-label="Domains">{orderedProjects.slice(0, 5).map(item => <a key={item.id} href={`/dashboard/home?projectId=${encodeURIComponent(item.id)}#domains`} aria-current={showDomains && sidebarProject?.id === item.id ? 'page' : undefined} title={item.domain} onClick={event => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); openProject(item, 'domains'); }}><Globe aria-hidden="true" /><span className={h.navProjectName}>{item.domain}</span>{item.verified === true && <VerifiedBadge />}</a>)}<button type="button" aria-current={showDomains && !sidebarProject ? "page" : undefined} onClick={showDomainsList}>All domains</button></div>)}
              {panel === 'developers' && (sidebarProject && <div className={h.navGroup} role="group" aria-label="Developers">{DEVELOPER_NAV.map(({id,label,icon:Icon})=><Link key={id} href={developerHref(sidebarProject.id,id)} title={label} aria-label={id==='apis'&&collectorState.report?.ai_traffic.crawler_key_configured===false?'APIs — crawler key not configured':label} aria-current={routeSection===id?'page':undefined} onClick={()=>setDrawer(false)}><Icon aria-hidden="true"/><span>{label}</span>{id==='apis'&&collectorState.report?.ai_traffic.crawler_key_configured===false&&<i className={h.developerAlert} aria-hidden="true"/>}</Link>)}<a href="/docs/collector-api" target="_blank" rel="noopener noreferrer" title="API reference (opens in new tab)" aria-label="API reference (opens in new tab)"><BookOpen aria-hidden="true"/><span>API reference</span><ExternalLink aria-hidden="true"/></a></div>)}
            </>}
          </nav>
        </ScrollArea>
        {sidebarProject && <div className={h.sidebarFooter}>
          <Link href={`/dashboard/home?projectId=${encodeURIComponent(sidebarProject.id)}#settings`} title="Settings" aria-label="Settings"
            aria-current={showDashboard && activeSection === 'settings' ? 'page' : undefined}
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              setDrawer(false);
              openProject(sidebarProject, 'settings');
            }}>
            <Settings aria-hidden="true" /><span>Settings</span>
          </Link>
        </div>}
        <DropdownMenu><DropdownMenuTrigger asChild><button className={h.account} type="button" aria-label="Open account menu"><span className={h.avatar}>{user?.login?.slice(0, 1).toUpperCase() || 'A'}</span><span><strong>Personal</strong><small>{user?.login || 'Account'}</small></span><ChevronDown /></button></DropdownMenuTrigger><DropdownMenuContent align="start" side="top"><DropdownMenuItem asChild><Link href="/account">Profile</Link></DropdownMenuItem><DropdownMenuItem asChild><Link href="/account#credits">Credits</Link></DropdownMenuItem><DropdownMenuItem asChild><Link href="/account#subscription">Subscription</Link></DropdownMenuItem><DropdownMenuItem asChild><Link href="/account#billing">Billing</Link></DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onSelect={onTheme}>Use {dark ? 'light' : 'dark'} appearance</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onSelect={onSignOut}>Sign out</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
      </aside>
      <div className={h.workspace}>
        <header className={h.topbar}><div><button className={h.sidebarToggle} type="button" onClick={toggleSidebar} aria-label={mobile ? (drawer ? "Close sidebar" : "Open sidebar") : (collapsed ? "Expand sidebar" : "Collapse sidebar")} aria-controls="dashboard-home-sidebar" aria-expanded={mobile ? drawer : !collapsed}><PanelLeft aria-hidden="true" /></button><Breadcrumb className={h.breadcrumb}><BreadcrumbList className={h.breadcrumbList}><BreadcrumbItem>{showDomains || (showDashboard && sidebarProject) ? <BreadcrumbLink href="/dashboard/home" onClick={(event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); showProjects(); }}>Home</BreadcrumbLink> : <BreadcrumbPage>Home</BreadcrumbPage>}</BreadcrumbItem>{showDomains && !sidebarProject && <><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage>Domains</BreadcrumbPage></BreadcrumbItem></>}{showDashboard && sidebarProject && <><BreadcrumbSeparator /><BreadcrumbItem className={h.breadcrumbProject}><BreadcrumbLink href={`?projectId=${encodeURIComponent(sidebarProject.id)}#overview`} title={sidebarProject.name} onClick={(event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); openProject(sidebarProject); }}>{sidebarProject.name}</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem className={h.breadcrumbCurrent}><BreadcrumbPage>{developer?'Developers / ':''}{[{ id: 'domains', label: 'Domains' }, ...NAV_GROUPS.flatMap((group) => group.items).map((item) => ({ id: item.id, label: item.label })), ...PROJECT_NAV.map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1) })), ...DEVELOPER_NAV.map(({id,label})=>({id,label}))].find((item) => item.id === activeSection)?.label ?? "Overview"}</BreadcrumbPage></BreadcrumbItem></>}</BreadcrumbList></Breadcrumb></div><div><Link href="/docs"><BookOpen /> Docs</Link><CountButton type="button" variant="default" className={h.primary} onClick={openCreate}><Plus /> Website</CountButton></div></header>
        <main id="home-main" className={h.main}>
          {busy ? <div className={`${h.columns} ${h.withProjects}`}><section className={h.projects} aria-label="Projects"><div className={h.projectsHead}><h2>{showDomains ? 'Domains' : 'Projects'}{projects.length > 0 && <CountBadge count={projects.length} className={h.projectCount} />}</h2></div><div className={h.cards} role="status" aria-busy="true"><span className="sr-only">Loading projects…</span>{Array.from({ length: projects.length || 6 }, (_, item) => <ProjectCardSkeleton key={item} />)}</div></section></div> : error && !user ? <div className={h.error} role="alert"><p>{error}</p><CountButton type="button" onClick={onRetry}>Retry</CountButton></div> : sidebarProjectId && !sidebarProject && !addOpen && !setup ? <div className={h.error} role="alert"><p>Project not found or you do not have access.</p><button type="button" onClick={showProjects}>Back to projects</button></div> : showDomains ? <DomainsView projects={projects} selected={sidebarProject ?? null} onOpen={item => openProject(item, 'domains')} onAll={showDomainsList} onAdd={openCreate} onVerified={onDomainVerified} /> : showDashboard && sidebarProject ? <div className={h.embedded}>{routeSection==='api-keys'?<ApiKeysPage key={sidebarProject.id} project={sidebarProject} configured={collectorState.report?.ai_traffic.crawler_key_configured}/>:routeSection==='apis'||routeSection==='logs'?<DeveloperApis key={sidebarProject.id} project={sidebarProject} state={collectorState} apiOrigin={developerApiOrigin} logs={routeSection==='logs'} start={developerRange!.start} end={developerRange!.end}/>:<DashboardView key={sidebarProject.id} clerkEnabled projectId={sidebarProject.id} mode="embedded" initialTab={routeSection==='installation'?'installation':undefined}/>}</div> : <div className={`${h.columns} ${projects.length ? h.withProjects : ''}`}>
            {(!projects.length || addOpen || setup) && <div className={h.setup}>
              <Empty className={h.welcome}><EmptyHeader><EmptyMedia variant="icon"><Globe aria-hidden="true" /></EmptyMedia><EmptyTitle><h1>{projects.length ? "Add another website" : "No projects yet"}</h1></EmptyTitle><EmptyDescription>{projects.length ? "Create another project to measure a new website." : "Create your first project below, then install the tracker to see your visitors."}</EmptyDescription></EmptyHeader></Empty>
              {!setup && error && <div className={h.error} role="alert">{error}</div>}
              {setup ?? <WebsiteSetupStepper value={1}><section className={h.createWebsitePanel}><h2>Add your website</h2><p>Enter the name and address of the site you want to measure.</p><form onSubmit={onCreate} className={h.form}><label>Project name<input id="home-project-name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="My website" /></label><label>Domain<input required maxLength={2048} value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="app.example.com or https://app.example.com" autoCapitalize="none" /></label><CountButton variant="default" className={h.primary} type="submit" disabled={saving}>{saving ? <><Spinner aria-hidden="true" />Creating…</> : "Create project →"}</CountButton></form></section></WebsiteSetupStepper>}
              <div className={h.setupFooter}><button type="button" onClick={showProjects}>Skip setup</button><p>Zappa is built in the open. Follow along on <a href="https://github.com/AmanSagar0607/Zappa">GitHub</a>.</p></div>
            </div>}
            {projects.length > 0 && !addOpen && !setup && <aside className={h.projects} aria-label="Projects"><div className={h.projectsHead}><h2>Projects <CountBadge count={projects.length} className={h.projectCount} /></h2><CountButton type="button" className={h.addSiteButton} onClick={openCreate}><Plus size={16} aria-hidden="true" />Add site</CountButton></div>{favoriteError && <p className={h.error} role="alert">{favoriteError}</p>}<div className={h.cards}>{orderedProjects.map((item) => { return <motion.div layout="position" transition={{ duration: reduceMotion ? 0 : .28 }} className={h.cardWrap} key={item.id}><div className={h.card} onClick={(event) => { if (!(event.target as HTMLElement).closest("button, a, [role=menuitem]")) toggleProject(item.id); }}><div className={h.cardHead}><ProjectIcon project={item} /><span className={h.cardName}><strong>{item.name}{item.is_favorite && <Star className={h.favoriteStar} aria-label="Favourite project" />}</strong><small>{item.domain} {item.verified === true && <VerifiedBadge />}</small></span><button type="button" id={`project-toggle-${item.id}`} className={h.cardReveal} onClick={() => toggleProject(item.id)} aria-label={(expandedProject === item.id ? "Hide details for " : "Show details for ") + item.name} aria-expanded={expandedProject === item.id} aria-controls={`project-details-${item.id}`}><ChevronDown aria-hidden="true" /></button></div><ProjectTraffic projectId={item.id} onActivity={onActivity} /><div className={h.cardFoot}><ProjectActivity project={item} timestamp={activity[item.id] ?? null} onVerify={() => openProject(item, 'domains')} /><span>{item.retention_days}d retention</span></div><AnimatePresence initial={false}>{expandedProject === item.id && <motion.div id={`project-details-${item.id}`} className={h.revealPanel} initial={{ height: 0, opacity: 0, rotateX: reduceMotion ? 0 : -35 }} animate={{ height: "auto", opacity: 1, rotateX: 0 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduceMotion ? 0 : .28 }}><div className={h.revealContent}><dl><div><dt>Website</dt><dd>{item.domain}</dd></div><div><dt>Domain ownership</dt><dd>{item.verified ? "Verified" : "Verification required"}</dd></div><div><dt>Data retention</dt><dd>{item.retention_days} days</dd></div><div><dt>Last event</dt><dd>{item.last_event_at ? new Date(item.last_event_at).toLocaleString() : "No events yet"}</dd></div></dl><div className={h.revealActions}><CountButton type="button" variant="default" className={h.primary} onClick={() => openProject(item)}>View insights <ChevronRight size={14} aria-hidden="true" /></CountButton><CountButton type="button" onClick={() => toggleProject(item.id)}>Close details</CountButton></div></div></motion.div>}</AnimatePresence></div><DropdownMenu><DropdownMenuTrigger asChild><button className={h.cardMenu} aria-label={`More options for ${item.name}`}><MoreHorizontal /></button></DropdownMenuTrigger><DropdownMenuContent align="end" className={h.projectMenu}><DropdownMenuItem asChild disabled={favoriteBusy !== null} onSelect={(event) => event.preventDefault()}><Toggle className={h.favoriteToggle} disabled={favoriteBusy !== null} pressed={Boolean(item.is_favorite)} onPressedChange={(pressed) => void toggleFavourite(item, pressed)} aria-label={item.is_favorite ? "Remove from favourites" : "Add to favourite"}>{favoriteBusy === item.id ? <Spinner aria-hidden="true" /> : <Star aria-hidden="true" fill={item.is_favorite ? "currentColor" : "none"} />}{item.is_favorite ? "Remove from favourites" : "Add to favourite"}</Toggle></DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onSelect={() => openProject(item)}>Open dashboard</DropdownMenuItem><DropdownMenuItem onSelect={() => openProject(item, "settings")}>Project settings</DropdownMenuItem><DropdownMenuItem onSelect={() => openProject(item, "events")}>Recent activity</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onSelect={() => onDelete(item)}>Delete project</DropdownMenuItem></DropdownMenuContent></DropdownMenu></motion.div>; })}<button type="button" className={h.addWebsiteCard} onClick={openCreate}><span className={h.addWebsiteIcon}><Plus aria-hidden="true" /></span><strong>Add website</strong><span>Create a project for another site</span></button></div></aside>}
          </div>}
        </main>
      </div>
      <ProjectDeleteDialog name={deleteTarget?.name ?? null} busy={deleting} error={error} onCancel={() => onDelete(null)} onConfirm={onConfirmDelete} />
    </div>
  );
}
