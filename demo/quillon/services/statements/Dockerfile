# syntax=docker/dockerfile:1.7
FROM node:22.12-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY pnpm-workspace.yaml package.json ./
COPY packages ./packages
COPY services/statements ./services/statements
RUN pnpm install --frozen-lockfile --filter @quillon/svc-statements... \
 && pnpm --filter @quillon/svc-statements... build

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
ENV NODE_ENV=production PORT=4250
COPY --from=build /repo/services/statements/dist ./dist
COPY --from=build /repo/services/statements/node_modules ./node_modules
EXPOSE 4250
USER nonroot
CMD ["dist/index.js"]
