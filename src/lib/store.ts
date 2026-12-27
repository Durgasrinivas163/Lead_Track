import type { Db } from '../types';
import { seedDb } from './seed';

const DB_KEY = 'leadtrack-v2-demo-db';
const SESSION_KEY = 'leadtrack-v2-demo-session';

/** Demo-mode persistence (localStorage). Only used when Supabase env vars are absent. */
export function loadDemoDb(): Db {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Db>;
      return { ...parsed, meetings: Array.isArray(parsed.meetings) ? parsed.meetings : [] } as Db;
    }
  } catch { /* fall through to seed */ }
  const db = seedDb();
  saveDemoDb(db);
  return db;
}

export function saveDemoDb(db: Db) {
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch { /* storage full/blocked */ }
}

export function resetDemoDb(): Db {
  const db = seedDb();
  saveDemoDb(db);
  return db;
}

export function loadDemoSession(): string | null {
  try { return localStorage.getItem(SESSION_KEY); } catch { return null; }
}

export function saveDemoSession(userId: string | null) {
  try {
    if (userId) localStorage.setItem(SESSION_KEY, userId);
    else localStorage.removeItem(SESSION_KEY);
  } catch { /* ignore */ }
}
