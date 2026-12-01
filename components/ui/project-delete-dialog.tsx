'use client';

import { Spinner } from '@/components/ui/spinner';
import { useRef } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import styles from './project-delete-dialog.module.css';

export function ProjectDeleteDialog({ name, busy, error, onCancel, onConfirm }: {
  name: string | null;
  busy: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <Dialog open={name !== null} onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
      <DialogContent
        className={styles.dialog}
        showCloseButton={false}
        onOpenAutoFocus={(event) => { event.preventDefault(); cancelRef.current?.focus(); }}
      >
        <DialogHeader className={styles.header}>
          <span className={styles.icon} aria-hidden="true"><Trash2 size={24} /></span>
          <DialogTitle className={styles.title}>Delete project?</DialogTitle>
          <DialogDescription className={styles.description}>
            This will permanently delete <strong>{name}</strong> and its analytics data. This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <DialogFooter className={styles.footer}>
          <Button ref={cancelRef} className={styles.cancel} variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button className={styles.delete} variant="destructive" onClick={onConfirm} disabled={busy} aria-busy={busy}>
            {busy ? <><Spinner aria-hidden="true" />Deleting…</> : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
