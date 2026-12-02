#!/bin/sh
set -eu

mkdir -p /etc/nginx/certs
if [ -s /etc/nginx/certs/dev.crt ] && [ -s /etc/nginx/certs/dev.key ]; then
  exit 0
fi

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/nginx/certs/dev.key \
  -out /etc/nginx/certs/dev.crt \
  -subj "/CN=localhost" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
chmod 600 /etc/nginx/certs/dev.key
