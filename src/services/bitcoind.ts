import { Buffer } from 'node:buffer';
import { config, hasBitcoinCore } from '../config.js';

type RpcRequest = {
  jsonrpc: '2.0';
  id: string;
  method: string;
  params: any[];
};

type RpcResponse<T = any> = {
  result: T | null;
  error: { code: number; message: string } | null;
  id: string;
};

// Exporte le flag pour compatibilité avec "import { hasBitcoinCore } from '../config.js';"
export { hasBitcoinCore };

function assertEnabled() {
  if (!config.bitcoinCore.enabled) {
    const e: any = new Error('Bitcoin Core RPC disabled. Set BITCOIN_RPC_URL, BITCOIN_RPC_USER, BITCOIN_RPC_PASS.');
    e.code = 'BITCOIN_CORE_DISABLED';
    throw e;
  }
}

async function rpcCall<T = any>(method: string, params: any[] = []): Promise<T> {
  assertEnabled();

  const { url, username, password, timeoutMs } = config.bitcoinCore;
  const auth = Buffer.from(`${username}:${password}`).toString('base64');

  const body: RpcRequest = {
    jsonrpc: '2.0',
    id: 'rpc-' + Math.random().toString(36).slice(2),
    method,
    params
  };

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'accept': 'application/json',
        'authorization': `Basic ${auth}`,
        'user-agent': 'appli-crypto/1.0 (+local)'
      },
      body: JSON.stringify(body),
      signal: ctrl.signal
    } as RequestInit);

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Bitcoin RPC HTTP ${res.status} ${res.statusText} - ${text.slice(0, 200)}`);
    }

    const data = await res.json() as RpcResponse<T>;
    if (data.error) {
      const err: any = new Error(`Bitcoin RPC error ${data.error.code}: ${data.error.message}`);
      err.code = data.error.code;
      throw err;
    }
    return data.result as T;
  } finally {
    clearTimeout(t);
  }
}

// Wrappers utiles (si tu veux les appeler)
export async function getBlockCount(): Promise<number> {
  return rpcCall<number>('getblockcount');
}

export async function getBestBlockHash(): Promise<string> {
  return rpcCall<string>('getbestblockhash');
}

export async function getBlockHash(height: number): Promise<string> {
  return rpcCall<string>('getblockhash', [height]);
}

export type BlockchainInfo = {
  chain: string;
  blocks: number;
  headers: number;
  bestblockhash: string;
  difficulty: number;
  mediantime: number;
  verificationprogress: number;
  initialblockdownload: boolean;
  chainwork: string;
  size_on_disk: number;
  pruned: boolean;
  warnings: string;
};

export async function getBlockchainInfo(): Promise<BlockchainInfo> {
  return rpcCall<BlockchainInfo>('getblockchaininfo');
}

export type MempoolInfo = {
  size: number;   // nb de transactions
  bytes: number;
  usage: number;
  total_fee?: number;
  maxmempool?: number;
  mempoolminfee?: number;
  incrementalrelayfee?: number;
  unbroadcastcount?: number;
};

export async function getMempoolInfo(): Promise<MempoolInfo> {
  return rpcCall<MempoolInfo>('getmempoolinfo');
}

export async function getTip(): Promise<{ height: number; hash: string }> {
  const height = await getBlockCount();
  const hash = await getBlockHash(height);
  return { height, hash };
}