import type { ReactNode } from 'react';
import s from './section-heading.module.css';

export default function SectionHeading({ children, icon, id }: { children: ReactNode; icon: ReactNode; id?: string }) {
  return <h3 id={id} className={s.heading}><span className={s.tab}>{icon}<span>{children}</span></span></h3>;
}
