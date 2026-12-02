'use client';

import { useState } from 'react';
import type { Project } from './DashboardView';
import h from './home-dashboard.module.css';

export default function ProjectIcon({ project }: { project: Project }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const source = project.favicon_data;
  return <span className={h.cardMark}>
    {source && source !== failedSource
      ? <img src={source} width={28} height={28} alt="" onError={() => setFailedSource(source)} />
      : project.name.slice(0, 1).toUpperCase()}
  </span>;
}

