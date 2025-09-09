#!/bin/bash

# Script to generate self-signed SSL certificate for ConDoc Frontend
echo "🔐 Generating self-signed SSL certificate for ConDoc Frontend..."

# Create SSL directory if it doesn't exist
mkdir -p ssl

# Generate private key
openssl genrsa -out ssl/frontend.key 2048

# Generate certificate signing request with SAN for domain and IP
openssl req -new -key ssl/frontend.key -out ssl/frontend.csr \
  -subj "/C=TH/ST=Bangkok/L=Bangkok/O=ConDoc/OU=Frontend/CN=condoc.ai" \
  -addext "subjectAltName = DNS:condoc.ai,DNS:www.condoc.ai,IP:188.166.211.113"

# Generate self-signed certificate valid for 365 days with extensions
openssl x509 -req -days 365 -in ssl/frontend.csr -signkey ssl/frontend.key -out ssl/frontend.crt \
  -extfile <(printf "subjectAltName=DNS:condoc.ai,DNS:www.condoc.ai,IP:188.166.211.113")

# Set appropriate permissions
chmod 600 ssl/frontend.key
chmod 644 ssl/frontend.crt

# Clean up CSR file
rm ssl/frontend.csr

echo "✅ SSL certificate generated successfully!"
echo "📁 Certificate files created:"
echo "   - ssl/frontend.key (private key)"
echo "   - ssl/frontend.crt (certificate)"
echo ""
echo "⚠️  This is a self-signed certificate - browsers will show a security warning"
echo "🔗 Access your application at:"
echo "   - https://condoc.ai (domain)"
echo "   - https://188.166.211.113 (IP)"