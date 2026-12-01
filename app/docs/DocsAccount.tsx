'use client';

import Link from 'next/link';
import { UserButton, useUser } from '@clerk/nextjs';
import { ArrowRight, LayoutDashboard } from 'lucide-react';
import s from './docs.module.css';

function SessionAccount({ sidebar }: { sidebar: boolean }) {
  const { isLoaded, isSignedIn, user } = useUser();
  if (!isLoaded) return <span className={s.accountPlaceholder} aria-label="Loading account" />;
  if (!isSignedIn) return sidebar ? <Link href="/sign-in">Log in <ArrowRight size={14} /></Link> : <Link className={s.start} href="/sign-up">Get started <ArrowRight size={14} /></Link>;
  return sidebar ? <div className={s.accountRow}><UserButton /><div><strong>{user.fullName || user.username || 'Personal'}</strong><span>{user.primaryEmailAddress?.emailAddress}</span></div></div> : <Link className={s.start} href="/dashboard/home"><LayoutDashboard size={15} />Dashboard</Link>;
}

export default function DocsAccount({ sidebar = false, authEnabled }: { sidebar?: boolean; authEnabled: boolean }) {
  if (!authEnabled) return sidebar ? <Link href="/dashboard/home">Open dashboard <ArrowRight size={14} /></Link> : <Link className={s.start} href="/sign-up">Get started <ArrowRight size={14} /></Link>;
  return <SessionAccount sidebar={sidebar} />;
}
