import { clerkConfigured } from '@/lib/clerk-config';
import DocsContent from './DocsContent';

export default function DocsPage() {
  return <DocsContent authEnabled={clerkConfigured} />;
}
