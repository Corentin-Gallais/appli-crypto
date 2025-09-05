import { config } from '../config.js';
import { fetchJSON } from '../lib/http.js';
import { cacheGet, cacheSet } from '../lib/cache.js';

export async function getTipHeight(): Promise<number> {
  const key = `blockstream:tip:height`;
  const cached = cacheGet<number>(key);
  if (cached !== undefined) return cached;

  const url = `${config.blockstreamBase}/blocks/tip/height`;
  const data = await fetch(url).then(r => r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`)));
  const height = Number(data);
  cacheSet(key, height, 10000);
  return height;
}

export async function getTipHash(): Promise<string> {
  const key = `blockstream:tip:hash`;
  const cached = cacheGet<string>(key);
  if (cached) return cached;

  const url = `${config.blockstreamBase}/blocks/tip/hash`;
  const data = await fetch(url).then(r => r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`)));
  cacheSet(key, data, 10000);
  return data;
}

export async function getMempoolInfo(): Promise<{count: number; vsize: number}> {
  const key = `blockstream:mempool`;
  const cached = cacheGet<{count: number; vsize: number}>(key);
  if (cached) return cached;

  const url = `${config.blockstreamBase}/mempool`;
  const data = await fetchJSON<{count: number; vsize: number}>(url, { timeoutMs: 6000 });
  cacheSet(key, data, 10000);
  return data;
}