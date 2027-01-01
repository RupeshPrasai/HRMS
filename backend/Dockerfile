# syntax=docker/dockerfile:1
FROM node:26.13.0-alpine AS base
RUN apk add --no-cache openssl
WORKDIR /app

FROM base AS build
COPY package.json package-lock.json ./
RUN npm ci
# Only the schema and the safe seed: prisma/seed.ts wipes every table and must not reach a server.
COPY prisma/schema.prisma prisma/seed-add-employee-form.ts ./prisma/
COPY prisma/migrations ./prisma/migrations
COPY tsconfig.json ./
COPY src ./src
RUN npx prisma generate \
  && npx tsc prisma/seed-add-employee-form.ts --outDir seed --module commonjs --target ES2020 --skipLibCheck \
  && mv prisma/seed-add-employee-form.ts /tmp/ \
  && npx nest build \
  && test -f dist/main.js \
  && npm prune --omit=dev

FROM base AS runner
ENV NODE_ENV=production PORT=4000
# The deployment uses the Prisma CLI to bring the database up to date.
RUN npm install -g prisma@5.22.0 --no-audit --no-fund
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/dist ./dist
COPY --from=build /app/seed ./seed
COPY --from=build /app/prisma/schema.prisma ./prisma/schema.prisma
COPY --from=build /app/prisma/migrations ./prisma/migrations
# Employee documents and connector installers live on the server's disk (mounted here).
RUN mkdir -p uploads releases/connector && chown -R node:node uploads releases
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4000/api/docs').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/main.js"]
