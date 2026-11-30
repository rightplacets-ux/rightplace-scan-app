import { useCallback, useEffect, useState } from 'react';
import type { Receipt } from '@/types';
import { supabase } from '@/lib/supabase';
import {
  fetchLivePettyCash,
  fetchLiveReceipts,
  type PettyCashEntry,
} from '@/services/liveTransactions';

function getErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = error.message;
    if (typeof message === 'string' && message) return message;
  }
  return error instanceof Error ? error.message : String(error);
}

export function useLiveTransactions() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [pettyCash, setPettyCash] = useState<PettyCashEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [receiptResult, pettyCashResult] = await Promise.allSettled([
      fetchLiveReceipts(),
      fetchLivePettyCash(),
    ]);
    const failures: string[] = [];

    if (receiptResult.status === 'fulfilled') {
      setReceipts(receiptResult.value);
    } else {
      const message = getErrorMessage(receiptResult.reason);
      console.error(`Supabase receipts query failed: ${message}`, receiptResult.reason);
      failures.push(`receipts: ${message}`);
    }

    if (pettyCashResult.status === 'fulfilled') {
      setPettyCash(pettyCashResult.value);
    } else {
      const message = getErrorMessage(pettyCashResult.reason);
      console.error(`Supabase petty_cash query failed: ${message}`, pettyCashResult.reason);
      failures.push(`petty_cash: ${message}`);
    }

    setError(failures.length ? failures.join(' · ') : null);
    setLoading(false);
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
          const message = subscriptionError?.message || `Realtime status: ${status}`;
          console.error(`Supabase Realtime subscription failed: ${message}`, subscriptionError);
          setError(`Realtime: ${message}`);
        }
      });

    return () => {
      void client.removeChannel(channel);
    };
  }, [refresh]);

  return { receipts, pettyCash, loading, error, refresh };
}
