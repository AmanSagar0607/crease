'use client';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from '@/components/ui/empty';


import Link from 'next/link';
import { Toggle } from '@/components/ui/toggle';
import { Spinner } from '@/components/ui/spinner';
import { Skeleton } from '@/components/ui/skeleton';
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts';
import { now } from 'timezone-date-utils';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { BarChart3, BookOpen, ChevronDown, ChevronRight, FolderOpen, Home, MoreHorizontal, PanelLeft, Plus, Star } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ProjectDeleteDialog } from '@/components/ui/project-delete-dialog';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import ZappaWordmark from '../zappa-wordmark';
import VerifiedBadge from './VerifiedBadge';
import { NAV_GROUPS, PROJECT_ICONS, PROJECT_NAV } from './navigation';
import DashboardView, { type Project } from './DashboardView';
import s from './dashboard.module.css';
import h from './home-dashboard.module.css';

type Props = {
  user: { login: string } | null; projects: Project[]; busy: boolean; error: string; saving: boolean;
  name: string; domain: string; deleting: boolean; deleteTarget: Project | null; dark: boolean;
  onFavourite: (id: string, favorite: boolean) => Promise<void>;
  setName: (value: string) => void; setDomain: (value: string) => void;
  onCreate: (event: FormEvent<HTMLFormElement>) => void; onRetry: () => void; onSignOut: () => void;
  onTheme: () => void; onDelete: (project: Project | null) => void; onConfirmDelete: () => void;
};

type TrafficPoint = { date: string; visitors: number; events: number };
type CardTraffic = { series: TrafficPoint[]; metrics: { visitors: number; events: number }; last_event_at?: string | null };
function ProjectIcon({ project }: { project: Project }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const source = project.favicon_data;
  return <span className={h.cardMark}>
    {source && source !== failedSource
      ? <img src={source} width={28} height={28} alt="" onError={() => setFailedSource(source)} />
      : project.name.slice(0, 1).toUpperCase()}
  </span>;
}

