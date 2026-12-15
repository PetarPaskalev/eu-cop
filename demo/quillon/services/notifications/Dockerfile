# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/notifications ./services/notifications
RUN pnpm install --frozen-lockfile --filter @quillon/svc-notifications... \
 && pnpm --filter @quillon/svc-notifications... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4260
COPY --from=build /repo/services/notifications/dist ./dist
COPY --from=build /repo/services/notifications/node_modules ./node_modules
EXPOSE 4260
USER nonroot
CMD ["dist/index.js"]
