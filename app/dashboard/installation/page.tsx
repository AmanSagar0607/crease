import { permanentRedirect } from 'next/navigation';
export default async function LegacyInstallation({searchParams}:{searchParams:Promise<{projectId?:string}>}) {
 const {projectId}=await searchParams;
 permanentRedirect(projectId ? `/dashboard/projects/${encodeURIComponent(projectId)}/developers/installation` : '/dashboard/home');
}
