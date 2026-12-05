'use client';
import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from '@/components/ui/sheet';
import { Field, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Plus, X } from 'lucide-react';
import s from './attribution.module.css';

export default function CampaignLinkBuilder({ className }: { className?: string }) {
  const id = useId();
  const [result, setResult] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setResult(''); setMessage(''); setError('');
    const data = new FormData(event.currentTarget);
    try {
      const url = new URL(String(data.get('url') || '').trim());
      if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Enter an HTTPS landing page URL without a username or password.');
      for (const key of ['source', 'medium', 'campaign']) {
        const value = String(data.get(key) || '').trim();
        if (!/^[a-zA-Z0-9][a-zA-Z0-9 _.-]{0,127}$/.test(value)) throw new Error('Use 1–128 letters, numbers, spaces, underscores, periods or hyphens for each campaign field. Start with a letter or number.');
        url.searchParams.set('utm_' + key, value);
      }
      setResult(url.toString());
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Enter a valid landing page URL.'); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(result); setMessage('Campaign link copied.'); }
    catch { setMessage('Could not copy automatically. Select and copy the link below.'); }
  }
  return <Sheet>
    <div className={`${s.campaignTrigger} ${className ?? ''}`}><SheetTrigger asChild><Button type="button" variant="outline" size="sm"><Plus aria-hidden="true" />Create a campaign link</Button></SheetTrigger></div>
    <SheetContent side="right" showCloseButton={false} className={s.campaignSheet}>
    <SheetHeader className={s.campaignHeader}>
      <div className={s.campaignTitleRow}>
        <SheetTitle>Create a campaign link</SheetTitle>
        <SheetClose asChild><Button type="button" variant="ghost" size="sm">Close <X size={16} aria-hidden="true" /></Button></SheetClose>
      </div>
      <SheetDescription>Tag links you share in newsletters, social posts or messages so future visits can carry source information. Use a landing page on your tracked website.</SheetDescription>
    </SheetHeader>
    <ScrollArea className={s.campaignScroll}>
    <div className={s.campaignBody}>
    <form className={s.campaignForm} onSubmit={generate} onChange={() => { setResult(''); setMessage(''); setError(''); }}>
      <FieldGroup>
        <Field orientation="responsive"><FieldLabel htmlFor={id + '-url'}>HTTPS landing page</FieldLabel><Input id={id + '-url'} name="url" type="url" required placeholder="https://your-site.com/" /></Field>
        <Field orientation="responsive"><FieldLabel htmlFor={id + '-source'}>Source</FieldLabel><Input id={id + '-source'} name="source" required maxLength={128} placeholder="newsletter" /></Field>
        <Field orientation="responsive"><FieldLabel htmlFor={id + '-medium'}>Medium</FieldLabel><Input id={id + '-medium'} name="medium" required maxLength={128} placeholder="email" /></Field>
        <Field orientation="responsive"><FieldLabel htmlFor={id + '-campaign'}>Campaign</FieldLabel><Input id={id + '-campaign'} name="campaign" required maxLength={128} placeholder="launch" /></Field>
        <FieldSeparator />
        <div className={s.campaignActions}><Button type="submit" variant="outline">Generate link</Button></div>
      </FieldGroup>
    </form>
    {error && <p role="alert">{error}</p>}
    {result && <div className={s.result}><p><a href={result} target="_blank" rel="noopener noreferrer">{result}</a></p><Button type="button" variant="outline" onClick={() => void copy()}>Copy campaign link</Button><p>First touch attribution may keep an existing visitor’s earlier source. This link does not exclude test traffic.</p></div>}
    {message && <p role="status">{message}</p>}
    </div>
    </ScrollArea>
    </SheetContent>
  </Sheet>;
}
