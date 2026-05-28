# Multi-stage Dockerfile for Node.js Application
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Copy dependency manifests
COPY package*.json ./

# Install all dependencies (development + production) for build step
RUN npm ci

# Copy application source files
COPY . .

# Build Vite frontend and bundle Express server into dist/
RUN npm run build

# Production runtime stage
FROM node:20-alpine

WORKDIR /usr/src/app

# Copy production manifests and build artifact
COPY package*.json ./
COPY --from=builder /usr/src/app/dist ./dist

# Install only production dependencies for smaller image footprint
RUN npm ci --only=production

# Expose the designated port
EXPOSE 3000

# Set production environment flags
ENV NODE_ENV=production
ENV PORT=3000

# Create persistence directories inside container
RUN mkdir -p /usr/src/app/data

# Run the bundled server CJS module
CMD ["node", "dist/server.cjs"]
