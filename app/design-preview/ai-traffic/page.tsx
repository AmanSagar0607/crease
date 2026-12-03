import { notFound } from 'next/navigation';
import AiTrafficPreview from './preview';

export default function Page(){if(process.env.NODE_ENV==='production')notFound();return <AiTrafficPreview/>;}
