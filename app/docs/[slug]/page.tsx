import DocsPage from '../page';

export function generateStaticParams() {
  return ['quickstart', 'nextjs', 'custom-events', 'ai-crawlers', 'collector-api'].map((slug) => ({ slug }));
}

export default function DocsSlugPage() {
  return <DocsPage />;
}
