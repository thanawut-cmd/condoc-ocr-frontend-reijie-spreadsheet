# ABB CORS Fix Summary

## Problem
The frontend was getting CORS errors when trying to call ABB APIs directly from the browser.

## Solution
Modified all ABB API calls to go through the ConDoc backend instead of calling ABB directly.

## Changes Made

### 1. Modified `lib/api.ts`:

- **getABBToken()**: Already modified to call `/auth/abb-token` through ConDoc backend
- **checkABBStatus()**: Changed from direct ABB call to `/abb/check-status` through ConDoc backend
- **addABBTracking()**: Changed from direct ABB call to `/abb/add-tracking` through ConDoc backend

### 2. Updated console logs in `EditDocumentPage.tsx`:

- Updated Auth Request URL log: `/auth/abb-token (via ConDoc backend)`
- Updated Status Check URL log: `/abb/check-status (via ConDoc backend)`
- Updated Tracking Request URL log: `/abb/add-tracking (via ConDoc backend)`

## Backend API Endpoints Required

The ConDoc backend needs to implement these proxy endpoints:

1. **POST /auth/abb-token**
   - Receives: `{ username, password }`
   - Proxies to: `https://dev.netbay.co.th/rd-sp-server-gwuser/internal/authentication`
   - Returns: `{ token, taxId }`

2. **POST /abb/check-status**
   - Receives: `{ token, serverKey, profileName, documentNumber, documentIssueDate }`
   - Proxies to: `https://dev.netbay.co.th/RD_SERVICE_PROVIDER_UPLOAD/service/checkstatus/v2`
   - Returns: ABB status response with trackingId

3. **POST /abb/add-tracking**
   - Receives: `{ abbTrackingId, addNo, invoiceType, abbDate }`
   - Proxies to: `https://dev.netbay.co.th/ibox-seller-webapp-backend/abb/add-abb`
   - Returns: Tracking response

## Benefits

- No more CORS errors
- All ABB communication goes through ConDoc backend
- Better security (ABB credentials not exposed in browser)
- Easier to add logging and error handling