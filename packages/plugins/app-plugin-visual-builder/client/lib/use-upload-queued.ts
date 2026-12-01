import { useFileAction } from '../api.js';

/** The files chosen for a record not saved yet, by attachment field; they are uploaded once it is created. */
export type QueuedFiles = Readonly<Record<string, readonly File[]>>;

/** Uploads the queued files to the record just created, one at a time; answers whether every one was stored. */
export function useUploadQueued(
  table: string,
): (id: number, queued: QueuedFiles) => Promise<boolean> {
  const action = useFileAction(table);
  return async (id, queued) => {
    let stored = true;
    for (const [field, files] of Object.entries(queued))
      for (const file of files)
        try {
          await action.mutateAsync({ type: 'upload', id, field, file });
        } catch {
          stored = false;
        }
    return stored;
  };
}
