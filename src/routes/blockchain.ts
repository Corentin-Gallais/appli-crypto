import { FastifyInstance } from 'fastify';
import { getTipHeight, getTipHash, getMempoolInfo } from '../services/blockstream.js';

export async function blockchainRoutes(app: FastifyInstance) {
  app.get('/v1/blockchain/tip', async () => {
    const [height, hash] = await Promise.all([getTipHeight(), getTipHash()]);
    return { height, hash };
  });

  app.get('/v1/blockchain/mempool', async () => {
    return getMempoolInfo();
  });
}