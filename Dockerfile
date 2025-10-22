# Build stage
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* pnpm-lock.yaml* yarn.lock* ./
RUN npm i --no-audit --no-fund
COPY . .
RUN npm run build

# Runtime stage
FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/server ./server
ENV PORT=8080
ENV API_TOKEN=changeme
ENV DB_PATH=/app/server/data.sqlite
EXPOSE 8080
CMD ["node", "server/index.js"]
