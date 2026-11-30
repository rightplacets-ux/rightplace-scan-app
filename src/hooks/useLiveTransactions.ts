import { useCallback, useEffect, useState } from 'react';
import type { Receipt } from '@/types';
import { supabase } from '@/lib/supabase';
import {
  fetchLivePettyCash,
  fetchLiveReceipts,
  type PettyCashEntry,
} from '@/services/liveTransactions';

export function useLiveTransactions() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [pettyCash, setPettyCash] = useState<PettyCashEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [nextReceipts, nextPettyCash] = await Promise.all([
        fetchLiveReceipts(),
        fetchLivePettyCash(),
      ]);
      setReceipts(nextReceipts);
      setPettyCash(nextPettyCash);
      setError(null);
    } catch (loadError) {
      console.error('Unable to load live receipt and petty-cash data.', loadError);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load cloud data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setError('Supabase is not configured.');
      setLoading(false);
      return;
    }

    void refresh();
    const channel = client
      .channel(`live-transactions-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'receipts' }, () => {
        void refresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'petty_cash' }, () => {
        void refresh();
      })
      .subscribe((status, subscriptionError) => {
        if (status === 'SUBSCRIBED') {
          void refresh();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.error('Supabase Realtime subscription failed.', subscriptionError);
          setError('Live updates are unavailable. Check the Supabase Realtime publication.');
        }
      });

    return () => {
      void client.removeChannel(channel);
    };
  }, [refresh]);

  return { receipts, pettyCash, loading, error, refresh };
}
