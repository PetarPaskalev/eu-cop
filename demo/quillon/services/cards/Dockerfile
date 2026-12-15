# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/cards ./services/cards
RUN pnpm install --frozen-lockfile --filter @quillon/svc-cards... \
 && pnpm --filter @quillon/svc-cards... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4230
COPY --from=build /repo/services/cards/dist ./dist
COPY --from=build /repo/services/cards/node_modules ./node_modules
EXPOSE 4230
USER nonroot
CMD ["dist/index.js"]
