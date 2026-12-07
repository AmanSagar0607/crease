import { notFound } from 'next/navigation';
import { ChartSkeleton, ProjectCardSkeleton, ReportSkeleton } from '../../dashboard/loading-ui';
import dashboard from '../../dashboard/dashboard.module.css';
export default async function LoadingPreview({searchParams}:{searchParams:Promise<{section?:string}>}) {
 if(process.env.NODE_ENV==='production')notFound();
 const {section='projects'}=await searchParams;
 return <main className={dashboard.dashboard} style={{display:'block',padding:'32px 16px',minHeight:'100vh'}}><div style={{maxWidth:896,margin:'0 auto'}}><h1 style={{fontSize:16,marginBottom:24}}>Loading preview</h1>{section==='projects'?<div style={{maxWidth:736,margin:'0 auto',display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,300px),1fr))',gap:16}}>{[0,1,2,3].map(i=><ProjectCardSkeleton key={i}/>)}</div>:section==='chart'?<ChartSkeleton/>:<ReportSkeleton section={section}/>}</div></main>;
}
