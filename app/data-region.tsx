'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type Props = {
  hasData: boolean;
  loading: boolean;
  refreshing?: boolean;
  error?: string;
  retry?: () => void;
  skeleton: ReactNode;
  children: ReactNode;
};

export default function DataRegion({ hasData, loading, refreshing, error, retry, skeleton, children }: Props) {
  const [shown, setShown] = useState(false);
  const shownAt = useRef(0);
  const cold = loading && !hasData;

  useEffect(() => {
    if (cold && !shown) {
      const timer = setTimeout(() => {
        shownAt.current = performance.now();
        setShown(true);
      }, 150);
      return () => clearTimeout(timer);
    }
    if (!cold && shown) {
      const timer = setTimeout(() => setShown(false), Math.max(0, 300 - (performance.now() - shownAt.current)));
      return () => clearTimeout(timer);
    }
  }, [cold, shown]);

  return <div aria-busy={cold || shown}>
    {shown ? skeleton : hasData || !loading ? children : null}
    {hasData && refreshing && <span role="status" className="sr-only">Refreshing</span>}
    {!shown && error && <p role="status">{error}{retry && <> <button type="button" onClick={retry}>Retry</button></>}</p>}
  </div>;
}
