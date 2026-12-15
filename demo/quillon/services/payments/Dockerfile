# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/payments ./services/payments
RUN pnpm install --frozen-lockfile --filter @quillon/svc-payments... \
 && pnpm --filter @quillon/svc-payments... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4220
COPY --from=build /repo/services/payments/dist ./dist
COPY --from=build /repo/services/payments/node_modules ./node_modules
EXPOSE 4220
USER nonroot
CMD ["dist/index.js"]
