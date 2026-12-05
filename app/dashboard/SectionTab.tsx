'use client';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import s from './overview-v1.module.css';

export default function SectionTab({ title, expanded, controls, onToggle, width = 'fit', align = 'left', disabled = false, loading = false, actions }: {
  title: string;
  expanded: boolean;
  controls: string;
  onToggle: () => void;
  width?: 'fit' | 'full';
  align?: 'left' | 'center';
  disabled?: boolean;
  loading?: boolean;
  actions?: ReactNode;
}) {
  return <h3 className={s.sectionTabWrapper} data-width={width} data-align={align}>
    <button type="button" className={s.sectionTab} aria-expanded={expanded} aria-controls={controls}
      aria-busy={loading || undefined} disabled={disabled || loading} onClick={onToggle}>
      <span className={loading ? s.sectionTabSkeleton : undefined}>{title}</span>
      <span className={s.sectionTabAction} aria-hidden="true">{actions ?? <ChevronDown size={16} />}</span>
    </button>
  </h3>;
}
