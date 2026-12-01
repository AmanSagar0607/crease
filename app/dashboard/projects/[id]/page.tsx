import DashboardView from '../../DashboardView';
import { clerkConfigured } from '@/lib/clerk-config';
import { redirect } from 'next/navigation';

export default async function ProjectPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ onboarding?: string }>;
}) {
  const { id } = await params;
  const { onboarding } = await searchParams;
  if (onboarding !== '1') {
    redirect(`/dashboard/home?projectId=${encodeURIComponent(id)}#overview`);
  }
  return <DashboardView projectId={id} clerkEnabled={clerkConfigured} />;
}
