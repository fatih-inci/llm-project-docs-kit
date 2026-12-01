Refers to: [ARCHITECTURE](ARCHITECTURE.md), [API](API.md), [ERD](ERD.md).

# Runbook

Needs Node.js (ES modules, top-level await) and PostgreSQL. The server creates its tables
at startup. The repo has no start script, Dockerfile or deploy config; the commands below
use plain `node` and Docker.

## Run locally

```sh
# 1. PostgreSQL
docker run -d --name idem-db -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16

# 2. Dependencies
npm install

# 3. Server on http://localhost:3000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres node server.mjs
```

Open http://localhost:3000 and click Pay.

## Run the concurrency test

`test.sh` calls `http://idem-api:3000`, so run it on a Docker network where the server is
named `idem-api`:

```sh
docker network create idem
docker run -d --name idem-db --network idem -e POSTGRES_PASSWORD=postgres postgres:16
docker run -d --name idem-api --network idem -v "$PWD":/app -w /app \
  -e DATABASE_URL=postgres://postgres:postgres@idem-db:5432/postgres \
  node:24 sh -c "npm install && node server.mjs"
docker run --rm --network idem -v "$PWD":/app -w /app curlimages/curl sh test.sh
```

Expected: one `201`, four `200`, all with the same `"id"`, then `{"error":"key reused with a different body"} 422`.
The key in `test.sh` is fixed, so a second run against the same database prints five `200` lines.

## Deploy

No target is defined in the repo. On a host with Node and access to PostgreSQL:

```sh
git fetch origin && git checkout <commit>
npm install --omit=dev
DATABASE_URL=postgres://USER:PASS@HOST:5432/DB nohup node server.mjs > server.log 2>&1 &
```

The port is fixed at 3000; put a reverse proxy in front for TLS.

## Roll back

```sh
git log --oneline -5                 # find the last good commit
git checkout <good-commit>
pkill -f "node server.mjs"
DATABASE_URL=postgres://USER:PASS@HOST:5432/DB nohup node server.mjs > server.log 2>&1 &
```

The schema only uses `CREATE TABLE IF NOT EXISTS`, so rolling back code never changes tables.

## Check health

There is no health endpoint. Use these checks:

```sh
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/      # expect 200
psql "$DATABASE_URL" -c "SELECT 1"                                    # expect 1
psql "$DATABASE_URL" -c "SELECT count(*) FROM payments"
# Every key must point at a payment:
psql "$DATABASE_URL" -c "SELECT count(*) FROM idempotency_keys k LEFT JOIN payments p ON p.id = k.response->>'id' WHERE p.id IS NULL"   # expect 0
```

If the process is gone, check `server.log`: any bad request body or database error ends the process.

## Back up and restore

```sh
# Back up
pg_dump "$DATABASE_URL" -Fc -t idempotency_keys -t payments -f idem-$(date +%F).dump

# Restore (stop the server first)
pkill -f "node server.mjs"
pg_restore -d "$DATABASE_URL" --clean --if-exists idem-YYYY-MM-DD.dump
DATABASE_URL=postgres://USER:PASS@HOST:5432/DB nohup node server.mjs > server.log 2>&1 &
```

Restore both tables together; restoring only one breaks the key-to-payment link.
