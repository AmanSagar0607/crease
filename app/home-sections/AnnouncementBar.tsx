'use client';

import { useState } from 'react';
import Link from 'next/link';
import h from '../home.module.css';

export default function AnnouncementBar() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return (
    <aside aria-label="Announcement" className={h.announcement}>
      <Link href="/pricing">Free during early access. See pricing</Link>
      <button type="button" onClick={() => setVisible(false)} aria-label="Dismiss announcement">×</button>
    </aside>
  );
}
