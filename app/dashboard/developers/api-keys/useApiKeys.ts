'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useSearchParams} from 'next/navigation';
import {parseModal,type KeyRecord,type ModalState} from './data';
export default function useApiKeys(projectId:string){
 const params=useSearchParams();const[rows,setRows]=useState<KeyRecord[]>([]),[total,setTotal]=useState(0),[cursor,setCursor]=useState<string|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[revision,setRevision]=useState(0),[modal,setModal]=useState<ModalState>(()=>parseModal(params)),[notice,setNotice]=useState(''),[highlight,setHighlight]=useState('');
 const guard=useRef<(()=>boolean)|null>(null),pushed=useRef(false);const setGuard=useCallback((fn:(()=>boolean)|null)=>{guard.current=fn;},[]);
 const base=`/api/projects/${encodeURIComponent(projectId)}/api-keys`;
 const request=useCallback(async(path:string,method='GET',body?:unknown)=>{const response=await fetch(base+path,{method,credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,cache:'no-store',signal:method==='GET'?AbortSignal.timeout(15_000):undefined});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:`Request failed (${response.status}).`);return data;},[base]);
 useEffect(()=>{let active=true;setLoading(true);setError('');request('').then(data=>{if(active){setRows(data.keys);setTotal(data.total);setCursor(data.next_cursor);}}).catch(reason=>{if(active)setError(reason.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[request,revision]);
 useEffect(()=>{const wanted=parseModal(params);if(JSON.stringify(wanted)===JSON.stringify(modal))return;if(guard.current&&!guard.current()){const url=new URL(location.href);if(modal){url.searchParams.set('modal',modal.type);if(modal.id)url.searchParams.set('key',modal.id);else url.searchParams.delete('key');}history.pushState(null,'',url);return;}setModal(wanted);},[params,modal]);
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),3500);return()=>clearTimeout(timer);},[notice]);
 useEffect(()=>{if(!highlight)return;const timer=setTimeout(()=>setHighlight(''),1500);return()=>clearTimeout(timer);},[highlight]);
 const open=useCallback((type:NonNullable<ModalState>['type'],id?:string)=>{guard.current=null;const url=new URL(location.href);url.searchParams.set('modal',type);if(id)url.searchParams.set('key',id);else url.searchParams.delete('key');if(modal)history.replaceState(null,'',url);else{history.pushState(null,'',url);pushed.current=true;}setModal({type,id});},[modal]);
 const close=useCallback((force=false)=>{if(!force&&guard.current&&!guard.current())return;guard.current=null;if(pushed.current){pushed.current=false;history.back();}else{const url=new URL(location.href);url.searchParams.delete('modal');url.searchParams.delete('key');history.replaceState(null,'',url);}setModal(null);},[]);
 const upsert=useCallback((row:KeyRecord,message:string)=>{setRows(list=>[row,...list.filter(item=>item.id!==row.id)]);setTotal(value=>rows.some(item=>item.id===row.id)?value:value+1);setHighlight(row.id);setNotice(message);},[rows]);
 async function more(){if(!cursor||loading)return;setLoading(true);try{const data=await request('?cursor='+encodeURIComponent(cursor));setRows(list=>[...list,...data.keys]);setCursor(data.next_cursor);setError('');}catch(reason){setError(reason instanceof Error?reason.message:'Unable to load keys.');}finally{setLoading(false);}}
 return {rows,total,cursor,loading,error,modal,notice,highlight,request,open,close,setGuard,upsert,more,retry:()=>setRevision(value=>value+1)};
}
export type ApiKeysState=ReturnType<typeof useApiKeys>;
