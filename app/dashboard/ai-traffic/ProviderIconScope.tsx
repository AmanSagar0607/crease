'use client';
import { createContext, useContext, type ReactNode } from 'react';
const Project = createContext<string | undefined>(undefined);
export const useProviderProject = () => useContext(Project);
export default function ProviderIconScope({ projectId, children }: { projectId?: string; children: ReactNode }) {
  return <Project.Provider value={projectId}>{children}</Project.Provider>;
}
