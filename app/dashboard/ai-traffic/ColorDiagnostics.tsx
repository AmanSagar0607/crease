'use client';
import { useEffect, useState, type RefObject } from 'react';
import { resolveSeriesStyle, migrateSeriesPreferences, type StyleContext } from './series-theme';
import type { ViewState } from './data';
type Measurement = {part:string;value:string;expected:string;opacity:string;mismatch:boolean};
export default function ColorDiagnostics({rootRef,series,grouping,preferences}:{rootRef:RefObject<HTMLElement|null>;series:{id:string;color:string;key:string;vendorId?:string|null}[];grouping:ViewState['grouping'];preferences?:StyleContext}) {
  const [rows,setRows]=useState<{seriesKey:string;actual:Measurement[];[key:string]:unknown}[]>([]);
  useEffect(()=>{
    if(new URLSearchParams(window.location.search).get('debugColors')!=='1')return;
    const read=()=>{
      const root=rootRef.current;if(!root)return;
      const mode=document.documentElement.classList.contains('dark')?'dark':'light';
      const nodes=Array.from(document.querySelectorAll<HTMLElement>('[data-color-key]'));
      setRows(series.map(row=>{
        const resolved=resolveSeriesStyle(row.id,{...migrateSeriesPreferences(preferences),vendorId:row.vendorId||undefined,mode,groupBy:grouping==='sources'?'bot':grouping});
        const probe=document.createElement('span');root.append(probe);
        const computed=(value:string,property:'color'|'backgroundColor'='color')=>{probe.style[property]=value;return getComputedStyle(probe)[property];};
        const expected=computed(row.color),actual:Measurement[]=[];
        const add=(part:string,node:Element,property:'stroke'|'fill'|'backgroundColor'|'borderLeftColor'|'accentColor',target=expected)=>{
          const style=getComputedStyle(node),value=style[property];actual.push({part,value,expected:target,opacity:style.opacity,mismatch:value!==target});
        };
        for(const node of nodes.filter(node=>node.dataset.colorKey===row.id)) {
          const part=node.dataset.colorPart;
          if(part==='sparkline'){const svg=node.querySelector('polyline');if(svg)add(part,svg,'stroke');}
          else if(part==='filter row')add(part,node,'accentColor');
          else if(part==='row tint'){
            const selected=node.querySelector('[aria-pressed="true"]')||getComputedStyle(node).borderLeftColor===expected;
            add(part,node,'backgroundColor',selected?computed(`color-mix(in srgb, ${row.color} 10%, var(--ai-paper))`,'backgroundColor'):'rgba(0, 0, 0, 0)');
            if(selected)add('left selection bar',node,'borderLeftColor');
          } else if(part==='summary chip')add(part,node,'backgroundColor',computed(`color-mix(in srgb, ${row.color} 12%, var(--ai-paper))`,'backgroundColor'));
          else if(part)add(part,node,'backgroundColor');
        }
        const line=root.querySelector(`.ai-series-${row.key} .recharts-line-curve`);if(line)add('chart line',line,'stroke');
        const dot=root.querySelector(`.ai-hover-${row.key}`);if(dot)add('hover dot',dot,'fill');
        probe.remove();
        const absent=['area gradient stops (not rendered by line chart)','hover dot','tooltip chip','summary chip','filter row','left selection bar'].filter(part=>!actual.some(item=>item.part===part));
        return {...resolved,mode,groupBy:grouping==='sources'?'bot':grouping,expected,actual,absent};
      }));
    };
    read();const timer=setInterval(read,500);return()=>clearInterval(timer);
  },[series,grouping,preferences,rootRef]);
  if(!rows.length)return null;
  return <details><summary>Series color diagnostics</summary>{rows.map(row=><pre key={row.seriesKey} style={{color:row.actual.some(item=>item.mismatch)?'red':'inherit',fontSize:10,whiteSpace:'pre-wrap'}}>{JSON.stringify(row,null,2)}</pre>)}</details>;
}
