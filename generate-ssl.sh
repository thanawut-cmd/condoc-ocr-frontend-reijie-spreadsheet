#!/bin/bash

# Create SSL directory if it doesn't exist
mkdir -p ssl

# Generate self-signed SSL certificate for frontend
echo "🔐 Generating SSL certificate for frontend..."

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout ssl/frontend.key \
  -out ssl/frontend.crt \
  -subj "/C=TH/ST=Bangkok/L=Bangkok/O=Condoc/OU=Frontend/CN=188.166.211.113"

# Set proper permissions
chmod 600 ssl/frontend.key
chmod 644 ssl/frontend.crt

echo "✅ SSL certificate generated successfully!"
echo "📁 Certificate: ssl/frontend.crt"
echo "🔑 Private key: ssl/frontend.key"