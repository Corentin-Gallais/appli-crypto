import { FastifyInstance } from 'fastify';
import { hasBitcoinCore } from '../config.js';
import { getBlockchainInfo } from '../services/bitcoind.js';
import { getTipHeight, getTipHash, getMempoolInfo } from '../services/blockstream.js';
import { getFees } from '../services/mempool.js';

export async function statsRoutes(app: FastifyInstance) {
  app.get('/v1/stats', async () => {
    // Prefer Bitcoin Core if available; fallback to public APIs.
    if (hasBitcoinCore) {
      const [info, fees] = await Promise.all([getBlockchainInfo(), getFees()]);
      return {
        source: 'bitcoind',
        chain: info.chain,
        height: info.blocks,
        bestblockhash: info.bestblockhash,
        difficulty: info.difficulty,
        mempool: await getMempoolInfo().catch(() => null),
        fees
      };
    } else {
      const [height, hash, mempool, fees] = await Promise.all([
        getTipHeight(),
        getTipHash(),
        getMempoolInfo(),
        getFees()
      ]);
      return {
        source: 'public-apis',
        chain: 'bitcoin',
        height,
        bestblockhash: hash,
        mempool,
        fees
      };
    }
  });
}