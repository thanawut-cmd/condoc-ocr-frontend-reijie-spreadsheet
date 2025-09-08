# External Token Authentication

## Overview
ระบบรองรับการ login ผ่าน external token สำหรับการเชื่อมต่อจากระบบภายนอก

## Token Format
Token ต้องเป็น JWT ที่มีโครงสร้างดังนี้:

```json
{
  "sellerId": "base64_encoded_seller_id",
  "key": "bcrypt_hashed_password",
  "sub": "user_email",
  "iat": 1756889324,
  "exp": 1756935404
}
```

### Fields:
- `sellerId`: ค่า seller ID ที่ถูก encode ด้วย base64
- `key`: ค่า bcrypt hash ของ password `ConDoc@2025!!$`
- `sub`: email ของ user
- `iat`: issued at timestamp
- `exp`: expiration timestamp

## Usage

### 1. สร้าง Token (ฝั่งระบบภายนอก)
```javascript
// Example code for generating token
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const sellerId = "5e9fcdc8b9f1890010dffa9b";
const sellerIdBase64 = Buffer.from(sellerId).toString('base64');

const key = await bcrypt.hash('ConDoc@2025!!$', 10);

const token = jwt.sign({
  sellerId: sellerIdBase64,
  key: key,
  sub: "user@example.com"
}, 'your-secret-key', {
  expiresIn: '12h'
});
```

### 2. เข้าสู่ระบบด้วย Token
เปิด URL: `http://localhost:5173?token=YOUR_JWT_TOKEN`

ระบบจะ:
1. ตรวจสอบ token format
2. Verify key ตรงกับ `ConDoc@2025!!$`
3. Decode sellerId จาก base64
4. ค้นหา user ที่มี sellerId ตรงกัน
5. สร้าง session และ redirect ไปหน้า workspace selection

## Testing

### สร้าง Test User
```sql
-- Add sellerId to existing user
UPDATE users 
SET seller_id = '5e9fcdc8b9f1890010dffa9b' 
WHERE email = 'test@example.com';
```

### Test Token
```
eyJhbGciOiJIUzI1NiJ9.eyJzZWxsZXJJZCI6ImMyVnNiR1Z5U1dRd01EPT0iLCJrZXkiOiIkMmEkMTAkQ2dSNS9JazJpRGFqR0dxZkNvLnB4ZXFncHBTd1lReGF3TkhVTmxFajBKUU5aRkR1TXdLMk8iLCJzdWIiOiJhbTlsUUhSbGMzUXVZMjl0IiwiaWF0IjoxNzU2ODg5MzI0LCJleHAiOjE3NTY5MzU0MDR9.78jef7ZMMWFbIRfvyHoC66wNxdkhzQTRoAuVZ6S_j1A
```

## Error Cases
- Invalid token format: HTTP 401
- Invalid key: HTTP 401
- User not found: HTTP 401
- Token expired: HTTP 401