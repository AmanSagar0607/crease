'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useId, type JSX } from 'react';
import { useTheme } from '@/app/theme-provider';
import styles from './theme-switcher.module.css';

export function ThemeSwitcher({ small = false }: { small?: boolean }): JSX.Element {
  const { theme, setTheme } = useTheme();
  const id = useId();
  return <fieldset className={`${styles.switcher} ${small ? styles.small : ''}`}>
    <legend className="sr-only">Select a display theme</legend>
    {([{ value: 'system', label: 'System', icon: Monitor }, { value: 'light', label: 'Light', icon: Sun }, { value: 'dark', label: 'Dark', icon: Moon }] as const).map(({ value, label, icon: Icon }) => <label key={value} className={styles.option} title={`${label} theme`}>
      <input type="radio" name={`theme-${id}`} value={value} checked={theme === value} onChange={() => setTheme(value)} aria-label={`${label} theme`} />
      <span><Icon aria-hidden="true" /></span>
    </label>)}
  </fieldset>;
}
