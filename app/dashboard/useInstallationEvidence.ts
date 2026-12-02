"use client";
import { useEffect, useState } from 'react';

/** A ready write key or a visited step is not proof that the tracker was installed. */
export function useInstallationEvidence(projectId: string | undefined, enabled: boolean) {
  const [evidence, setEvidence] = useState<{ projectId: string; installed: boolean } | null>(null);
  useEffect(() => {
    if (!enabled || !projectId) return;
    const controller = new AbortController();
    void fetch(`/api/projects/${encodeURIComponent(projectId)}/github-install/status`, { cache: 'no-store', credentials: 'same-origin', signal: controller.signal })
      .then(async response => response.ok ? response.json() : null)
      .then(value => { if (!controller.signal.aborted) setEvidence({ projectId, installed: value?.state === 'installed' }); })
      .catch(() => { /* Disconnected/inaccessible repositories stay unconfirmed. */ });
    return () => controller.abort();
  }, [projectId, enabled]);
  return evidence?.projectId === projectId && evidence?.installed === true;
}
