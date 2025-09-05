import { config } from '../config.js';
import { fetchJSON } from '../lib/http.js';
import { cacheGet, cacheSet } from '../lib/cache.js';

export type SimplePriceResp = Record<string, Record<string, number>>;

function cgHeaders(): Record<string, string> {
  return config.coingeckoApiKey ? { 'x-cg-demo-api-key': config.coingeckoApiKey } : {};
}

export async function getSimplePrice(ids: string[], vs: string[]): Promise<SimplePriceResp> {
  const idsKey = ids.map(s => s.toLowerCase().trim()).sort().join(',');
  const vsKey = vs.map(s => s.toLowerCase().trim()).sort().join(',');
  const cacheKey = `cg:simple:${idsKey}:${vsKey}`;
  const cached = cacheGet<SimplePriceResp>(cacheKey);
  if (cached) return cached;

  try {
    const url = `${config.coingeckoBase}/simple/price?ids=${encodeURIComponent(idsKey)}&vs_currencies=${encodeURIComponent(vsKey)}`;
    const data = await fetchJSON<SimplePriceResp>(url, { timeoutMs: 9000, retries: 1, headers: cgHeaders() });
    cacheSet(cacheKey, data, 30_000);
    return data;
  } catch (e: any) {
    // Fallback Binance si CoinGecko renvoie 401/403/429 et qu'on peut mapper l'asset/devise
    if (shouldFallback(e)) {
      if (ids.length === 1 && vs.length === 1) {
        const id = ids[0].toLowerCase();
        const fiat = vs[0].toLowerCase();
        const symbol = mapSymbol(id);
        const quote = mapQuote(fiat);
        const price = await binanceSpot(symbol + quote);
        const result: SimplePriceResp = { [id]: { [fiat]: price } };
        cacheSet(cacheKey, result, 20_000);
        return result;
      }
    }
    throw e;
  }
}

export type MarketChart = {
  prices: [number, number][];
  market_caps: [number, number][];
  total_volumes: [number, number][];
};

export async function getPriceHistory(id: string, vs = 'usd', days = 1): Promise<MarketChart> {
  const cleanId = id.toLowerCase().trim();
  const cleanVs = vs.toLowerCase().trim();
  const interval = days <= 1 ? 'minute' : days <= 7 ? 'hourly' : 'daily';

  const cacheKey = `cg:history:${cleanId}:${cleanVs}:${days}:${interval}`;
  const cached = cacheGet<MarketChart>(cacheKey);
  if (cached) return cached;

  try {
    const url =
      `${config.coingeckoBase}/coins/${encodeURIComponent(cleanId)}/market_chart` +
      `?vs_currency=${encodeURIComponent(cleanVs)}&days=${encodeURIComponent(String(days))}&interval=${encodeURIComponent(interval)}`;

    const data = await fetchJSON<MarketChart>(url, { timeoutMs: 10_000, retries: 1, headers: cgHeaders() });
    cacheSet(cacheKey, data, 60_000);
    return data;
  } catch (e: any) {
    if (shouldFallback(e)) {
      // Fallback Binance: BTC/ETH/SOL en USD(USDT)/EUR
      const symbol = mapSymbol(cleanId);
      const quote = mapQuote(cleanVs);
      const kInterval = days <= 1 ? '1m' : days <= 7 ? '1h' : '1d';
      const limit = days <= 1 ? 1440 : days <= 7 ? 168 : Math.min(days, 90);

      const klines = await binanceKlines(symbol + quote, kInterval, limit);
      // Binance kline: [ openTime, open, high, low, close, volume, closeTime, ... ]
      const prices: [number, number][] = klines.map(k => [k[0], parseFloat(k[4])]);

      const data: MarketChart = { prices, market_caps: [], total_volumes: [] };
      cacheSet(cacheKey, data, 60_000);
      return data;
    }
    throw e;
  }
}

/* ============ Helpers ============ */

function shouldFallback(e: any): boolean {
  const s = Number(e?.status || 0);
  return s === 401 || s === 403 || s === 429;
}

function mapSymbol(id: string): 'BTC' | 'ETH' | 'SOL' {
  if (id === 'bitcoin') return 'BTC';
  if (id === 'ethereum') return 'ETH';
  if (id === 'solana') return 'SOL';
  throw new Error(`Unsupported asset for fallback: ${id}`);
}

function mapQuote(vs: string): 'USDT' | 'EUR' {
  if (vs === 'usd') return 'USDT'; // équivalent USD sur Binance
  if (vs === 'eur') return 'EUR';
  throw new Error(`Unsupported quote for fallback: ${vs}`);
}

async function binanceSpot(symbol: string): Promise<number> {
  const data = await fetchJSON<{ price: string }>(
    `https://api.binance.com/api/v3/ticker/price?symbol=${symbol}`,
    { timeoutMs: 6000, retries: 1 }
  );
  return parseFloat(data.price);
}

async function binanceKlines(symbol: string, interval: '1m' | '1h' | '1d', limit: number): Promise<any[][]> {
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  return fetchJSON<any[][]>(url, { timeoutMs: 8000, retries: 1 });
}