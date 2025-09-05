import { config } from '../config.js';
import { fetchJSON } from '../lib/http.js';
import { cacheGet, cacheSet } from '../lib/cache.js';

export type FeesRecommended = {
  fastestFee: number;
  halfHourFee: number;
  hourFee: number;
  economyFee: number;
  minimumFee: number;
};

export async function getFees(): Promise<FeesRecommended> {
  const key = `mempool:fees`;
  const cached = cacheGet<FeesRecommended>(key);
  if (cached) return cached;

  const url = `${config.mempoolBase}/v1/fees/recommended`;
  const data = await fetchJSON<FeesRecommended>(url, { timeoutMs: 6000 });
  cacheSet(key, data, 10000);
  return data;
}