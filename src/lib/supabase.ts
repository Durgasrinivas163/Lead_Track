import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Db } from '../types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Supabase mode only when both env vars are set; otherwise clearly-labeled demo mode.
 *  Only the anon/publishable key is ever used in the browser — never service_role. */
export const supabaseConfigured = Boolean(url && anonKey);
export const supabase: SupabaseClient | null = supabaseConfigured ? createClient(url!, anonKey!) : null;

const TABLES: { key: keyof Db; table: string }[] = [
  { key: 'profiles', table: 'profiles' },
  { key: 'stages', table: 'stages' },
  { key: 'products', table: 'products' },
  { key: 'sources', table: 'lead_sources' },
  { key: 'leads', table: 'leads' },
  { key: 'history', table: 'lead_stage_history' },
  { key: 'activities', table: 'lead_activities' },
  { key: 'targets', table: 'monthly_targets' },
];

const toSnake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

function toRow(table: string, obj: Record<string, unknown>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === 'password') continue; // passwords live in Supabase Auth only
    if (table === 'stages' && k === 'order') row.sort_order = v;
    else if (table === 'monthly_targets' && k === 'month') row.target_month = v;
    else row[toSnake(k)] = v;
  }
  return row;
}

function fromRow(table: string, row: Record<string, unknown>): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    if (table === 'stages' && k === 'sort_order') obj.order = v;
    else if (table === 'monthly_targets' && k === 'target_month') obj.month = v;
    else obj[toCamel(k)] = v;
  }
  return obj;
}

/** Load everything RLS lets this user see. Out-of-scope rows never reach the browser. */
export async function loadFromSupabase(): Promise<Db> {
  if (!supabase) throw new Error('Supabase is not configured');
  const db = {} as Record<string, unknown[]>;
  for (const { key, table } of TABLES) {
    const { data, error } = await supabase.from(table).select('*');
    if (error) throw new Error(`${table}: ${error.message}`);
    db[key] = (data ?? []).map((r) => fromRow(table, r as Record<string, unknown>));
  }
  return db as unknown as Db;
}

/** Upsert changed rows, delete removed rows. RLS is the gatekeeper: an out-of-scope
 *  write is rejected by Postgres and surfaced via onError. */
export async function syncToSupabase(prev: Db, next: Db, onError: (msg: string) => void): Promise<void> {
  if (!supabase) return;
  for (const { key, table } of TABLES) {
    const prevRows = prev[key] as unknown as Record<string, unknown>[];
    const nextRows = next[key] as unknown as Record<string, unknown>[];
    const prevById = new Map(prevRows.map((r) => [r.id as string, JSON.stringify(r)]));
    const changed = nextRows.filter((r) => prevById.get(r.id as string) !== JSON.stringify(r));
    if (changed.length) {
      const { error } = await supabase.from(table).upsert(changed.map((r) => toRow(table, r)));
      if (error) onError(`${table}: ${error.message}`);
    }
    const nextIds = new Set(nextRows.map((r) => r.id as string));
    const removed = prevRows.filter((r) => !nextIds.has(r.id as string)).map((r) => r.id as string);
    if (removed.length) {
      const { error } = await supabase.from(table).delete().in('id', removed);
      if (error) onError(`${table}: ${error.message}`);
    }
  }
}
