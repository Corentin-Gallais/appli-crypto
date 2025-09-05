import 'dotenv/config';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { registerRoutes } from './routes/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.join(__dirname, '..', 'public');

async function main() {
  const app = Fastify({
    logger: {
      level: config.logLevel,
      transport: process.env.NODE_ENV !== 'production'
        ? { target: 'pino-pretty', options: { translateTime: true } }
        : undefined
    }
  });

  await app.register(fastifyStatic, {
    root: publicDir,
    prefix: '/',
    index: ['index.html'],
    decorateReply: false
  });

  await registerRoutes(app);

  app.setErrorHandler((err, req, reply) => {
    app.log.error({ err, url: req.url, method: req.method }, 'Unhandled error');
    reply.code(500).send({ error: 'internal_error', message: 'Something went wrong' });
  });

  await app.listen({ port: config.port, host: '0.0.0.0' });
}

main();