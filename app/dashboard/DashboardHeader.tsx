'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { LogOut, PlusCircle, UserRound, CreditCard, Settings, LifeBuoy, BookOpen, ChevronDown } from 'lucide-react';
import { DashboardMenuContent } from '@/components/examples/c-dropdown-menu-10';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ThemeSwitcher } from '@/components/ui/theme-switcher';
import ZappaWordmark from '../zappa-wordmark';
import styles from './dashboard-header.module.css';

export default function DashboardHeader({ login, name: displayName, imageUrl, onSignOut, navigation, onHome, onAddWebsite, contentWidth = 736 }: {
  login?: string; name?: string; imageUrl?: string; onAddWebsite?: () => void; dark: boolean; onTheme: () => void; onSignOut: () => void;
  navigation?: ReactNode; onHome?: () => void; contentWidth?: number;
}) {
  const name = displayName?.trim() || (login && !login.includes('@') ? login : 'Account');
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keepDashboardOpen = () => { if (closeTimer.current) clearTimeout(closeTimer.current); setDashboardOpen(true); };
  const closeDashboard = () => { closeTimer.current = setTimeout(() => setDashboardOpen(false), 200); };
  useEffect(() => () => { if (closeTimer.current) clearTimeout(closeTimer.current); }, []);
  const homeClick = onHome ? (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); onHome(); }
  } : undefined;
  return <header className={styles.header}>
    <div className={styles.inner} style={{'--header-content-width': `${contentWidth}px`} as CSSProperties}>
      <Link href="/dashboard/home" aria-label="Zappa home" className={styles.brand} onClick={homeClick}><ZappaWordmark /></Link>
      <div className={styles.actions}>
        <Link href="/docs" className={styles.navButton}>Docs</Link>
        {navigation ? <DropdownMenu open={dashboardOpen} onOpenChange={setDashboardOpen} modal={false}>
          <DropdownMenuTrigger asChild><button type="button" className={styles.navButton} onPointerEnter={event => { if (event.pointerType === 'mouse') keepDashboardOpen(); }} onPointerLeave={closeDashboard}>Dashboard<ChevronDown size={14} aria-hidden="true" className={dashboardOpen ? styles.chevronOpen : undefined} /></button></DropdownMenuTrigger>
          <DashboardMenuContent className={`w-56 ${styles.submenu}`} onPointerEnter={keepDashboardOpen} onPointerLeave={event => { if (!(event.relatedTarget instanceof Element && event.relatedTarget.closest('[role="menu"]'))) closeDashboard(); }}>{navigation}</DashboardMenuContent>
        </DropdownMenu> : <Link href="/dashboard/home" className={styles.navButton} onClick={homeClick}>Dashboard</Link>}
        <DropdownMenu>
          <DropdownMenuTrigger asChild><button type="button" className={styles.trigger} aria-label={`Open account menu for ${name}`}><Avatar className={styles.avatar} aria-hidden="true"><AvatarImage src={imageUrl} alt="" /><AvatarFallback className={styles.avatarFallback}>{initials}</AvatarFallback></Avatar></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className={styles.menu}>
            <DropdownMenuLabel className={styles.identity}><Avatar className={styles.avatar}><AvatarImage src={imageUrl} alt="" /><AvatarFallback>{initials}</AvatarFallback></Avatar><div><strong>{name}</strong><span>Personal account</span></div></DropdownMenuLabel>
            <DropdownMenuSeparator className={styles.separator} />
            <DropdownMenuItem asChild className={styles.row}><Link href="/account"><UserRound aria-hidden="true" />Profile</Link></DropdownMenuItem>
            <DropdownMenuItem asChild className={styles.row}><Link href="/account#subscription"><CreditCard aria-hidden="true" />Billing</Link></DropdownMenuItem>
            <DropdownMenuItem asChild className={styles.row}><Link href="/account"><Settings aria-hidden="true" />Settings</Link></DropdownMenuItem>
            {onAddWebsite ? <DropdownMenuItem className={styles.row} onSelect={onAddWebsite}>Add website<PlusCircle aria-hidden="true" /></DropdownMenuItem> : <DropdownMenuItem asChild className={styles.row}><Link href="/dashboard/home?new=1">Add website<PlusCircle aria-hidden="true" /></Link></DropdownMenuItem>}
            <DropdownMenuSeparator className={styles.separator} />
            <div className={styles.themeRow}><span>Theme</span><ThemeSwitcher small /></div>
            <DropdownMenuSeparator className={styles.separator} />
            <DropdownMenuItem asChild className={styles.row}><a href="https://github.com/AmanSagar0607/crease/issues" target="_blank" rel="noreferrer"><LifeBuoy aria-hidden="true" />Support</a></DropdownMenuItem>
            <DropdownMenuItem asChild className={styles.row}><Link href="/docs"><BookOpen aria-hidden="true" />Documentation</Link></DropdownMenuItem>
            <DropdownMenuSeparator className={styles.separator} />
            <DropdownMenuItem className={`${styles.row} ${styles.logout}`} onSelect={onSignOut}><LogOut aria-hidden="true" />Log out</DropdownMenuItem>
            <DropdownMenuSeparator className={styles.separator} />
            <div className={styles.upgradeWrap}><DropdownMenuItem asChild><Link href="/account#subscription" className={styles.upgrade}>Upgrade to Pro</Link></DropdownMenuItem></div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  </header>;
}
