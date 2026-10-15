# Backend Dockerfile - Optimized for minimal memory (<150MB) and fast builds
FROM node:22-bookworm-slim

# Set working directory
WORKDIR /app

# Set production environment
ENV NODE_ENV=production

# Pre-create required writable directories and assign ownership to node user
RUN mkdir -p /app/logs /app/public/uploads && chown -R node:node /app

# Install production dependencies first (for better layer caching)
# Using Debian glibc downloads official precompiled binaries for mediasoup and bcrypt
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
