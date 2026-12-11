/**
 * Точка вибору сховища: якщо в .env є ключі Supabase — працюємо з ним,
 * інакше — локальний режим.
 */
import { createClient } from '@supabase/supabase-js';
import { localRepo } from './localRepo';
import type { Repo } from './repo';
import { createSupabaseRepo } from './supabaseRepo';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabase = url && key ? createClient(url, key) : null;
export const repo: Repo = supabase ? createSupabaseRepo(supabase) : localRepo;
export const newId = (): string => crypto.randomUUID();
