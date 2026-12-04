'use client';
import {useEffect,useState,type FormEvent,type ReactNode} from 'react';
import {Dialog as Primitive} from 'radix-ui';
import {X,KeyRound,Code2} from 'lucide-react';
import {Dialog,DialogPortal,DialogOverlay,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import type {ApiKeysState} from './useApiKeys';
import dashboard from '../../dashboard.module.css';
import s from './api-keys.module.css';
export default function ModalFrame({state,title,description,children,footer,onSubmit,dirty=false,busy=false,locked=false,size,returnFocus}:{state:ApiKeysState;title:string;description?:string;children:ReactNode;footer:ReactNode;onSubmit?:(event:FormEvent)=>void;dirty?:boolean;busy?:boolean;locked?:boolean;size?:'details'|'docs';returnFocus?:HTMLElement|null}){
 const[discard,setDiscard]=useState(false);
 useEffect(()=>{state.setGuard(()=>{if(locked||busy)return false;if(dirty){setDiscard(true);return false;}return true;});return()=>state.setGuard(null);},[dirty,busy,locked,state.setGuard]);
 return <Dialog open onOpenChange={open=>{if(!open)state.close();}}><DialogPortal><DialogOverlay className={s.overlay}/><Primitive.Content className={`${dashboard.dashboard} ${s.modal} ${size?s[size]:''}`} onCloseAutoFocus={event=>{event.preventDefault();requestAnimationFrame(()=>{const target=returnFocus?.isConnected?returnFocus:document.querySelector<HTMLElement>('[data-create-api-key]');target?.focus();});}} onEscapeKeyDown={event=>{event.preventDefault();state.close();}} onInteractOutside={event=>{event.preventDefault();state.close();}}><header className={s.modalHeader}><div className={s.tile}>{size==='docs'?<Code2 size={21}/>:<KeyRound size={21}/>}</div><DialogTitle className={s.modalTitle}>{title}</DialogTitle><DialogDescription className={s.modalDescription}>{description||'Project-scoped API credentials.'}</DialogDescription>{!locked&&<button type="button" className={s.close} aria-label="Close dialog" onClick={()=>state.close()} disabled={busy}><X size={18}/></button>}</header><form className={s.form} onSubmit={event=>{event.preventDefault();onSubmit?.(event);}}><div className={s.body}>{discard&&<div className={s.warning} role="alert"><p>Discard changes?</p><button type="button" className={s.button} onClick={()=>setDiscard(false)}>Keep editing</button> <button type="button" className={s.button} onClick={()=>state.close(true)}>Discard changes</button></div>}{children}</div><footer className={s.footer}>{footer}</footer></form></Primitive.Content></DialogPortal></Dialog>;
}
