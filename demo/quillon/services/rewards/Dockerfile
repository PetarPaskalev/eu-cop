# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/rewards ./services/rewards
RUN pnpm install --frozen-lockfile --filter @quillon/svc-rewards... \
 && pnpm --filter @quillon/svc-rewards... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4300
COPY --from=build /repo/services/rewards/dist ./dist
COPY --from=build /repo/services/rewards/node_modules ./node_modules
EXPOSE 4300
USER nonroot
CMD ["dist/index.js"]
