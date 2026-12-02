import { auth } from '@clerk/nextjs/server';
import { revalidateTag } from 'next/cache';
import type { NextRequest } from 'next/server';

type Context = { params: Promise<{ path?: string[] }> };
const cachedReports = new Set(['summary', 'overview', 'acquisition', 'campaigns', 'pages', 'geography', 'properties']);

async function handle(request: NextRequest, context: Context) {
  const session = await auth();
  if (!session.userId) return Response.json({ detail: 'Sign in required' }, { status: 401 });
  const backend = process.env.BACKEND_URL || (!process.env.VERCEL ? 'http://127.0.0.1:8000' : '');
  if (!backend) return Response.json({ detail: 'Backend is not configured' }, { status: 503 });

  const { path = [] } = await context.params;
  if (path.some((segment) => segment === '.' || segment === '..' || /[/\\]/.test(segment))) {
    return Response.json({ detail: 'Invalid project path' }, { status: 400 });
  }
  // Encode each segment so a request cannot escape the project API namespace.
  const url = new URL(backend);
  url.pathname = `/api/projects${path.length ? `/${path.map(encodeURIComponent).join('/')}` : ''}`;
  url.search = request.nextUrl.search;
  const listTag = `projects:${session.userId}`;
  const projectTag = path[0] ? `project:${session.userId}:${path[0]}` : undefined;
  const cacheable = request.method === 'GET' &&
    (path.length === 0 || (path.length === 2 && cachedReports.has(path[1])));
  const headers = new Headers();
  for (const name of ['cookie', 'content-type', 'accept', 'origin', 'user-agent']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const token = await session.getToken();
  if (!token) return Response.json({ detail: 'Sign in required' }, { status: 401 });
  headers.set('authorization', `Bearer ${token}`);

  try {
    // Credentials are part of Next's fetch cache key; data is never shared across sessions.
    const response = await fetch(url, {
      method: request.method,
      headers,
      ...(request.method !== 'GET' && request.method !== 'HEAD' ? { body: await request.arrayBuffer() } : {}),
      redirect: 'manual',
      signal: AbortSignal.timeout(30_000),
      ...(cacheable
        ? { cache: 'force-cache' as const, next: { revalidate: 30, tags: [projectTag ?? listTag] } }
        : { cache: 'no-store' as const }),
    });

    if (response.ok && request.method !== 'GET' && request.method !== 'HEAD') {
      revalidateTag(listTag, { expire: 0 });
      if (projectTag) revalidateTag(projectTag, { expire: 0 });
    }
    const outgoing = new Headers({ 'Cache-Control': 'private, no-store' });
    for (const name of ['content-type', 'retry-after', 'location', 'content-disposition']) {
      const value = response.headers.get(name);
      if (value) outgoing.set(name, value);
    }
    // Browser/CDN storage stays disabled; only the authenticated server fetch is cached.
    return new Response(response.body, { status: response.status, headers: outgoing });
  } catch {
    return Response.json({ detail: 'Project service unavailable' }, {
      status: 502, headers: { 'Cache-Control': 'private, no-store' },
    });
  }
}

export { handle as GET, handle as HEAD, handle as POST, handle as PATCH, handle as PUT, handle as DELETE };
