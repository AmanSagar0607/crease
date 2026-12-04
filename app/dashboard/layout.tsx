import DashboardWorkspace from './DashboardWorkspace';
import { clerkConfigured } from '@/lib/clerk-config';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  let apiOrigin: string | undefined;
  try { apiOrigin = new URL(process.env.BACKEND_URL || '').origin; } catch {}
  return <DashboardWorkspace clerkEnabled={clerkConfigured} apiOrigin={apiOrigin}>{children}</DashboardWorkspace>;
}
