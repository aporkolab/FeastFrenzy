# Self-hosting FeastFrenzy on a server

The former public demo is retired. This guide describes a manual deployment on your own Linux server; it does not provision a replacement demo. Every `example.com` hostname below is a reserved placeholder that must be replaced with a hostname you control.

## Routing and prerequisites

The [server Compose file](../docker-compose.server.yml) uses:

| Component | Address on the server |
|-----------|-----------------------|
| Frontend container | `127.0.0.1:4280` |
| Backend container | Port `3001` using host networking |
| MySQL | `127.0.0.1:3306` (managed separately from this Compose file) |
| Redis | `127.0.0.1:6379` (managed separately from this Compose file) |

An outer Nginx server terminates HTTPS and proxies the frontend and backend. Production frontend builds use `/api/v1` on the same origin. Keep `/api/`, `/health` and `/api-docs` routed to the backend; route the remaining paths to the frontend.

You need Docker with Compose, Nginx, a configured MySQL database and user, Redis, and a valid TLS certificate for the hostname. GitHub Actions does not perform this deployment for you.

## Configure a destination

Clone the repository to the location you intend to use:

```bash
git clone https://github.com/aporkolab/FeastFrenzy.git
cd FeastFrenzy
cp .env.example .env
```

Edit `.env` for this installation. The relevant server Compose values include:

```dotenv
DB_NAME=feastfrenzy_prod
DB_USER=feastfrenzy
DB_PASSWORD=REPLACE_WITH_A_DATABASE_PASSWORD
JWT_SECRET=REPLACE_WITH_A_LONG_RANDOM_SECRET
FRONTEND_URL=https://feastfrenzy.example.com
```

`FRONTEND_URL` is required. Set it to the real HTTPS origin without a trailing path. Production frontend builds default to the same-origin API path, so changing a hostname does not require embedding that hostname in the frontend bundle. If you deliberately host the API on a different origin, set the frontend Docker build argument `API_URL` and configure CORS accordingly.

Create DNS records for the chosen hostname and obtain its certificate. Copy [the Nginx configuration template](../deploy/nginx-feastfrenzy.conf) into your server's site configuration, replace its example hostname and certificate paths, and verify that the upstream ports match your installation. Validate Nginx configuration before reloading it:

```bash
sudo nginx -t
```

The setup scripts require an explicit `DOMAIN`. Read them before running them: they install or configure software on the server. They are not a prerequisite for the manual Compose commands below.

## Build and start

From the repository root on the server:

```bash
docker compose -f docker-compose.server.yml config --quiet
docker compose -f docker-compose.server.yml build
docker compose -f docker-compose.server.yml up -d
docker compose -f docker-compose.server.yml ps
```

Apply schema migrations for a new installation or a reviewed upgrade:

```bash
docker compose -f docker-compose.server.yml exec backend npm run migrate
```

The demo seeder creates documented test accounts. Run it only for a private demonstration database; do not expose those default credentials on a public installation.

## Verify the installation

Check the backend directly, then the HTTPS route:

```bash
curl --fail http://127.0.0.1:3001/health
curl --fail https://feastfrenzy.example.com/health
```

Open the frontend and verify that login and product requests use your own host's `/api/v1` path. A passing container health check alone does not establish that DNS, TLS and external routing work.

## Updates and troubleshooting

For an update, back up the application database, pull the intended revision, rebuild the images, apply any required migrations and repeat the health checks. Deployment scripts under `deploy/` are manual alternatives; configure their destination and application directory before use.

```bash
docker compose -f docker-compose.server.yml logs --tail=100 backend frontend
docker compose -f docker-compose.server.yml ps
```

- A public 404 with a healthy local backend calls for checking hostname/proxy routing.
- A 502 calls for checking the upstream containers and port mapping.
- Failed API requests after a hostname change call for checking `FRONTEND_URL`, CORS and any previously built frontend's `API_URL`.
- For a TLS failure, inspect the certificate hostname and expiry and the Nginx certificate paths.

Keep database backups, TLS renewal and monitoring configured on your own infrastructure. For retirement, follow [DOMAIN_RETIREMENT.md](DOMAIN_RETIREMENT.md); do not remove shared MySQL/Redis services or their data just because this application is being stopped.
