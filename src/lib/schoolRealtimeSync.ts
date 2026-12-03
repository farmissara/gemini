import { getSupabaseClient } from './supabase';
import { invalidateSchoolQueryCaches } from '../services/supabase/paginatedQueries';

export type RealtimeSyncTable = 'attendance' | 'leave_requests' | 'grades';

export interface SchoolRealtimeBatch {
  schoolId: string;
  tables: RealtimeSyncTable[];
  eventCount: number;
}

export function subscribeSchoolRealtimeSync(
  schoolId: string,
  onBatch: (batch: SchoolRealtimeBatch) => void,
  debounceMs = 800,
): () => void {
  const client = getSupabaseClient();
  if (!client || !schoolId) {
    return () => undefined;
  }

  const pendingTables = new Set<RealtimeSyncTable>();
  let eventCount = 0;
  let flushTimer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const flush = () => {
    if (disposed || pendingTables.size === 0) return;
    const tables = Array.from(pendingTables);
    const count = eventCount;
    pendingTables.clear();
    eventCount = 0;
    flushTimer = null;
    invalidateSchoolQueryCaches(schoolId);
    onBatch({ schoolId, tables, eventCount: count });
  };

  const queueChange = (table: RealtimeSyncTable) => {
    if (disposed) return;
    pendingTables.add(table);
    eventCount += 1;
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(flush, debounceMs);
  };

  const channel = client
    .channel(`school:${schoolId}:sync`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'attendance', filter: `school_id=eq.${schoolId}` },
      () => queueChange('attendance'),
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'leave_requests', filter: `school_id=eq.${schoolId}` },
      () => queueChange('leave_requests'),
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'grades', filter: `school_id=eq.${schoolId}` },
      () => queueChange('grades'),
    )
    .subscribe();

  return () => {
    disposed = true;
    if (flushTimer) clearTimeout(flushTimer);
    pendingTables.clear();
    void client.removeChannel(channel);
  };
}
