import test from 'node:test';
import assert from 'node:assert/strict';
import { enqueueMutation, processSyncQueue } from './offlineSync';
import type { OfflineSyncItem } from '../types';

test('enqueueMutation and processSyncQueue safely synchronize and retain failures', async () => {
  let queue: OfflineSyncItem[] = [];
  queue = enqueueMutation(queue, {
    opType: 'create',
    collection: 'cases',
    entityId: 'case-1',
    label: 'Register SYNTH-009',
    payload: { id: 'case-1' },
  });
  queue = enqueueMutation(queue, {
    opType: 'create',
    collection: 'transactions',
    entityId: 'tx-99',
    caseId: 'case-1',
    label: 'Add loan record',
    payload: { id: 'tx-99' },
  });

  assert.equal(queue.length, 2);
  assert.equal(queue[0].status, 'pending');

  const result = await processSyncQueue(queue, async (item) => {
    if (item.entityId === 'tx-99') {
      throw new Error('Simulated transient network drop');
    }
  });

  assert.equal(result.syncedIds.length, 1);
  assert.equal(result.failedIds.length, 1);
  assert.equal(result.remainingQueue.length, 1);
  assert.equal(result.remainingQueue[0].status, 'error');
  assert.equal(result.remainingQueue[0].attempts, 1);
});
