/**
 * progress.js — persistence behind an async interface.
 *
 * MVP storage is LocalStorage. Every method returns a Promise so a remote
 * API (e.g. Node + SQLite) can be plugged in later by swapping the
 * `backend` object — quiz.js / sequence.js never change.
 *
 * Note: browsers (Safari especially) may purge LocalStorage for sites left
 * unused for a while, so progress here is convenient, not permanent.
 */

const KEY = "esb-trainer:progress";
export const SCHEMA_VERSION = 1;

const emptyState = () => ({ schemaVersion: SCHEMA_VERSION, modules: {} });

/** LocalStorage backend. Wrapped in try/catch: private mode / blocked storage must not crash the app. */
const localBackend = {
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  async save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  },
};

let backend = localBackend;
let cache = null;

/** Swap in another backend (same {load, save} shape). */
export function useBackend(b) {
  backend = b;
  cache = null;
}

function migrate(state) {
  if (!state || typeof state !== "object") return emptyState();
  // Future migrations: switch on state.schemaVersion here.
  if (state.schemaVersion !== SCHEMA_VERSION) return emptyState();
  if (!state.modules || typeof state.modules !== "object") state.modules = {};
  return state;
}

async function ensure() {
  if (!cache) cache = migrate(await backend.load());
  return cache;
}

/** Get the stored record for a module id (or null). */
export async function getModule(id) {
  const s = await ensure();
  return s.modules[id] ?? null;
}

/** Merge a patch into a module record and persist. */
export async function updateModule(id, patch) {
  const s = await ensure();
  s.modules[id] = { ...(s.modules[id] ?? {}), ...patch, updatedAt: Date.now() };
  await backend.save(s);
  return s.modules[id];
}

/** Append an attempt to a module's history (capped). */
export async function recordAttempt(id, attempt, cap = 50) {
  const s = await ensure();
  const rec = s.modules[id] ?? {};
  const history = [...(rec.history ?? []), { ...attempt, at: Date.now() }].slice(-cap);
  s.modules[id] = { ...rec, history, updatedAt: Date.now() };
  await backend.save(s);
  return s.modules[id];
}

export async function resetModule(id) {
  const s = await ensure();
  delete s.modules[id];
  await backend.save(s);
}

/** Everything, for the catalog's progress pips. */
export async function getAll() {
  return (await ensure()).modules;
}

