type Profile = { status?: string; icon?: string | null };
const cache = new Map<string, { expires: number; promise: Promise<string | null> }>();
const queue: (() => void)[] = [];
let active = 0;
function drain() { while (active < 3 && queue.length) queue.shift()?.(); }

/** Owner-scoped lookup; the browser never guesses a provider's domain. */
export function discoverProviderIcon(projectId: string, name: string): Promise<string | null> {
  const key = `${projectId}:${name}`;
  const existing = cache.get(key);
  if (existing && existing.expires > Date.now()) return existing.promise;
  const promise = new Promise<string | null>(resolve => {
    queue.push(() => {
      active++;
      void (async () => {
        try {
          for (let attempt = 0; attempt < 12; attempt++) {
            const response = await fetch(`/api/projects/${encodeURIComponent(projectId)}/crawler-provider?${new URLSearchParams({ name })}`, { credentials: 'same-origin', signal: AbortSignal.timeout(10_000) });
            if (!response.ok) return null;
            const profile = await response.json() as Profile;
            if (profile.status !== 'pending') return profile.icon?.startsWith('data:image/') ? profile.icon : null;
            await new Promise(done => setTimeout(done, 1_500));
          }
          return null;
        } catch { return null; }
      })().then(resolve).finally(() => { active--; drain(); });
    });
    drain();
  });
  cache.set(key, { expires: Date.now() + 300_000, promise });
  if (cache.size > 256) cache.delete(cache.keys().next().value!);
  return promise;
}
