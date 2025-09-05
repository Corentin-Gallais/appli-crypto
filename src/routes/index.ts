import { FastifyInstance } from 'fastify';
import { priceRoutes } from './price.js';

export async function registerRoutes(app: FastifyInstance) {
  app.get('/health', async () => ({ status: 'ok' }));
  await priceRoutes(app);
}