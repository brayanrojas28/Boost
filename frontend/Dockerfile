# Stage 1: build the React app
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY public ./public
COPY src ./src
# Empty API URL = same origin; nginx proxies /api and /uploads to the backend.
ENV REACT_APP_API_URL=""
ENV GENERATE_SOURCEMAP=false
RUN npm run build

# Stage 2: serve the static files with nginx
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
