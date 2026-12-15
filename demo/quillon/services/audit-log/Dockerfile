# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/audit-log ./services/audit-log
RUN pnpm install --frozen-lockfile --filter @quillon/svc-audit-log... \
 && pnpm --filter @quillon/svc-audit-log... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4320
COPY --from=build /repo/services/audit-log/dist ./dist
COPY --from=build /repo/services/audit-log/node_modules ./node_modules
EXPOSE 4320
USER nonroot
CMD ["dist/index.js"]
