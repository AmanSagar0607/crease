'use client';

import { useAuth } from '@clerk/nextjs';
import { SWRConfig } from 'swr';
import type { ReactNode } from 'react';

const config = { provider: () => new Map(), dedupingInterval: 15_000, errorRetryCount: 1, revalidateOnFocus: false };

export default function AuthDataCache({ children }: { children: ReactNode }) {
  const { userId, orgId, sessionId } = useAuth();
  return <SWRConfig key={JSON.stringify([userId, orgId, sessionId])} value={config}>{children}</SWRConfig>;
}
