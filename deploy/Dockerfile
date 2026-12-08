FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates python3 && rm -rf /var/lib/apt/lists/* && npm install -g pnpm@9.12.0
WORKDIR /app
RUN chown node:node /app
COPY --chown=node:node . .
USER node
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_ADMIN_URL
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL} NEXT_PUBLIC_ADMIN_URL=${NEXT_PUBLIC_ADMIN_URL}
RUN pnpm install --frozen-lockfile
RUN DATABASE_URL=postgresql://unused:unused@127.0.0.1:5432/unused pnpm build
ENV NODE_ENV=production
