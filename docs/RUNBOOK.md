# Runbook

## Common operations

### Restart API

```bash
# Local
npm start

# Docker
docker compose restart ai
```

### Run migrations

```bash
# Development
make migrate
# or
npm run db:migrate

# Production / CI
make migrate-deploy
# or
npm run db:migrate:deploy
```

### Debug failing requests

1. Check logs (JSON if using pino). Each request has `x-request-id`; use it to correlate.
2. Health: `GET /health` (liveness), `GET /ready` (DB connectivity).
3. If 401: validate JWT and `Authorization: Bearer <token>`.
4. If 404 on client/section: confirm resource exists and belongs to the same organization as the authenticated user.

### Environment

Required for AI API:

- `DATABASE_URL`: PostgreSQL connection string.
- `ANTHROPIC_API_KEY`: For orchestration/AI.
- `JWT_SECRET`: For auth (min 32 chars). Omit only if auth is disabled (not recommended).

Optional:

- `CORS_ORIGIN`: Comma-separated origins; default allow all.
- `LOG_LEVEL`: e.g. `debug`, `info` (default), `warn`, `error`.
- `PORT`: Default 3000.

### Rollback

1. Revert code deploy.
2. Migrations: Prisma does not support automatic rollback. Restore DB from backup if a migration must be reverted.
