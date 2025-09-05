import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getSimplePrice, getPriceHistory } from '../services/coingecko.js';

export async function priceRoutes(app: FastifyInstance) {
  app.get('/v1/price/history', async (req, reply) => {
    try {
      const qs = z.object({
        id: z.string().default('bitcoin'),
        vs: z.string().default('usd'),
        days: z.coerce.number().min(1).max(90).default(1)
      }).parse((req.query ?? {}) as any);

      return await getPriceHistory(qs.id, qs.vs, qs.days);
    } catch (err: any) {
      const status = err?.status;
      app.log.error({ err }, 'price history error');
      const mapped = status === 401 || status === 403 ? 502 : (status || 500);
      return reply.code(mapped).send({ error: 'upstream_error', message: String(err?.message || err) });
    }
  });

  app.get('/v1/price', async (req, reply) => {
    try {
      const qs = z.object({
        id: z.string().default('bitcoin'),
        vs: z.string().default('usd')
      }).parse((req.query ?? {}) as any);
      const ids = qs.id.split(',').map(s => s.trim()).filter(Boolean);
      const vs = qs.vs.split(',').map(s => s.trim()).filter(Boolean);
      return await getSimplePrice(ids, vs);
    } catch (err: any) {
      app.log.error({ err }, 'price route error');
      return reply.code(err?.status || 500).send({ error: 'upstream_error', message: String(err?.message || err) });
    }
  });
}