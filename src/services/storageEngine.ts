import { SYNTHETIC_INITIAL_STATE } from '../data/syntheticSeed';
import type { AppStateSnapshot } from '../types';

const STORAGE_KEY = 'uprf_vrms_offline_state_v2';

export function loadLocalState(): AppStateSnapshot {
  if (typeof window === 'undefined') {
    return structuredClone(SYNTHETIC_INITIAL_STATE);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return structuredClone(SYNTHETIC_INITIAL_STATE);
    }
    const parsed = JSON.parse(raw) as Partial<AppStateSnapshot>;
    return {
      cases: Array.isArray(parsed.cases) ? parsed.cases : SYNTHETIC_INITIAL_STATE.cases,
      lenders: Array.isArray(parsed.lenders) ? parsed.lenders : SYNTHETIC_INITIAL_STATE.lenders,
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : SYNTHETIC_INITIAL_STATE.transactions,
      collaterals: Array.isArray(parsed.collaterals)
        ? parsed.collaterals
        : SYNTHETIC_INITIAL_STATE.collaterals,
      documents: Array.isArray(parsed.documents)
        ? parsed.documents
        : SYNTHETIC_INITIAL_STATE.documents,
      investigations: Array.isArray(parsed.investigations)
        ? parsed.investigations
        : SYNTHETIC_INITIAL_STATE.investigations,
      staffUsers: Array.isArray(parsed.staffUsers) ? parsed.staffUsers : [],
      staffInvites: Array.isArray(parsed.staffInvites) ? parsed.staffInvites : [],
      auditLogs: Array.isArray(parsed.auditLogs)
        ? parsed.auditLogs
        : SYNTHETIC_INITIAL_STATE.auditLogs,
      syncQueue: Array.isArray(parsed.syncQueue) ? parsed.syncQueue : [],
    };
  } catch {
    return structuredClone(SYNTHETIC_INITIAL_STATE);
  }
}

export function saveLocalState(state: AppStateSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Handle storage quota safely without crashing active session
  }
}

export function resetLocalStateToSynthetic(): AppStateSnapshot {
  const fresh = structuredClone(SYNTHETIC_INITIAL_STATE);
  saveLocalState(fresh);
  return fresh;
}
