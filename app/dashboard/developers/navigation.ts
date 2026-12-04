import { Code2, Braces, ScrollText } from 'lucide-react';
export const developerHref = (projectId: string, section = 'apis') => `/dashboard/projects/${encodeURIComponent(projectId)}/developers/${section}`;
export const DEVELOPER_NAV = [
  { id: 'installation', label: 'Installation', icon: Code2 },
  { id: 'apis', label: 'APIs', icon: Braces },
  { id: 'logs', label: 'Logs', icon: ScrollText },
] as const;
export function developerRoute(path: string) {
  const match = path.match(/^\/dashboard\/projects\/([^/]+)\/developers\/(installation|apis|logs)\/?$/);
  return match ? { projectId: decodeURIComponent(match[1]), section: match[2] } : null;
}
