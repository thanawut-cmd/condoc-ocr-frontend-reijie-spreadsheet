# Backend Implementation Required for ABB Integration

## Current Status
The frontend has been updated to avoid CORS errors by routing all ABB API calls through the ConDoc backend. However, the backend endpoints are not implemented yet, causing 404 errors.

## Required Backend Endpoints

### 1. ABB Authentication Endpoint
**POST /auth/abb-token**

This endpoint should:
1. Receive the gwUser and gwPass from the frontend
2. Call the ABB authentication API
3. Return the token and taxId

```javascript
// Expected request body from frontend
{
  "username": "gwUser value from JWT",
  "password": "gwPass value from JWT"
}

// Should proxy to ABB API
POST https://dev.netbay.co.th/rd-sp-server-gwuser/internal/authentication
{
  "username": "gwUser",
  "password": "gwPass"
}

// ABB API Response format
{
  "status": "success",
  "data": {
    "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
    "taxId": "0107557000101"
  }
}

// Backend should return the same format to frontend
```

### 2. ABB Status Check Endpoint
**POST /abb/check-status**

This endpoint should:
1. Receive status check parameters from frontend
2. Call the ABB status check API
3. Return the status response including trackingId

```javascript
// Expected request body from frontend
{
  "token": "ABB token",
  "serverKey": "Q+GE3cKoHxuA6m4oK7swHkmmWIWy6NMKhNxPUQm6AoSL5IT1JO/i4ZejvaW7WNR+R5UV5OqBngGhrnp4pc6QPA==",
  "profileName": "TT01075570001015AK",
  "documentNumber": "document number",
  "documentIssueDate": "issue date"
}

// Should proxy to ABB API
POST https://dev.netbay.co.th/RD_SERVICE_PROVIDER_UPLOAD/service/checkstatus/v2
{
  "token": "ABB token",
  "server_key": "serverKey value",
  "profile_name": "profileName value",
  "documentNumber": "document number",
  "documentIssueDate": "issue date"
}

// Expected response to frontend
{
  "trackingId": "tracking ID from ABB",
  // ... other response fields
}
```

### 3. ABB Tracking Endpoint
**POST /abb/add-tracking**

This endpoint should:
1. Receive tracking parameters from frontend
2. Call the ibox-seller ABB tracking API
3. Return the tracking response

```javascript
// Expected request body from frontend
{
  "abbTrackingId": "tracking ID from status check",
  "addNo": "document number",
  "invoiceType": "TIV or other doc code",
  "abbDate": "YYYY-MM-DD"
}

// Should proxy to ABB API
POST https://dev.netbay.co.th/ibox-seller-webapp-backend/abb/add-abb
{
  "abbTrackingId": "tracking ID",
  "addNo": "document number",
  "invoiceType": "invoice type",
  "abbDate": "date"
}

// Expected response to frontend
{
  "status": "success",
  // ... other response fields
}
```

## Implementation Notes

1. All endpoints should handle errors gracefully and return appropriate error messages
2. Consider adding request logging for debugging
3. Implement proper timeout handling (10-30 seconds recommended)
4. Ensure proper Content-Type headers are set (application/json)
5. Handle CORS properly on the backend side

## Testing

Once implemented, test the full flow:
1. User with sellerId logs in (gwUser/gwPass extracted from JWT)
2. User uploads and processes a document
3. User clicks "บันทึก และ ส่งข้อมูล ABB"
4. System authenticates with ABB
5. System sends document to ABB via existing /documents/send-external
6. System checks ABB status
7. System adds ABB tracking record