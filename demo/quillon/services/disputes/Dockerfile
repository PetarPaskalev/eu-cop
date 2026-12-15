# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/disputes ./services/disputes
RUN pnpm install --frozen-lockfile --filter @quillon/svc-disputes... \
 && pnpm --filter @quillon/svc-disputes... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4390
COPY --from=build /repo/services/disputes/dist ./dist
COPY --from=build /repo/services/disputes/node_modules ./node_modules
EXPOSE 4390
USER nonroot
CMD ["dist/index.js"]
