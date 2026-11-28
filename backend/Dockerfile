# BOOST API (Node.js + Express)
FROM node:22-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server.js ./
COPY src ./src
COPY scripts ./scripts
COPY database ./database
RUN mkdir -p uploads && chown -R node:node /app

USER node
EXPOSE 8080
CMD ["node", "server.js"]
