export type UploadTotals = { uploads: number; bytes: number; versions: number };
export type UploadDay = { day: string; uploads: number; bytes: number };
export type UploadStatistics = {
  current: UploadTotals;
  previous: UploadTotals;
  series: UploadDay[];
  categories: { id: string; name: string; uploads: number; bytes: number }[];
};
export interface StatisticsService {
  get(
    from: string,
    to: string,
    signal?: AbortSignal,
  ): Promise<UploadStatistics>;
}
