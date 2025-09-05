import { FastifyInstance } from 'fastify';
import { getFees } from '../services/mempool.js';

export async function mempoolRoutes(app: FastifyInstance) {
  app.get('/v1/mempool/fees', async () => {
    return getFees();
  });
}