import type { ReactNode } from 'react';
import { cn } from 'cn';
import styles from './annotated-text.module.css';

type Variant = 'wavy' | 'circle' | 'highlight' | 'underline' | 'line' | 'dottedUnderline';

export function AnnotatedText({ children, variant = 'wavy', color }: {
  children: ReactNode;
  variant?: Variant;
  color?: string;
}) {
  return (
    <span className={styles.text}>
      {children}
      <span aria-hidden="true" className={cn(styles.mark, styles[variant], color ?? styles.defaultColor)}>
        {variant === 'wavy' && (
          <svg viewBox="0 0 120 8" preserveAspectRatio="none">
            <path d="M1 5 Q11 0 21 5 T41 5 T61 5 T81 5 T101 5 T119 5" />
          </svg>
        )}
      </span>
    </span>
  );
}
