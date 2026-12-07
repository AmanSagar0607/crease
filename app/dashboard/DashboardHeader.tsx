'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { LogOut, PlusCircle } from 'lucide-react';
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
          <DropdownMenuTrigger asChild><button type="button" className={styles.navButton} onPointerEnter={event => { if (event.pointerType === 'mouse') keepDashboardOpen(); }} onPointerLeave={closeDashboard}>Dashboard</button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className={`w-52 ${styles.submenu}`} onPointerEnter={keepDashboardOpen} onPointerLeave={event => { if (!(event.relatedTarget instanceof Element && event.relatedTarget.closest('[role="menu"]'))) closeDashboard(); }}>{navigation}</DropdownMenuContent>
        </DropdownMenu> : <Link href="/dashboard/home" className={styles.navButton} onClick={homeClick}>Dashboard</Link>}
        <DropdownMenu>
          <DropdownMenuTrigger asChild><button type="button" className={styles.trigger} aria-label={`Open account menu for ${name}`}><Avatar className={styles.avatar} aria-hidden="true"><AvatarImage src={imageUrl} alt="" /><AvatarFallback className={styles.avatarFallback}>{initials}</AvatarFallback></Avatar></button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className={styles.menu}>
            <DropdownMenuLabel className={styles.identity}><strong>{name}</strong></DropdownMenuLabel>
            <DropdownMenuItem asChild className={styles.row}><Link href="/account">Profile settings</Link></DropdownMenuItem>
            {navigation ? <DropdownMenuSub><DropdownMenuSubTrigger className={styles.row}>Dashboard</DropdownMenuSubTrigger><DropdownMenuSubContent className={`w-52 ${styles.submenu}`}>{navigation}</DropdownMenuSubContent></DropdownMenuSub> : <DropdownMenuItem asChild className={styles.row}><Link href="/dashboard/home" onClick={homeClick}>Dashboard</Link></DropdownMenuItem>}
            {onAddWebsite ? <DropdownMenuItem className={styles.row} onSelect={onAddWebsite}>Add website<PlusCircle aria-hidden="true" /></DropdownMenuItem> : <DropdownMenuItem asChild className={styles.row}><Link href="/dashboard/home?new=1">Add website<PlusCircle aria-hidden="true" /></Link></DropdownMenuItem>}
            <DropdownMenuSeparator className={styles.separator} />
            <div className={styles.themeRow}><span>Theme</span><ThemeSwitcher small /></div>
            <DropdownMenuSeparator className={styles.separator} />
            <DropdownMenuItem className={styles.row} onSelect={onSignOut}>Log Out<LogOut aria-hidden="true" /></DropdownMenuItem>
            <DropdownMenuSeparator className={styles.separator} />
            <div className={styles.upgradeWrap}><DropdownMenuItem asChild><Link href="/account#subscription" className={styles.upgrade}>Upgrade to Pro</Link></DropdownMenuItem></div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  </header>;
}
