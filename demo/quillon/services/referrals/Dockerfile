# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/referrals ./services/referrals
RUN pnpm install --frozen-lockfile --filter @quillon/svc-referrals... \
 && pnpm --filter @quillon/svc-referrals... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4410
COPY --from=build /repo/services/referrals/dist ./dist
COPY --from=build /repo/services/referrals/node_modules ./node_modules
EXPOSE 4410
USER nonroot
CMD ["dist/index.js"]
