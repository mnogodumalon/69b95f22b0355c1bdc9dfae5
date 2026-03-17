import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Gaestebucheintrag } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [gaestebucheintrag, setGaestebucheintrag] = useState<Gaestebucheintrag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [gaestebucheintragData] = await Promise.all([
        LivingAppsService.getGaestebucheintrag(),
      ]);
      setGaestebucheintrag(gaestebucheintragData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return { gaestebucheintrag, setGaestebucheintrag, loading, error, fetchAll };
}