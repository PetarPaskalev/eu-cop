# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/workforce ./services/workforce
RUN pnpm install --frozen-lockfile --filter @quillon/svc-workforce... \
 && pnpm --filter @quillon/svc-workforce... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4180
COPY --from=build /repo/services/workforce/dist ./dist
COPY --from=build /repo/services/workforce/node_modules ./node_modules
EXPOSE 4180
USER nonroot
CMD ["dist/index.js"]
