'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDownRight, ArrowUpRight, Check, Copy, Pin, X } from 'lucide-react';
import { percentChange, type Ranking } from './data';
import s from './ai-traffic.module.css';
import { Sheet, SheetContent, SheetTitle, SheetDescription, SheetHeader, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import AiProviderIcon from './AiProviderIcon';

export function Sparkline({ values, color }: { values: number[]; color: string }) { const max=Math.max(1,...values); const points=values.map((value,i)=>`${i*54/Math.max(1,values.length-1)},${16-value/max*14}`).join(' '); return <svg width="56" height="18" viewBox="0 0 56 18" aria-hidden="true"><polyline points={points} fill="none" stroke={color} strokeWidth="1.5" /></svg>; }
export default function RankedList({ pages, referralMetric, rows, total, grouping, highlighted, pinned, onHighlight, onPin, compare, crawlerView }: { pages: { path: string; count: number }[]; referralMetric: string; rows: Ranking[]; total: number; grouping: 'sources'|'pages'|'vendor'; highlighted: string|null; pinned: string|null; onHighlight:(id:string|null)=>void; onPin:(id:string|null)=>void; compare:boolean; crawlerView?:boolean }) {
  const listRef=useRef<HTMLDivElement>(null); const [copied,setCopied]=useState('');
  useEffect(()=>{ if(!highlighted||!listRef.current)return;const list=listRef.current; const row=Array.from(list.querySelectorAll<HTMLElement>('[data-series]')).find(node=>node.dataset.series===highlighted);if(!row)return;const rowRect=row.getBoundingClientRect(),listRect=list.getBoundingClientRect();if(rowRect.top<listRect.top)list.scrollTop-=listRect.top-rowRect.top;else if(rowRect.bottom>listRect.bottom)list.scrollTop+=rowRect.bottom-listRect.bottom; },[highlighted]);
  const activeAgent = grouping !== 'pages' ? rows.find(row => row.id === pinned) : undefined;
  const returnFocus = useRef<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
const max=Math.max(1,...rows.map(row=>row.count));
  return <><aside className={s.rankingPanel} aria-label={grouping === 'pages' ? 'Top pages' : crawlerView ? 'Top agents' : 'Top referral sources'}><div className={s.rankingHead}><span>{grouping === 'pages' ? 'Top pages' : crawlerView ? 'Top agents' : 'Top sources'}</span><span>Count</span></div><div ref={listRef} className={s.rankingScroll} onKeyDown={event=>{if(event.key==='Escape')onPin(null);}}>
    {rows.length ? rows.map(row=><div className={`${s.rankedItem} ${highlighted===row.id||pinned===row.id?s.rankedActive:''}`} key={row.id} data-series={row.id} data-color-key={row.id} data-color-part="row tint" style={{'--series-color':row.color,'--series-tint':row.style.tint,'--series-border':row.style.border,'--bar-width':`${row.count/max*100}%`} as CSSProperties}>
      <button type="button" className={s.rankedButton} aria-pressed={pinned===row.id} onMouseEnter={()=>onHighlight(row.id)} onMouseLeave={()=>onHighlight(null)} onFocus={()=>onHighlight(row.id)} onBlur={()=>onHighlight(null)} onClick={() => { if (grouping !== 'pages') returnFocus.current = row.id; onPin(pinned === row.id ? null : row.id); }} title={row.label}><span className={s.rankBar} data-color-key={row.id} data-color-part="share bar"/>{grouping!=='pages'&&<AiProviderIcon name={row.id} />}<span className={s.rankLabel}>{row.label}</span>{pinned===row.id&&<Pin size={12}/>}<b>{row.count.toLocaleString()}</b></button>
      {grouping === 'pages' && <div className={s.rankDetail}><span>{total?Math.round(row.count/total*100):0}% of total</span>{compare&&<span className={s.delta}>{row.count>=row.previous?<ArrowUpRight size={12}/>:<ArrowDownRight size={12}/>} {percentChange(row.count,row.previous)}</span>}<span data-color-key={row.id} data-color-part="sparkline"><Sparkline values={row.sparkline} color={row.style.sparkline}/></span>{crawlerView&&<span>{row.verified?'Verified':'Includes unverified requests'}</span>}<small>First in range: {row.first?new Date(row.first).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'—'} · Last: {row.last?new Date(row.last).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'—'}</small>{grouping==='pages'&&<button type="button" className={s.copyPath} onClick={async()=>{try{await navigator.clipboard.writeText(row.label);setCopied(row.id);}catch{setCopied('Could not copy');}}} aria-label={`Copy path ${row.label}`}>{copied===row.id?<Check size={12}/>:<Copy size={12}/>}Copy path</button>}</div>}
    </div>):<div className={s.emptyList}>No sources match this view.</div>}
    </div><div className={s.rankingFooter}>{rows.length} {grouping==='pages'?'pages':'sources'}<span>{pinned?'Selection pinned':'Click for details'}</span></div><span className={s.srOnly} role="status">{copied ? copied==='Could not copy' ? copied : 'Path copied' : ''}</span></aside>
    <Sheet open={Boolean(activeAgent)} onOpenChange={open => { if (!open) onPin(null); }}>
      <SheetContent side="right" showCloseButton={false} className={s.agentSheet}
        onCloseAutoFocus={event => {
          event.preventDefault();
          const row = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-series]') ?? [])
            .find(element => element.dataset.series === returnFocus.current);
          row?.querySelector('button')?.focus({ preventScroll: true });
          returnFocus.current = null;
        }}
        onOpenAutoFocus={event => { event.preventDefault(); closeRef.current?.focus({ preventScroll: true }); }}>
        {activeAgent && <AgentDetails key={activeAgent.id} row={activeAgent} pages={pages}
          metric={crawlerView ? 'Requests' : referralMetric} crawlerView={crawlerView}
          closeRef={closeRef} onClose={() => onPin(null)} />}
      </SheetContent>
    </Sheet>
  </>;
}

