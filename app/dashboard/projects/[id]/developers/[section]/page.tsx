import DashboardView from '../../../../DashboardView';
import { clerkConfigured } from '@/lib/clerk-config';
import { notFound } from 'next/navigation';
export default async function DeveloperPage({params}:{params:Promise<{id:string;section:string}>}) {
  const {id,section}=await params;
  if(!['apis','installation','api-keys','logs'].includes(section))notFound();
  let origin:string|undefined;
  try { origin=new URL(process.env.BACKEND_URL || '').origin; } catch {}
  return <DashboardView clerkEnabled={clerkConfigured} mode="home" developerContext={{projectId:id,section}} developerApiOrigin={origin}/>;
}
