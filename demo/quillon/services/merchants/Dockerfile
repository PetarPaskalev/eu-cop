# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/merchants ./services/merchants
RUN pnpm install --frozen-lockfile --filter @quillon/svc-merchants... \
 && pnpm --filter @quillon/svc-merchants... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4290
COPY --from=build /repo/services/merchants/dist ./dist
COPY --from=build /repo/services/merchants/node_modules ./node_modules
EXPOSE 4290
USER nonroot
CMD ["dist/index.js"]