function ProjectActivity({ project, timestamp }: { project: Project; timestamp: string | null }) {
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setClock(Date.now()), 15_000);
    return () => window.clearInterval(interval);
  }, []);
  const age = timestamp ? Math.max(clock, Date.now()) - new Date(timestamp).getTime() : Infinity;
  const receiving = Number.isFinite(age) && age >= -5000 && age < 120_000;
  const lastEvent = project.last_event_at ? new Date(project.last_event_at).getTime() : 0;
  const recent = lastEvent > 0 && clock - lastEvent < 7 * 864e5;
  const status = receiving ? 'live' : project.verified === false ? 'attention' : recent ? 'active' : 'quiet';
  const label = receiving ? 'Receiving events' : project.verified === false ? 'Verification required' : recent ? 'Recent activity' : 'No recent events';
  return <span
    id={`project-status-${project.id}`}
    className={h.statusPill}
    data-status={status}
    title={receiving ? 'Event received in the last 2 minutes. Checked every minute.' : undefined}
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
    const refresh = async () => {
      if (document.hidden || !visible || request) return;
      const controller = new AbortController(); request = controller;
      try {
        const today = now('Asia/Kolkata');
        const end = today.format('YYYY-MM-DD');
        const start = today.clone().subtract(6, 'days').format('YYYY-MM-DD');
        const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/summary?days=7&start=${start}&end=${end}&timezone=Asia%2FKolkata`, { credentials: 'same-origin', signal: controller.signal });
        if (!response.ok) throw new Error('Summary unavailable');
        const payload: CardTraffic = await response.json();
        if (!Array.isArray(payload.series) || !payload.metrics) throw new Error('Invalid summary');
        if (!disposed) { setData(payload); setError(false); onActivity(projectId, payload.last_event_at ?? null); }
      } catch { if (!disposed && !controller.signal.aborted) { setError(true); onActivity(projectId, null); } }
      finally { if (request === controller) { request = null; if (controller.signal.aborted && !disposed && visible && !document.hidden) void refresh(); } }
    };
    const onVisible = () => { if (!document.hidden) void refresh(); };
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) void refresh(); else request?.abort(); }, { rootMargin: '100px' }) : null;
    if (observer && chartRef.current) observer.observe(chartRef.current); else void refresh();
    const interval = window.setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', onVisible);
    return () => { disposed = true; observer?.disconnect(); request?.abort(); window.clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
  }, [projectId, onActivity]);
  const points = data?.series ?? [];
  const max = Math.max(0, ...points.map((point) => point.visitors));
  const description = points.map((point) => `${point.date}: ${point.visitors} visitors`).join(', ');
  return <div ref={chartRef} className={h.trafficChart}>
    <span id={`project-traffic-${projectId}`} className={h.visuallyHidden}>{!data ? (error ? 'Traffic unavailable.' : 'Loading traffic.') : `${data.metrics.visitors} visitors and ${data.metrics.events} events in the last 7 IST calendar days. ${description}. ${error ? 'The latest refresh failed.' : 'Updates every minute while visible.'}`}</span>
    <div className={h.trafficHead}><span>Visitors <small>· last 7 days IST</small></span><span role="status">{error ? 'Update unavailable' : ''}</span></div>
    {!data && !error ? <div className={h.trafficLoading} role="status"><Spinner aria-hidden="true" /><span className="sr-only">Loading traffic…</span><Skeleton className={h.skeletonChart} aria-hidden="true" /></div> : !data ? <div className={h.chartMessage} role="status">Traffic unavailable</div> : points.length === 0 || max === 0 ? <Empty className={h.emptyTraffic}><EmptyHeader><EmptyMedia variant="icon"><BarChart3 aria-hidden="true" /></EmptyMedia><EmptyTitle>No visitors yet</EmptyTitle><EmptyDescription>Visits will appear here once your tracker receives events.</EmptyDescription></EmptyHeader></Empty> : <>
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
    {data && <div className={h.chartTotal}><strong>{data.metrics.visitors.toLocaleString()}</strong> visitors <span>·</span> <strong>{data.metrics.events.toLocaleString()}</strong> events</div>}
  </div>;
}

export default function HomeDashboard({ user, projects, busy, error, saving, name, domain, deleting, deleteTarget, dark, setName, setDomain, onFavourite, onCreate, onRetry, onSignOut, onTheme, onDelete, onConfirmDelete }: Props) {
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
  const [activeSection, setActiveSection] = useState('overview');
  useEffect(() => {
    const syncSection = () => setActiveSection(window.location.hash.slice(1) || 'overview');
    syncSection();
    window.addEventListener('hashchange', syncSection);
    return () => window.removeEventListener('hashchange', syncSection);
  }, []);
  const [expanded, setExpanded] = useState(true);
  const [analyticsExpanded, setAnalyticsExpanded] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [sidebarProjectId, setSidebarProjectId] = useState('');
  useEffect(() => {
    const syncProject = () => {
      setSidebarProjectId(new URLSearchParams(window.location.search).get('projectId') ?? '');
      setActiveSection(window.location.hash.slice(1) || 'overview');
      setAddOpen(false);
    };
    syncProject();
    window.addEventListener('popstate', syncProject);
    return () => window.removeEventListener('popstate', syncProject);
  }, []);
  const current = [...projects].reverse().find((item) => item.verified !== true) ?? projects[projects.length - 1];
  const sidebarProject = projects.find((item) => item.id === sidebarProjectId);
  const needsSetup = Boolean(current && current.verified !== true);
  const createVisible = !projects.length || addOpen;
  const showDashboard = Boolean(sidebarProject && !addOpen);
  const openSection = () => { setAddOpen(false); setDrawer(false); };
  const openProject = (project: Project, section = 'overview') => {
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
  const toggleSidebar = () => { if (mobile) setDrawer((value) => !value); else setCollapsed((value) => !value); };
  const showProjects = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('projectId');
    url.hash = '';
    window.history.pushState(null, '', `${url.pathname}${url.search}`);
    setSidebarProjectId('');
    setActiveSection('overview');
    setAddOpen(false);
    setDrawer(false);
  };
  const projectUrl = (project: Project) => `/dashboard/projects/${encodeURIComponent(project.id)}`;
  const openCreate = () => { setAddOpen(true); setStep(1); setDrawer(false); window.setTimeout(() => document.getElementById('home-project-name')?.focus(), 0); };

  return (
    <div className={`${s.dashboard} ${h.homeDashboard} ${collapsed ? h.isCollapsed : ''}`}>
      <a className={s.skip} href="#home-main">Skip to content</a>
      {drawer && <button className={h.backdrop} aria-label="Close navigation" onClick={() => setDrawer(false)} />}
      <aside id="dashboard-home-sidebar" className={`${h.sidebar} ${drawer ? h.sidebarOpen : ''}`}>
        <div className={h.sidebarHead}><Link href="/" aria-label="Zappa home" className={h.sidebarBrand}><span className={h.brandFull}><ZappaWordmark /></span><span className={h.brandCompact} aria-hidden="true">z</span></Link><DropdownMenu><DropdownMenuTrigger asChild><button type="button" className={h.switcher} title="Switch project"><span>Switch</span> <ChevronDown /></button></DropdownMenuTrigger><DropdownMenuContent align="end">{projects.map((item) => <DropdownMenuItem key={item.id} onSelect={() => openProject(item)}>{item.name}{sidebarProject?.id === item.id ? ' ✓' : ''}</DropdownMenuItem>)}<DropdownMenuItem onSelect={openCreate}>New project</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>
        <nav className={h.nav} aria-label="Main">
          <button type="button" className={!sidebarProject && !addOpen ? h.active : undefined} aria-current={!sidebarProject && !addOpen ? "page" : undefined} aria-label="Home" title="Home" onClick={showProjects}><Home aria-hidden="true" /><span>Home</span></button>
          <button type="button" onClick={() => { if (collapsed && !mobile) { setCollapsed(false); setExpanded(true); } else setExpanded(!expanded); }} aria-label="Projects" title="Projects" aria-expanded={expanded && (!collapsed || mobile)}><FolderOpen aria-hidden="true" /><span>Projects</span><span className={h.projectCount} aria-label={projects.length + " projects"}>{projects.length}</span> <ChevronDown className={h.chevron} /></button>
          {expanded && <div className={h.projectNav}>{projects.map((item) => <a key={item.id} href={`?projectId=${encodeURIComponent(item.id)}#overview`} onClick={(event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); openProject(item); }} aria-current={sidebarProject?.id === item.id ? "page" : undefined} title={item.name}><ProjectIcon project={item} /><span className={h.navProjectName}>{item.name}</span>{item.verified === true && <VerifiedBadge />}</a>)}<button type="button" onClick={openCreate}>+ New project</button></div>}
          {sidebarProject && <p className={h.projectContext}>Project: {sidebarProject.name}</p>}
          <button type="button" className={showDashboard && NAV_GROUPS.some((group) => group.items.some((item) => item.id === activeSection)) ? h.active : undefined} aria-label="Analytics" title={sidebarProject ? 'Analytics' : 'Select a project to view analytics'} aria-expanded={analyticsExpanded && (!collapsed || mobile)} disabled={!sidebarProject} onClick={() => { if (!sidebarProject) return; if (collapsed && !mobile) { setCollapsed(false); setAnalyticsExpanded(true); } else { setAnalyticsExpanded((value) => !value); } if (!showDashboard || !NAV_GROUPS.some((group) => group.items.some((item) => item.id === activeSection))) openProject(sidebarProject); }}><BarChart3 aria-hidden="true" /><span>Analytics</span><ChevronDown className={h.chevron} /></button>
          {analyticsExpanded && sidebarProject && <div className={`${h.navGroup} ${h.analyticsNav}`} aria-label="Analytics sections">{NAV_GROUPS.flatMap((group) => group.items).map(({ id, label, icon: Icon }) => <a key={id} href={`#${id}`} aria-label={label} title={label} aria-current={showDashboard && activeSection === id ? 'page' : undefined} onClick={openSection}><Icon aria-hidden="true" /><span>{label}</span></a>)}</div>}
          <div className={h.navGroup}><p>Project</p>{PROJECT_NAV.map((section) => { const Icon = PROJECT_ICONS[section]; const label = section[0].toUpperCase() + section.slice(1); return sidebarProject ? <a key={section} href={`#${section}`} aria-label={label} title={label} aria-current={showDashboard && activeSection === section ? 'page' : undefined} onClick={openSection}><Icon aria-hidden="true" /><span>{label}</span></a> : <span key={section} className={h.disabled} title="Create a project first"><Icon aria-hidden="true" /><span>{label}</span></span>; })}</div>
          <p>Resources</p><Link href="/docs" aria-label="Docs" title="Docs"><BookOpen aria-hidden="true" /><span>Docs</span></Link>
        </nav>
        <DropdownMenu><DropdownMenuTrigger asChild><button className={h.account} type="button" aria-label="Open account menu"><span className={h.avatar}>{user?.login?.slice(0, 1).toUpperCase() || 'A'}</span><span><strong>Personal</strong><small>{user?.login || 'Account'}</small></span><ChevronDown /></button></DropdownMenuTrigger><DropdownMenuContent align="start" side="top"><DropdownMenuItem asChild><Link href="/account">My account</Link></DropdownMenuItem><DropdownMenuItem onSelect={onTheme}>Use {dark ? 'light' : 'dark'} appearance</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onSelect={onSignOut}>Sign out</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
      </aside>
      <div className={h.workspace}>
        <header className={h.topbar}><div><button className={h.sidebarToggle} type="button" onClick={toggleSidebar} aria-label={mobile ? (drawer ? "Close sidebar" : "Open sidebar") : (collapsed ? "Expand sidebar" : "Collapse sidebar")} aria-controls="dashboard-home-sidebar" aria-expanded={mobile ? drawer : !collapsed}><PanelLeft aria-hidden="true" /></button><Breadcrumb className={h.breadcrumb}><BreadcrumbList className={h.breadcrumbList}><BreadcrumbItem>{showDashboard && sidebarProject ? <BreadcrumbLink href="/dashboard/home" onClick={(event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); showProjects(); }}>Home</BreadcrumbLink> : <BreadcrumbPage>Home</BreadcrumbPage>}</BreadcrumbItem>{showDashboard && sidebarProject && <><BreadcrumbSeparator /><BreadcrumbItem className={h.breadcrumbProject}><BreadcrumbLink href={`?projectId=${encodeURIComponent(sidebarProject.id)}#overview`} title={sidebarProject.name} onClick={(event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); openProject(sidebarProject); }}>{sidebarProject.name}</BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem className={h.breadcrumbCurrent}><BreadcrumbPage>{[...NAV_GROUPS.flatMap((group) => group.items).map((item) => ({ id: item.id, label: item.label })), ...PROJECT_NAV.map((id) => ({ id, label: id[0].toUpperCase() + id.slice(1) }))].find((item) => item.id === activeSection)?.label ?? "Overview"}</BreadcrumbPage></BreadcrumbItem></>}</BreadcrumbList></Breadcrumb></div><div><Link href="/docs"><BookOpen /> Docs</Link><button type="button" className={h.primary} onClick={openCreate}><Plus /> Website</button></div></header>
        <main id="home-main" className={h.main}>
          {busy ? <div className={h.workspaceLoading} aria-busy="true"><div className={h.workspaceSpinner} role="status"><Spinner className={h.largeSpinner} aria-hidden="true" /><span>Loading your workspace…</span></div><div className={h.skeletonGrid} aria-hidden="true">{[0, 1, 2].map((item) => <div className={h.skeletonCard} key={item}><div className={h.skeletonHead}><Skeleton className={h.skeletonIcon} /><Skeleton className={h.skeletonName} /></div><Skeleton className={h.skeletonChart} /><Skeleton className={h.skeletonFooter} /></div>)}</div></div> : error && !user ? <div className={h.error} role="alert"><p>{error}</p><button type="button" onClick={onRetry}>Retry</button></div> : sidebarProjectId && !sidebarProject && !addOpen ? <div className={h.error} role="alert"><p>Project not found or you do not have access.</p><button type="button" onClick={showProjects}>Back to projects</button></div> : showDashboard && sidebarProject ? <div className={h.embedded}><DashboardView key={sidebarProject.id} clerkEnabled projectId={sidebarProject.id} mode="embedded" /></div> : <div className={`${h.columns} ${projects.length ? h.withProjects : ''}`}>
            {(!projects.length || addOpen) && <div className={h.setup}>
              <Empty className={h.welcome}><EmptyHeader><EmptyMedia variant="icon"><FolderOpen aria-hidden="true" /></EmptyMedia><EmptyTitle><h1>{projects.length ? "Add another website" : "No projects yet"}</h1></EmptyTitle><EmptyDescription>{projects.length ? "Create another project to measure a new website." : "Create your first project below, then install the tracker to see your visitors."}</EmptyDescription></EmptyHeader></Empty>
              {error && <div className={h.error} role="alert"><p>{error}</p><button type="button" onClick={onRetry}>Retry</button></div>}
              {projects.length > 0 && needsSetup && <div className={h.stepRow}><span className={h.stepNumber}>✓</span><div><strong>Website added</strong><p>{current.name} · {current.domain}</p></div></div>}
              {(createVisible || !needsSetup) && <section className={h.stepSection}><button className={h.stepButton} type="button" aria-expanded={createVisible && step === 1} aria-controls="create-website" onClick={() => { if (projects.length) setAddOpen(!addOpen); setStep(1); }}><span className={h.stepNumber}>1</span><strong>{projects.length ? 'Add another website' : 'Add your website'}</strong><ChevronDown /></button><div id="create-website" hidden={!createVisible || step !== 1} className={h.stepBody}><p>Add a domain, install the tracker, and events show up here. You can keep every site in one workspace.</p><form onSubmit={onCreate} className={h.form}><label>Project name<input id="home-project-name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="My website" /></label><label>Domain<input required maxLength={2048} value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="app.example.com or https://app.example.com" autoCapitalize="none" /></label><button className={h.primary} type="submit" disabled={saving}>{saving ? <><Spinner aria-hidden="true" />Creating…</> : "Create project →"}</button></form></div></section>}
              <section className={h.stepSection}><button className={h.stepButton} type="button" disabled={!current} aria-expanded={Boolean(current && step === 2)} aria-controls="install-tracker" onClick={() => setStep(step === 2 ? 0 : 2)}><span className={h.stepNumber}>2</span><strong>Install the tracker</strong><ChevronDown /></button><div id="install-tracker" hidden={!current || step !== 2} className={h.stepBody}><div className={h.installOptions}><Link href={current ? `${projectUrl(current)}?onboarding=1` : '/docs'}><strong>Connect GitHub</strong><span>Zappa opens a small pull request you review and merge.</span></Link><Link href="/docs"><strong>Add it yourself</strong><span>Use the npm package or a script tag.</span></Link></div><p>Not sure yet? <Link href="/docs">See the installation docs</Link></p></div></section>
              <section className={h.stepSection}><button className={h.stepButton} type="button" disabled={!current} aria-expanded={Boolean(current && step === 3)} aria-controls="verify-tracking" onClick={() => setStep(step === 3 ? 0 : 3)}><span className={h.stepNumber}>3</span><strong>Verify tracking</strong><ChevronDown /></button><div id="verify-tracking" hidden={!current || step !== 3} className={h.stepBody}><p>{current?.last_event_at ? 'Receiving events' : 'Waiting for the first event…'}</p>{current && <Link href={`${projectUrl(current)}?onboarding=1`}>Open setup guide →</Link>}</div></section>
              <div className={h.setupFooter}><Link href="/dashboard/home">Skip setup</Link><p>Zappa is built in the open. Follow along on <a href="https://github.com/AmanSagar0607/Zappa">GitHub</a>.</p></div>
            </div>}
            {projects.length > 0 && !addOpen && <aside className={h.projects} aria-label="Projects"><div className={h.projectsHead}><h2>Projects <span>{projects.length}</span></h2></div>{favoriteError && <p className={h.error} role="alert">{favoriteError}</p>}<div className={h.cards}>{projects.map((item) => { return <div className={h.cardWrap} key={item.id}><a className={h.card} href={`?projectId=${encodeURIComponent(item.id)}#overview`} onClick={(event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); openProject(item); }} aria-label={`Open ${item.name}`} aria-describedby={`project-traffic-${item.id} project-status-${item.id}`}><div className={h.cardHead}><ProjectIcon project={item} /><span className={h.cardName}><strong>{item.name}{item.is_favorite && <Star className={h.favoriteStar} aria-label="Favourite project" />}</strong><small>{item.domain} {item.verified === true && <VerifiedBadge />}</small></span><ChevronRight /></div><ProjectTraffic projectId={item.id} onActivity={onActivity} /><div className={h.cardFoot}><ProjectActivity project={item} timestamp={activity[item.id] ?? null} /><span>{item.retention_days}d retention</span></div></a><DropdownMenu><DropdownMenuTrigger asChild><button className={h.cardMenu} aria-label={`More options for ${item.name}`}><MoreHorizontal /></button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem asChild disabled={favoriteBusy !== null} onSelect={(event) => event.preventDefault()}><Toggle className={h.favoriteToggle} disabled={favoriteBusy !== null} pressed={Boolean(item.is_favorite)} onPressedChange={(pressed) => void toggleFavourite(item, pressed)} aria-label={item.is_favorite ? "Remove from favourites" : "Add to favourite"}>{favoriteBusy === item.id ? <Spinner aria-hidden="true" /> : <Star aria-hidden="true" fill={item.is_favorite ? "currentColor" : "none"} />}{item.is_favorite ? "Remove from favourites" : "Add to favourite"}</Toggle></DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem onSelect={() => openProject(item)}>Open dashboard</DropdownMenuItem><DropdownMenuItem onSelect={() => openProject(item, "settings")}>Project settings</DropdownMenuItem><DropdownMenuItem onSelect={() => openProject(item, "events")}>Recent activity</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onSelect={() => onDelete(item)}>Delete project</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>; })}<button type="button" className={h.addWebsiteCard} onClick={openCreate}><span className={h.addWebsiteIcon}><Plus aria-hidden="true" /></span><strong>Add website</strong><span>Create a project for another site</span></button></div></aside>}
          </div>}
        </main>
      </div>
      <ProjectDeleteDialog name={deleteTarget?.name ?? null} busy={deleting} error={error} onCancel={() => onDelete(null)} onConfirm={onConfirmDelete} />
    </div>
  );
}
