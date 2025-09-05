# Bitcoin Crypto App (API)

Backend minimal pour récupérer des données Bitcoin via:
- CoinGecko (prix)
- Blockstream (tip, mempool)
- mempool.space (frais recommandés)
- Optionnel: Bitcoin Core JSON-RPC (si tu as un nœud)

## Stack
- Node 20+, TypeScript
- Fastify
- Cache LRU
- Fetch avec retries + timeout

## Démarrage rapide

```bash
# Dev
cp .env.example .env
npm i
npm run dev

# Build+run
npm run build
node dist/server.js

# Docker
docker build -t bitcoin-crypto-app .
docker run -p 3000:3000 --env-file .env bitcoin-crypto-app

# Compose
docker compose up -d --build
```

## Endpoints

- GET /health
- GET /v1/price?vs=usd,eur
- GET /v1/market
- GET /v1/blockchain/tip
- GET /v1/blockchain/mempool
- GET /v1/mempool/fees
- GET /v1/stats
  - Utilise Bitcoin Core si `BITCOIN_RPC_*` configurés, sinon fallback API publiques.

## Exemples

```bash
curl -s http://localhost:3000/health
curl -s "http://localhost:3000/v1/price?vs=usd,eur"
curl -s http://localhost:3000/v1/market
curl -s http://localhost:3000/v1/blockchain/tip
curl -s http://localhost:3000/v1/mempool/fees
curl -s http://localhost:3000/v1/stats
```

## Config Bitcoin Core (optionnel mais recommandé)
Expose JSON-RPC (par ex. via docker ou sur ta machine).

`bitcoin.conf` minimal:
```
server=1
rpcuser=bitcoin
rpcpassword=change_me
rpcallowip=0.0.0.0/0
rpcbind=0.0.0.0
```

`.env`:
```
BITCOIN_RPC_URL=http://localhost:8332
BITCOIN_RPC_USER=bitcoin
BITCOIN_RPC_PASSWORD=change_me
```

## Notes
- Les APIs publiques ont des rate-limits. Le cache LRU réduit la pression (TTL par défaut 30s).
- En prod, préfère Redis pour le cache distribué si tu scales (AOF everysec + RDB hourly si tu es maniaque).
- Tous les logs/commentaires sont en anglais comme demandé, pas de variable FR moisie.

## Roadmap (si tu veux aller plus loin)
- Auth (API key/JWT), rate limit IP, quotas.
- Swagger/OpenAPI.
- WebSocket pour push temps réel (prix, nouveaux blocs).
- Support Lightning (mempool.space, LN nodes).
- Metrics Prometheus + dashboard Grafana.