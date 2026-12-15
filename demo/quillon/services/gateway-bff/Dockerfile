# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/gateway-bff ./services/gateway-bff
RUN pnpm install --frozen-lockfile --filter @quillon/svc-gateway-bff... \
 && pnpm --filter @quillon/svc-gateway-bff... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4000
COPY --from=build /repo/services/gateway-bff/dist ./dist
COPY --from=build /repo/services/gateway-bff/node_modules ./node_modules
EXPOSE 4000
USER nonroot
CMD ["dist/index.js"]
