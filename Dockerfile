# Backend Dockerfile - Optimized for minimal memory (<150MB) and fast builds
FROM node:22-trixie-slim

# Set working directory
WORKDIR /app

# Set production environment
ENV NODE_ENV=production

# Install python3 and symlink python as safety fallback for any node-gyp/native tooling
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip python-is-python3 && \
    rm -rf /var/lib/apt/lists/*

# Pre-create required writable directories and assign ownership to node user
RUN mkdir -p /app/logs /app/public/uploads && chown -R node:node /app

# Install production dependencies first (for better layer caching)
# Using Debian trixie (GLIBC 2.40) natively supports kernel7 precompiled binaries (GLIBC 2.38+)
COPY --chown=node:node package*.json ./
USER node
RUN npm ci --omit=dev --no-audit --no-fund

# Copy backend application source
COPY --chown=node:node . .

# Expose standard port and SFU RTC ports
EXPOSE 4000
EXPOSE 10000-10100/udp
EXPOSE 10000-10100/tcp

# Healthcheck dynamically checking assigned PORT
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "require('http').get('http://localhost:' + (process.env.PORT || 4000) + '/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start backend server
CMD ["node", "index.js"]
