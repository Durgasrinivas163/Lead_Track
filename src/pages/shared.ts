import type { Db } from '../types';

/** Apply a pure mutation; throws user-facing errors, shows success message. */
export type Mutate = (fn: (db: Db) => Db, successMessage?: string) => void;
