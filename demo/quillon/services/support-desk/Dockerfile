# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/support-desk ./services/support-desk
RUN pnpm install --frozen-lockfile --filter @quillon/svc-support-desk... \
 && pnpm --filter @quillon/svc-support-desk... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4190
COPY --from=build /repo/services/support-desk/dist ./dist
COPY --from=build /repo/services/support-desk/node_modules ./node_modules
EXPOSE 4190
USER nonroot
CMD ["dist/index.js"]
