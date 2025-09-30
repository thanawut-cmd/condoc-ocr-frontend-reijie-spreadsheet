#!/bin/sh
# Docker entrypoint script to select nginx config based on NODE_ENV

set -e

# Select nginx configuration based on environment
if [ "$NODE_ENV" = "production" ]; then
    echo "📦 Starting in PRODUCTION mode..."
    if [ -f /etc/nginx/ssl/frontend.crt ] && [ -f /etc/nginx/ssl/frontend.key ]; then
        echo "✅ SSL certificates found - using HTTPS configuration"
        cp /etc/nginx/conf.d/nginx.conf /etc/nginx/conf.d/default.conf
    else
        echo "⚠️  SSL certificates not found - falling back to HTTP configuration"
        cp /etc/nginx/conf.d/nginx.dev.conf /etc/nginx/conf.d/default.conf
    fi
else
    echo "🔧 Starting in DEVELOPMENT mode..."
    echo "✅ Using HTTP-only configuration"
    cp /etc/nginx/conf.d/nginx.dev.conf /etc/nginx/conf.d/default.conf
fi

# Start nginx
echo "🚀 Starting nginx..."
exec nginx -g 'daemon off;'