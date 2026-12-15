# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/partner-gateway ./services/partner-gateway
RUN pnpm install --frozen-lockfile --filter @quillon/svc-partner-gateway... \
 && pnpm --filter @quillon/svc-partner-gateway... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4210
COPY --from=build /repo/services/partner-gateway/dist ./dist
COPY --from=build /repo/services/partner-gateway/node_modules ./node_modules
EXPOSE 4210
USER nonroot
CMD ["dist/index.js"]