function AgentDetails({ row, pages, metric, crawlerView, closeRef, onClose }: {
  row: Ranking;
  pages: { path: string; count: number }[];
  metric: string;
  crawlerView?: boolean;
  closeRef: React.Ref<HTMLButtonElement>;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const filtered = pages.filter(({ path }) => path.toLowerCase().includes(query.trim().toLowerCase()));
  return <aside className={s.rankingPanel} aria-label={`Details for ${row.label}`}>
    <SheetHeader className={s.agentHeading}>
      <AiProviderIcon name={row.id} size={28} />
      <div><SheetTitle>{row.label}</SheetTitle><SheetDescription>Pages in the visible range</SheetDescription></div>
      <button ref={closeRef} type="button" className={s.iconButton} onClick={onClose} aria-label="Close source details"><X size={14} /></button>
    </SheetHeader>
    <input className={s.agentSearch} type="search" aria-label="Filter pages" placeholder="Filter pages" value={query} onChange={event => setQuery(event.target.value)} />
    <ScrollArea type="always" className={s.agentPageScroll}>
      <Table className={s.agentPageTable} aria-label={`Pages visited by ${row.label}`}>
        <TableHeader><TableRow><TableHead>Page</TableHead><TableHead>{metric}</TableHead></TableRow></TableHeader>
        <TableBody>
          {filtered.length ? filtered.map(({ path, count }) => (
            <TableRow key={path}><TableCell><span title={path}>{path}</span></TableCell><TableCell>{count.toLocaleString()}</TableCell></TableRow>
          )) : <TableRow><TableCell colSpan={2}>{query ? 'No matching pages' : 'No page activity in this range'}</TableCell></TableRow>}
        </TableBody>
      </Table>
    </ScrollArea>
    <SheetFooter className={s.agentSheetFooter}>
      {crawlerView && <span>{row.verified ? 'Verified source' : 'Includes unverified requests'}</span>}
      <Button type="button" variant="outline" onClick={onClose}>Close</Button>
    </SheetFooter>
  </aside>;
}
