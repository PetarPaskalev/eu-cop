# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/accounts ./services/accounts
RUN pnpm install --frozen-lockfile --filter @quillon/svc-accounts... \
 && pnpm --filter @quillon/svc-accounts... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4100
COPY --from=build /repo/services/accounts/dist ./dist
COPY --from=build /repo/services/accounts/node_modules ./node_modules
EXPOSE 4100
USER nonroot
CMD ["dist/index.js"]
