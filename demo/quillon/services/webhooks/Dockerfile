# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/webhooks ./services/webhooks
RUN pnpm install --frozen-lockfile --filter @quillon/svc-webhooks... \
 && pnpm --filter @quillon/svc-webhooks... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4350
COPY --from=build /repo/services/webhooks/dist ./dist
COPY --from=build /repo/services/webhooks/node_modules ./node_modules
EXPOSE 4350
USER nonroot
CMD ["dist/index.js"]
