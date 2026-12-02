import { auth } from '@clerk/nextjs/server';
import { Resolver } from 'node:dns/promises';
import { domainToASCII } from 'node:url';
import type { NextRequest } from 'next/server';
import { identifyDnsProvider, type DnsProviderResult } from '@/lib/dns-providers';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store' };

export async function GET(request: NextRequest, { params }: { params: Promise<{ projectId: string }> }) {
  const session = await auth();
  if (!session.userId) return Response.json({ detail: 'Sign in required' }, { status: 401, headers });
  const backend = process.env.BACKEND_URL || (!process.env.VERCEL ? 'http://127.0.0.1:8000' : '');
  if (!backend) return Response.json({ detail: 'Backend is not configured' }, { status: 503, headers });
  const token = await session.getToken();
  if (!token) return Response.json({ detail: 'Sign in required' }, { status: 401, headers });
  const { projectId } = await params;
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(projectId)) return Response.json({ detail: 'Invalid project' }, { status: 400, headers });

  const resolver = new Resolver({ timeout: 2000, tries: 1 });
  const cancel = () => resolver.cancel();
  request.signal.addEventListener('abort', cancel, { once: true });
  try {
    // Reuse the owner-scoped verification API to obtain the real domain. No arbitrary hostname input.
    const url = new URL(`/api/projects/${encodeURIComponent(projectId)}/verification`, backend);
    const proof = await fetch(url, {
      headers: { authorization: `Bearer ${token}` }, cache: 'no-store', redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(10_000)]),
    });
    if (!proof.ok) return Response.json({ detail: 'Could not load this domain' }, { status: proof.status, headers });
    const value: unknown = await proof.json();
    const dnsName = value && typeof value === 'object' && 'dns_name' in value ? value.dns_name : null;
    const prefix = '_Zappa-verification.';
    if (typeof dnsName !== 'string' || !dnsName.startsWith(prefix)) throw new Error('Invalid domain response');
    const domain = domainToASCII(dnsName.slice(prefix.length).replace(/\.$/, '')).toLowerCase();
    const labels = domain.split('.');
    if (domain.length > 253 || labels.length < 2 || labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) throw new Error('Invalid domain');

    let result: DnsProviderResult = { providerId: null, zone: null, nameservers: [] };
    // A host such as www.example.com usually inherits the parent zone's nameservers.
    for (let offset = 0; offset < Math.min(4, labels.length - 1); offset++) {
      if (request.signal.aborted) throw new Error('Request cancelled');
      const zone = labels.slice(offset).join('.');
      try {
        const nameservers = [...new Set((await resolver.resolveNs(zone)).map(name => name.toLowerCase().replace(/\.$/, '')))];
        if (nameservers.length) {
          result = { providerId: identifyDnsProvider(nameservers), zone, nameservers };
          break;
        }
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code !== 'ENODATA' && code !== 'ENOTFOUND') throw error;
      }
    }
    return Response.json(result, { headers });
  } catch {
    return Response.json({ detail: "We couldn't look up your DNS provider right now. Try again, or choose your provider below." }, { status: 503, headers });
  } finally {
    request.signal.removeEventListener('abort', cancel);
    resolver.cancel();
  }
}
