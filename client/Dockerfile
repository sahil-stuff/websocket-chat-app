# Frontend Dockerfile
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Build arguments for memory optimization
ARG MAKEFLAGS="-j1"
ARG NODE_OPTIONS="--max_old_space_size=4096"

# Install dependencies
COPY package*.json ./
RUN MAKEFLAGS=$MAKEFLAGS NODE_OPTIONS=$NODE_OPTIONS npm ci

# Copy source code
COPY . .

# Build application
RUN MAKEFLAGS=$MAKEFLAGS NODE_OPTIONS=$NODE_OPTIONS npm run build

# Production stage
FROM nginx:alpine

# Copy built files to nginx
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1

# Start nginx
CMD [\"nginx\", \"-g\", \"daemon off;\"]
