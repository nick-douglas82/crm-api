# CRM API

Node.js API for the CRM, built with Hono, TypeScript, Better Auth, Drizzle ORM and PostgreSQL.

This is the API repository only. The React frontend is maintained in its own repository. The local development workspace coordinates the API, frontend and PostgreSQL containers using Docker Compose from a parent directory outside either application repository.

## API

- Node.js HTTP server: `src/server.ts`
- Hono application: `src/index.ts`
- PostgreSQL connection: `src/db/index.ts`
- Database schema: `src/db/schema.ts`
- Better Auth: `src/modules/auth`

## Environment

The API requires the following environment variables:

- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`
- `FRONTEND_URL`
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `ALLOWED_GITHUB_ACCOUNT`
- `PORT`

## Commands

```bash
npm run dev
npm run typecheck
npm test
npm run lint
npm run db:generate
npm run db:migrate
npm run db:seed
```

The API expects PostgreSQL to be available at the configured `DATABASE_URL`. Container orchestration belongs to the local workspace, not this repository.
