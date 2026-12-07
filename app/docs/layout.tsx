import { docsFont } from './font';
import type { ReactNode } from 'react';
export default function DocsLayout({ children }: { children: ReactNode }) {
  return <div className={docsFont.variable}>{children}</div>;
}
