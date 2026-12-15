# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/budgeting ./services/budgeting
RUN pnpm install --frozen-lockfile --filter @quillon/svc-budgeting... \
 && pnpm --filter @quillon/svc-budgeting... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4280
COPY --from=build /repo/services/budgeting/dist ./dist
COPY --from=build /repo/services/budgeting/node_modules ./node_modules
EXPOSE 4280
USER nonroot
CMD ["dist/index.js"]
