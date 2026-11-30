FROM node:26-alpine AS builder
WORKDIR /workspace

RUN npm install -g pnpm --allow-scripts=pnpm
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --config.strict-dep-builds=false

COPY . .
ENV NUXT_TELEMETRY_DISABLED=1
RUN pnpm run build

FROM node:26-alpine
WORKDIR /app

COPY --from=builder /workspace/.output ./.output
RUN chown -R node:node /app

USER node
EXPOSE 3000
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
CMD ["node", ".output/server/index.mjs"]
