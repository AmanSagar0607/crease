'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { BookOpen, ChevronDown, CreditCard, LogOut, Moon, Plus, Sun, UserRound } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ZappaWordmark from '../zappa-wordmark';
import styles from './dashboard-header.module.css';

// Adapted from REUI c-dropdown-menu-9: real account identity and actions.
export default function DashboardHeader({ login, name: displayName, imageUrl, dark, onTheme, onSignOut, navigation, onHome, onAddWebsite }: {
  login?: string; name?: string; imageUrl?: string; onAddWebsite?: () => void; dark: boolean; onTheme: () => void; onSignOut: () => void;
  navigation?: ReactNode; onHome?: () => void;
}) {
  const name = displayName?.trim() || (login && !login.includes('@') ? login : 'Account');
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const avatar = <Avatar className={styles.avatar} aria-hidden="true"><AvatarImage src={imageUrl} alt="" /><AvatarFallback className={styles.avatarFallback}>{initials}</AvatarFallback></Avatar>;
  return <header className={styles.header}>
    <div className={styles.inner}>
      <Link href="/dashboard/home" aria-label="Zappa home" className={styles.brand} onClick={onHome ? event => { if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); onHome(); } } : undefined}><ZappaWordmark /></Link>
      <div className={styles.actions}>
        {onAddWebsite ? <button type="button" className={styles.addWebsite} onClick={onAddWebsite}><Plus size={14} aria-hidden="true" />Add website</button> : <Link href="/dashboard/home?new=1" className={styles.addWebsite}><Plus size={14} aria-hidden="true" />Add website</Link>}
      <DropdownMenu>
        <DropdownMenuTrigger asChild><button type="button" className={styles.trigger} aria-label={`Open account menu for ${name}`}>{avatar}<span className={styles.name}>{name}</span><ChevronDown size={14} aria-hidden="true" /></button></DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} className="w-64 max-w-[calc(100vw-24px)]">
          <DropdownMenuLabel className={styles.identity}>{avatar}<span><strong>{name}</strong><small>Zappa workspace</small></span></DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem asChild><Link href="/account"><UserRound aria-hidden="true" />Profile</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/account#billing"><CreditCard aria-hidden="true" />Billing</Link></DropdownMenuItem>
          </DropdownMenuGroup>
          {navigation && <><DropdownMenuSeparator /><DropdownMenuGroup>{navigation}</DropdownMenuGroup></>}
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={onTheme}>{dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}Use {dark ? 'light' : 'dark'} appearance</DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/docs"><BookOpen aria-hidden="true" />Documentation</Link></DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={onSignOut}><LogOut aria-hidden="true" />Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      </div>
    </div>
  </header>;
}
