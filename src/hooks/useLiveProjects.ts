import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Project } from '@/types';

function projectFromRow(row: { id: string; payload: unknown }): Project | null {
  if (typeof row.payload !== 'object' || row.payload === null || Array.isArray(row.payload)) {
    return null;
  }
  const payload = row.payload as Record<string, unknown>;
  if (typeof payload.name !== 'string' || !payload.name.trim()) return null;
  const status = payload.status === 'completed' || payload.status === 'on-hold'
    ? payload.status
    : 'active';
  return {
    id: row.id,
    name: payload.name,
    nameAr: typeof payload.nameAr === 'string' ? payload.nameAr : '',
    location: typeof payload.location === 'string' ? payload.location : '',
    ...(typeof payload.locationAr === 'string' ? { locationAr: payload.locationAr } : {}),
    status,
    ...(typeof payload.budget === 'number' ? { budget: payload.budget } : {}),
    ...(typeof payload.spent === 'number' ? { spent: payload.spent } : {}),
  };
}

export function useLiveProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.');
      setLoading(false);
      return;
    }
    try {
      const { data, error: queryError } = await supabase
        .from('projects')
        .select('id, payload')
        .order('updated_at', { ascending: false });
      if (queryError) {
        console.error(`Supabase projects query failed: ${queryError.message}`, queryError);
        setError(queryError.message);
      } else {
        const liveProjects = data.flatMap((row) => {
          const project = projectFromRow(row);
          if (!project) {
            console.warn(`Skipping project ${row.id}: its cloud payload has no name.`);
            return [];
          }
          return [project];
        });
        setProjects(liveProjects);
        setError(null);
      }
    } catch (queryError) {
      const message = queryError instanceof Error ? queryError.message : String(queryError);
      console.error(`Supabase projects query failed: ${message}`, queryError);
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      void refresh();
      return;
    }
    void refresh();
    const channel = supabase
      .channel(`live-projects-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => {
        void refresh();
      })
      .subscribe((status, subscriptionError) => {
        if (status === 'SUBSCRIBED') {
          void refresh();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          const message = subscriptionError?.message || `Realtime status: ${status}`;
          console.error(`Supabase projects Realtime subscription failed: ${message}`, subscriptionError);
          setError(`Realtime: ${message}`);
        }
      });
    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [refresh]);

  return { projects, loading, error, refresh };
}
