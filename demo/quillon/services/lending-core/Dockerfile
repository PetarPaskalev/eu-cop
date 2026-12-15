# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/lending-core ./services/lending-core
RUN pnpm install --frozen-lockfile --filter @quillon/svc-lending-core... \
 && pnpm --filter @quillon/svc-lending-core... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4120
COPY --from=build /repo/services/lending-core/dist ./dist
COPY --from=build /repo/services/lending-core/node_modules ./node_modules
EXPOSE 4120
USER nonroot
CMD ["dist/index.js"]
