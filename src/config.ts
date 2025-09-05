export type BitcoinCoreConfig = {
  enabled: boolean;
  url: string;          // ex: http://127.0.0.1:8332
  username: string;
  password: string;
  timeoutMs: number;
};

const BITCOIN_RPC_URL = process.env.BITCOIN_RPC_URL || '';
const BITCOIN_RPC_USER = process.env.BITCOIN_RPC_USER || '';
const BITCOIN_RPC_PASS = process.env.BITCOIN_RPC_PASS || '';
const BITCOIN_ENABLED =
  !!BITCOIN_RPC_URL && !!BITCOIN_RPC_USER && !!BITCOIN_RPC_PASS;

export const config = {
  port: Number(process.env.PORT || 3000),
  logLevel: process.env.LOG_LEVEL || 'info',

  // CoinGecko
  coingeckoBase: process.env.COINGECKO_BASE || 'https://api.coingecko.com/api/v3',
  // Clé optionnelle pour éviter 403/429
  coingeckoApiKey: process.env.COINGECKO_API_KEY || process.env.X_CG_DEMO_API_KEY || '',

  // Defaults si d’autres morceaux de code les lisent encore
  mempoolBase: process.env.MEMPOOL_BASE || 'https://mempool.space/api',
  blockstreamBase: process.env.BLOCKSTREAM_BASE || 'https://blockstream.info/api',

  // Bitcoin Core RPC
  bitcoinCore: {
    enabled: BITCOIN_ENABLED,
    url: BITCOIN_RPC_URL,
    username: BITCOIN_RPC_USER,
    password: BITCOIN_RPC_PASS,
    timeoutMs: Number(process.env.BITCOIN_RPC_TIMEOUT_MS || 8000)
  } as BitcoinCoreConfig,
};

export const hasBitcoinCore = config.bitcoinCore.enabled;