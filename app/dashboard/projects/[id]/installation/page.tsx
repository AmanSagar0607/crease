import { permanentRedirect } from 'next/navigation';
export default async function LegacyInstallation({params}:{params:Promise<{id:string}>}) {
 const {id}=await params;
 permanentRedirect(`/dashboard/projects/${encodeURIComponent(id)}/developers/installation`);
}
