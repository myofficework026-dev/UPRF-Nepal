import type { OfflineSyncItem } from '../types';

export function enqueueMutation(
  queue: OfflineSyncItem[],
  item: Omit<OfflineSyncItem, 'id' | 'queuedAtIso' | 'attempts' | 'status'>
): OfflineSyncItem[] {
  const newItem: OfflineSyncItem = {
    ...item,
    id: `sync-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    queuedAtIso: new Date().toISOString(),
    attempts: 0,
    status: 'pending',
  };
  return [...queue, newItem];
}

export function markQueueSyncing(queue: OfflineSyncItem[]): OfflineSyncItem[] {
  return queue.map((item) =>
    item.status === 'pending' || item.status === 'error'
      ? { ...item, status: 'syncing', attempts: item.attempts + 1 }
      : item
  );
}

export function markItemSynced(
  queue: OfflineSyncItem[],
  syncItemId: string
): OfflineSyncItem[] {
  return queue.filter((item) => item.id !== syncItemId);
}

export function markItemError(
  queue: OfflineSyncItem[],
  syncItemId: string,
  errorMessage: string
): OfflineSyncItem[] {
  return queue.map((item) =>
    item.id === syncItemId
      ? { ...item, status: 'error', errorMessage: errorMessage.slice(0, 180) }
      : item
  );
}

export interface SyncBatchResult {
  remainingQueue: OfflineSyncItem[];
  syncedIds: string[];
  failedIds: string[];
}

export async function processSyncQueue(
  queue: OfflineSyncItem[],
  dispatcher: (item: OfflineSyncItem) => Promise<void>
): Promise<SyncBatchResult> {
  if (queue.length === 0) {
    return { remainingQueue: [], syncedIds: [], failedIds: [] };
  }

  let nextQueue = [...queue];
  const syncedIds: string[] = [];
  const failedIds: string[] = [];

  for (const item of queue) {
    nextQueue = nextQueue.map((q) =>
      q.id === item.id ? { ...q, status: 'syncing', attempts: q.attempts + 1 } : q
    );
    try {
      await dispatcher(item);
      nextQueue = markItemSynced(nextQueue, item.id);
      syncedIds.push(item.id);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync failed';
      nextQueue = markItemError(nextQueue, item.id, msg);
      failedIds.push(item.id);
    }
  }

  return { remainingQueue: nextQueue, syncedIds, failedIds };
}
