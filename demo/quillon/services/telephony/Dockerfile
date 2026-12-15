# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/telephony ./services/telephony
RUN pnpm install --frozen-lockfile --filter @quillon/svc-telephony... \
 && pnpm --filter @quillon/svc-telephony... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4170
COPY --from=build /repo/services/telephony/dist ./dist
COPY --from=build /repo/services/telephony/node_modules ./node_modules
EXPOSE 4170
USER nonroot
CMD ["dist/index.js"]
