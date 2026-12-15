# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/engage ./services/engage
RUN pnpm install --frozen-lockfile --filter @quillon/svc-engage... \
 && pnpm --filter @quillon/svc-engage... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4150
COPY --from=build /repo/services/engage/dist ./dist
COPY --from=build /repo/services/engage/node_modules ./node_modules
EXPOSE 4150
USER nonroot
CMD ["dist/index.js"]
