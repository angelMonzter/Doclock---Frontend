import { apiRequest } from '@/services/api';
import type { StatisticsService } from '@/types/statistics';

export const statisticsService: StatisticsService = {
  get: (from, to, signal) =>
    apiRequest('/archivos/estadisticas?' + new URLSearchParams({ from, to }), {
      signal,
    }),
};
