# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/insurance-policies ./services/insurance-policies
RUN pnpm install --frozen-lockfile --filter @quillon/svc-insurance-policies... \
 && pnpm --filter @quillon/svc-insurance-policies... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4380
COPY --from=build /repo/services/insurance-policies/dist ./dist
COPY --from=build /repo/services/insurance-policies/node_modules ./node_modules
EXPOSE 4380
USER nonroot
CMD ["dist/index.js"]
