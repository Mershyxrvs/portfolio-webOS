# syntax=docker/dockerfile:1

# --- Stage 1: install (rich builder image, lockfile-cached layer) -----------
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# --- Stage 2: build ----------------------------------------------------------
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# --- Stage 3: runtime (static nginx only; no Node, no node_modules) ----------
FROM nginxinc/nginx-unprivileged:1.31-alpine AS runtime
# Pull the latest Alpine security fixes available for this base release so
# the Trivy gate (HIGH/CRITICAL, exit-code 1) reflects patched packages.
# apk needs root; the unprivileged image runs as `nginx`, restored below.
USER root
# Two passes: busybox (the running shell) only upgrades on the second pass.
RUN apk upgrade --no-cache && apk upgrade --no-cache
USER nginx
COPY nginx/nginx.conf /etc/nginx/nginx.conf
COPY nginx/security-headers.conf /etc/nginx/security-headers.conf
COPY nginx/server.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
