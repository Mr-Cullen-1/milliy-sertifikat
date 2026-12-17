import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';

export interface TopicInfo {
  id: number;
  name: string;
  blockId: number;
}

/** Mavzular ma'lumotnomasi (103 ta): raqam -> nomi va bo'lim. */
export async function loadTopics(supabase: SupabaseClient<Database>): Promise<Map<number, TopicInfo>> {
  const { data, error } = await supabase.from('topics').select('id, name_uz, block_id').order('id');
  if (error) throw new Error(`topics: ${error.message}`);
  return new Map((data ?? []).map((t) => [t.id, { id: t.id, name: t.name_uz, blockId: t.block_id }]));
}
