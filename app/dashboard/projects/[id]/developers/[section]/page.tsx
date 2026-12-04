import { notFound } from 'next/navigation';
export default async function DeveloperPage({params}:{params:Promise<{id:string;section:string}>}) {
  const {id,section}=await params;
  if(!['apis','installation','api-keys','logs'].includes(section))notFound();
  return null;
}
