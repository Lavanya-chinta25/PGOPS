FROM node:18-alpine

WORKDIR /app

# Install dependencies first (better layer caching)
COPY package.json .
RUN npm install --production

# Copy source
COPY src/ ./src/
COPY scripts/ ./scripts/

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget -qO- http://localhost:3001/api/health | grep -q '"status"' || exit 1

CMD ["node", "src/server.js"]
