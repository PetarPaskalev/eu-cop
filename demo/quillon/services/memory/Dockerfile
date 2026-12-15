# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/memory ./services/memory
RUN pnpm install --frozen-lockfile --filter @quillon/svc-memory... \
 && pnpm --filter @quillon/svc-memory... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4160
COPY --from=build /repo/services/memory/dist ./dist
COPY --from=build /repo/services/memory/node_modules ./node_modules
EXPOSE 4160
USER nonroot
CMD ["dist/index.js"]
