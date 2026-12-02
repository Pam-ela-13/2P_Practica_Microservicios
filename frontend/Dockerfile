FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
RUN apk add --no-cache openssl
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY 20-generate-dev-tls.sh /docker-entrypoint.d/20-generate-dev-tls.sh
RUN chmod +x /docker-entrypoint.d/20-generate-dev-tls.sh
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 443
