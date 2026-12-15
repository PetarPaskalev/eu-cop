# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/open-banking ./services/open-banking
RUN pnpm install --frozen-lockfile --filter @quillon/svc-open-banking... \
 && pnpm --filter @quillon/svc-open-banking... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4370
COPY --from=build /repo/services/open-banking/dist ./dist
COPY --from=build /repo/services/open-banking/node_modules ./node_modules
EXPOSE 4370
USER nonroot
CMD ["dist/index.js"]
