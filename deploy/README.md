# Production deployment

Deploys PeopleOS to the VPS with GitHub Actions (`.github/workflows/deploy.yml`), the same pattern as Audit:
build images → private registry → SSH + `docker run`.

| Item | Value |
|------|-------|
| Trigger | Push to `main`, or **Actions → Build and Deploy to VPS → Run workflow** |
| Images | `{REGISTRY_URL}/hrms-api` · `{REGISTRY_URL}/hrms-web` |
| Containers | `hrms-api-prod` · `hrms-web-prod` |
| Host ports | **127.0.0.1:3055** → API · **127.0.0.1:3056** → web |
| Needed on the server | PostgreSQL, a reverse proxy with TLS, and optionally Redis |
| Files on the server | `/root/hrms/uploads` (employee documents), `/root/hrms/releases` (connector installers) |

## GitHub secrets

| Secret | Required | Notes |
|--------|----------|-------|
| `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` | yes | Deploy over SSH. Paths assume writable `/root` |
| `REGISTRY_URL`, `REGISTRY_USERNAME`, `REGISTRY_PASSWORD` | yes | Private Docker registry |
| `DATABASE_URL` | yes | `postgresql://user:password@postgres:5432/hrms_db`. `postgres` is the database container on the `postgres_default` network, which the deploy joins (`DB_NETWORK` in `deploy.yml`) |
| `JWT_SECRET` | yes | Long random value: `openssl rand -base64 48` |
| `ATTENDANCE_SECRET_KEY` | yes | `openssl rand -base64 32`. **Keep a copy.** If it changes, saved device comm keys can no longer be read |
| `APP_PUBLIC_URL` | yes | Web address, e.g. `https://hrms.example.com` (the API accepts browser calls from it) |
| `API_PUBLIC_URL` | yes | API address, e.g. `https://hrms-api.example.com`. Built into the web image: redeploy after changing it |
| `REDIS_URL` | no | e.g. `redis://cms-redis:6379/1` (the last number picks the database). Without it the API reads everything from the database. The cache holds staff names and punch times, so do not use a Redis open to the internet |
| `TRUST_PROXY` | no | Defaults to `1` (one reverse proxy) |

The web container also calls `API_PUBLIC_URL` itself, to check each sign-in, so that address must resolve and
be reachable from the server as well as from browsers. If every sign-in bounces back to the login page, check this first.

## Before the first deploy

1. Create the PostgreSQL database and user.
2. Point two names at the server and set up the reverse proxy (below).
3. Add the secrets.

**Right after the first deploy, create the first account.** While there are no users, anyone who reaches the
API can register, and that first account becomes the administrator.

**A user with no access after being added directly to the database?** Restart the API, or run
`docker exec hrms-api-prod node dist/scripts/seed-roles.js`. It adds missing roles and permissions, deletes
nothing, and makes the oldest account not linked to an employee the administrator if there is none.

## Reverse proxy (nginx)

```nginx
server {
    listen 443 ssl;
    server_name hrms.example.com;
    # ssl_certificate / ssl_certificate_key ...
    location / {
        proxy_pass http://127.0.0.1:3056;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

server {
    listen 443 ssl;
    server_name hrms-api.example.com;
    # ssl_certificate / ssl_certificate_key ...
    client_max_body_size 25m;
    location / {
        proxy_pass http://127.0.0.1:3055;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Attendance devices that push directly (ZKTeco K40 Pro) speak plain HTTP only.
# Expose just their path, and do not redirect it to HTTPS.
server {
    listen 80;
    server_name hrms-api.example.com;
    client_max_body_size 10m;
    location /iclock/ {
        proxy_pass http://127.0.0.1:3055;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
    }
    location / { return 301 https://$host$request_uri; }
}
```

On each pushing device's record, set **allowed IPs** to the branch's public IP address.

## Database changes

The schema is changed only through the migrations in `backend/prisma/migrations`. The deploy runs
`prisma migrate deploy` before swapping containers; if a migration fails, the deploy stops and the old version
keeps running. **Back up the database before deploying a schema change.**

To change the schema, edit `schema.prisma`, then create the migration **against a local database only**:

```bash
cd backend
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/hrms_dev npx prisma migrate dev --name what_changed
```

`migrate dev` can offer to reset the database it is pointed at, which deletes everything in it. Never run it,
`migrate reset` or `db push` against a shared or production database. Commit the migration with the code, and
read its SQL first: a dropped or renamed column loses data.

Never run `prisma/seed.ts` against production: it deletes all data. It is not in the image.

## Connector installers

Build on Windows with `connector/build-installer.ps1`, then copy the contents of `backend/releases/connector/`
to `/root/hrms/releases/` on the server.

## Local image check

```bash
docker build -t hrms-api:local backend
docker build -t hrms-web:local --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000 frontend
```
