import DashboardView from '../DashboardView';
import { clerkConfigured } from '@/lib/clerk-config';

export default function DashboardHome() {
  return <DashboardView clerkEnabled={clerkConfigured} mode="home" />;
}
