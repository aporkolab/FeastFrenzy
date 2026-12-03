# CI and manual deployment

The public demo has been retired. GitHub Actions validates the repository; it does not deploy a public service. The former SSH deployment workflow has been removed.

## Repository automation

The source of truth is [`.github/workflows/ci-cd.yml`](../.github/workflows/ci-cd.yml), which runs on pushes to `main` and `develop`, and pull requests targeting `main`.

| Job | Purpose |
|-----|---------|
| Domain configuration | Check explicit CORS origins and same-host API documentation without database dependencies |
| Code quality | Install dependencies, run lint and dependency audit checks, and attempt the configured SonarCloud scan |
| Backend tests | Run the Jest suite against a MySQL test service and collect coverage |
| Frontend tests | Run the Angular Jest suite and collect coverage |
| Build | Build the applications and upload build artifacts |
| Docker build | Build/publish container images when the workflow's branch conditions and registry permissions allow it |

Read the job conclusions and logs for the particular commit. Some existing steps are configured to continue after errors; a completed workflow is not evidence that a public application is available. Pipeline timings, test totals, capacity and uptime are not guaranteed here.

## Local checks

```bash
# Backend
cd backend
npm ci
npm test -- --forceExit

# Frontend (from the repository root)
cd frontend
npm ci --legacy-peer-deps
npm run test:ci
npm run build:prod
```

Backend integration tests need their configured database. See [the README](../README.md#-testing) for other test commands.

## Deploying your own instance

Use [the server guide](DEPLOY_SERVER.md), or adapt the [Helm chart](../helm/feastfrenzy/README.md) to your own infrastructure. The production frontend uses a relative `/api/v1` URL by default; serve it behind a reverse proxy that routes `/api/` to the backend. Set `FRONTEND_URL` to the actual frontend origin before starting the server Compose stack.

A successful local health check does not verify DNS, TLS or public proxy routing. Check both the backend and your configured hostname after a manual deployment:

```bash
curl --fail http://127.0.0.1:3001/health
curl --fail https://feastfrenzy.example.com/health
```

`feastfrenzy.example.com` is a reserved example, not a deployed service. Replace it with your own hostname.

## Retired infrastructure

Repository cleanup does not stop existing servers, revoke SSH keys or cancel provider billing. Before retiring a self-hosted instance, inventory its containers, routes, certificates and data. Follow the [domain retirement checklist](DOMAIN_RETIREMENT.md) and preserve any shared services and required backups.
