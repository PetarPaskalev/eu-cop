# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/scheduler ./services/scheduler
RUN pnpm install --frozen-lockfile --filter @quillon/svc-scheduler... \
 && pnpm --filter @quillon/svc-scheduler... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4340
COPY --from=build /repo/services/scheduler/dist ./dist
COPY --from=build /repo/services/scheduler/node_modules ./node_modules
EXPOSE 4340
USER nonroot
CMD ["dist/index.js"]
