'use client';
import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import type { Project } from '../DashboardView';
import type useOverviewReport from '../useOverviewReport';
import { RotateKeyDialog } from '../ai-traffic/CrawlerSetupPanel';
import RequestLogDrawer from '../ai-traffic/RequestLogDrawer';
import ProviderIconScope from '../ai-traffic/ProviderIconScope';
import CopyValue from './CopyValue';
import {developerHref} from './navigation';
import { endpoints, endpointCurl } from './endpoints';
import s from './developers.module.css';
import dashboard from '../dashboard.module.css';

type Props={project:Project;state:ReturnType<typeof useOverviewReport>;apiOrigin?:string;logs?:boolean;start:string;end:string};
export default function DeveloperApis({project,state,apiOrigin,logs=false,start,end}:Props) {
  const router=useRouter();
  const params=useSearchParams();const tab=params.get('tab')==='endpoints'?'endpoints':'keys';
  useEffect(()=>{if(tab==='keys'&&typeof window!=='undefined'&&window.location.pathname.includes('/developers/apis')){const hash=window.location.hash;if(hash!=='#crawler-key'&&hash!=='#project-id')router.replace(developerHref(project.id,'api-keys'));}},[tab,project.id,router]);
  const [generated,setGenerated]=useState(false),[logOpen,setLogOpen]=useState(false),[origin,setOrigin]=useState('');
  useEffect(()=>{setOrigin(window.location.origin);},[]);
  useEffect(()=>setGenerated(false),[project.id]);
  useEffect(()=>{
    const focus=()=>{const id=window.location.hash.slice(1);if(!['crawler-key','project-id'].includes(id))return;const card=document.getElementById(id);if(!card)return;card.scrollIntoView({block:'start',behavior:'auto'});card.querySelector<HTMLElement>('h2')?.focus({preventScroll:true});card.classList.remove(s.flash);requestAnimationFrame(()=>card.classList.add(s.flash));};
    const timer=setTimeout(focus,0);window.addEventListener('hashchange',focus);return()=>{clearTimeout(timer);window.removeEventListener('hashchange',focus);};
  },[tab,state.loading,project.id]);
  const configured=generated||state.report?.ai_traffic.crawler_key_configured;
  const latest=state.report?.ai_traffic.explorer?.collector_latest_at;
  function selectTab(value:string){if(value===tab)return;const url=new URL(window.location.href);url.searchParams.set('tab',value);url.hash='';window.history.pushState(null,'',url);}
  if(logs)return <div className={s.page}><header className={s.header}><h1>Logs</h1><p>Recorded crawler requests for {project.name}. Ingestion failures and API audit logs are not available.</p></header><section className={s.card}><h2>Crawler requests</h2><p>{start} – {end} · UTC</p><button type="button" className={dashboard.btn} onClick={()=>setLogOpen(true)}>Open crawler request log</button><ProviderIconScope projectId={project.id}><RequestLogDrawer open={logOpen} onOpenChange={setLogOpen} projectId={project.id} start={start} end={end}/></ProviderIconScope></section></div>;
  return <div className={s.page}><header className={s.header}><h1>APIs</h1><p>Keys, endpoints and credentials for sending data to and reading data from Zappa.</p></header>
    <Tabs unstyled value={tab} onValueChange={selectTab} activationMode="manual"><TabsList unstyled className={dashboard.countryTabsList} aria-label="API sections"><TabsTrigger unstyled value="keys" className={dashboard.countryTab}>Keys</TabsTrigger><TabsTrigger unstyled value="endpoints" className={dashboard.countryTab}>Endpoints</TabsTrigger></TabsList>
      <TabsContent unstyled value="keys"><section id="project-id" className={s.card}><h2 tabIndex={-1}>Project</h2><dl className={s.grid}><div><dt>Name</dt><dd>{project.name}</dd></div><div><dt>Domain</dt><dd>{project.domain}</dd></div></dl><label>Project ID</label><CopyValue value={project.id} label="project ID"/><p className={s.muted}>Safe to expose in browser code. A project ID alone does not authorize collection.</p></section>
      <section id="crawler-key" className={s.card}><h2 tabIndex={-1}>Crawler collector key</h2>{state.loading&&!state.report?<div role="status" aria-label="Loading crawler key status"><Skeleton className={s.skeleton}/></div>:state.error&&!state.report?<div role="alert"><p>{state.error}</p><button type="button" className={dashboard.btn} onClick={state.retry}>Retry</button></div>:state.report?<><p className={s.status}><span className={s.dot}/>{configured?'Configured':'Not configured'}</p>{latest&&<p>Last crawler request received: {new Date(latest).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>}<p className={s.muted}>Browser tracking cannot see crawlers that don’t run JavaScript. Install the server collector on the website you track.</p><CopyValue value={`ZAPPA_PROJECT_ID=${project.id}`} label="project environment variable"/><CopyValue value="ZAPPA_CRAWLER_KEY=<YOUR_PRIVATE_CRAWLER_KEY>" label="private key environment placeholder"/><p className={s.warning}>Never expose the crawler key with a NEXT_PUBLIC_ prefix. Keep it in the server environment only.</p><ol><li>Install the SDK on the tracked website.<CopyValue value="npm install @aman-sagar06077/zappa-analytics" label="SDK install command"/></li><li>Add a site-side server collector following the <a href="/docs#ai-crawlers">Setup guide</a>. On Next.js/Vercel, keep collection in the server or edge runtime.</li><li>Add the server environment variables above, then redeploy the tracked website.</li></ol><p className={s.muted}>Keep the key already deployed on your website. Generate once; rotate when replacing it.</p><RotateKeyDialog projectId={project.id} configured={!!configured} onGenerated={()=>{setGenerated(true);state.retry();}}/></>:<p>Collector configuration unavailable. <button type="button" onClick={state.retry}>Retry</button></p>}</section></TabsContent>
      <TabsContent unstyled value="endpoints">{[...new Set(endpoints(project.id).map(row=>row.group))].map(group=><section className={s.card} key={group}><h2>{group}</h2>{endpoints(project.id).filter(row=>row.group===group).map(row=>{const base=row.path==='/api/ai-crawlers'?apiOrigin:origin;return <details key={row.path} className={s.endpoint}><summary><span className={s.badge}>{row.method}</span><code>{row.path}</code><span className={s.badge}>{row.auth}</span></summary><p>{row.purpose} {row.serverOnly&&'Server environment only.'}</p>{base?<><CopyValue value={base} label="API base URL"/><CopyValue value={endpointCurl(row,base,project.domain,start,end)} label={`${row.method} ${row.path} cURL example`}/></>:<p>Backend origin unavailable. Follow the collector setup guide for your deployment endpoint.</p>}{row.body&&<><h3>Request example</h3><CopyValue value={JSON.stringify(row.body,null,2)} label="request example"/></>}{row.response&&<><h3>Response shape</h3><CopyValue value={row.response} label="response shape"/></>}<a href={row.docs}>Documentation →</a></details>;})}</section>)}</TabsContent>
    </Tabs>
  </div>;
}
