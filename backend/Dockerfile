FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build TypeScript code
RUN npx tsc

# Create directory for database if mapped to a volume inside a folder
RUN mkdir -p /app/data

# Expose port
EXPOSE 3000

# Start command
CMD ["node", "dist/server.js"]
