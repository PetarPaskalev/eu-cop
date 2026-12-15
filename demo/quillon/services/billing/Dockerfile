# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/billing ./services/billing
RUN pnpm install --frozen-lockfile --filter @quillon/svc-billing... \
 && pnpm --filter @quillon/svc-billing... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4140
COPY --from=build /repo/services/billing/dist ./dist
COPY --from=build /repo/services/billing/node_modules ./node_modules
EXPOSE 4140
USER nonroot
CMD ["dist/index.js"]
