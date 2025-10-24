# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ConDoc OCR is a multi-tenant document processing platform with OCR capabilities, consisting of three main components:
- **Backend** (`condoc-ocr-backend/`): NestJS API server managing workspaces, documents, OCR jobs, and credit-based billing
- **Frontend** (`condoc-ocr-frontend/`): React 19 user application for document upload and OCR processing
- **Backoffice** (`condoc-ocr-backoffice-frontend/`): React 19 admin dashboard for system management

## Quick Start Commands

### Development (All Services)
```bash
# Start all services in parallel
cd condoc-ocr-backend && pnpm dev &
cd condoc-ocr-frontend && pnpm dev &
cd condoc-ocr-backoffice-frontend && pnpm dev &

# Backend runs on http://localhost:3001
# Frontend runs on http://localhost:5173
# Backoffice runs on http://localhost:5174
```

### Backend Commands
```bash
cd condoc-ocr-backend
pnpm dev                          # Start dev server
DISABLE_BULL_QUEUE=true pnpm dev # Start without Bull Queue (faster)
pnpm prisma:generate              # Generate Prisma client
pnpm prisma:migrate               # Run database migrations
pnpm prisma:seed                  # Seed database
pnpm prisma:credit:topup          # Top up test credits
pnpm setup:users                  # Setup initial users
pnpm test                         # Run tests
pnpm lint                         # Lint code
pnpm build                        # Build for production
```

### Frontend Commands
```bash
cd condoc-ocr-frontend
pnpm dev                          # Start dev server (auto-finds available port)
pnpm build                        # Build for production
pnpm type-check                   # Type checking
pnpm lint                         # Lint code
pnpm lint:fix                     # Auto-fix linting issues
pnpm preview                      # Preview production build
pnpm clean                        # Clean dist and node_modules

# Docker commands
docker-compose up -d              # Run production container on ports 80/443
docker-compose -f docker-compose.dev.yml up -d  # Run dev container
```

### Backoffice Commands
```bash
cd condoc-ocr-backoffice-frontend
pnpm dev                          # Start dev server
pnpm build                        # Build for production
pnpm preview                      # Preview production build
```

## System Architecture

### Multi-Tenant Data Model
```
User → WorkspaceUser → Workspace → Project → Document → OCRJob
                           ↓
                    CreditBalance/CreditTransaction
```

### Service Communication
- Frontend/Backoffice → Backend API (REST/JWT)
- Backend → PostgreSQL (Prisma ORM)
- Backend → Redis (Bull Queue for async jobs)
- Backend → PirSquare OCR API (Thai document processing)
- Backend → Webhook delivery to client systems

### Authentication Flows
1. **OAuth**: Google/Microsoft authentication with JWT tokens
2. **Email/Password**: Direct authentication for users
3. **External Token**: iframe integration with external systems (URL param `?token=xxx`)
4. **ABB Integration**: Thai e-Tax system document submission workflow

### Frontend Architecture

**Component Structure:**
```
components/
├── pages/                    # Main page components (HomePage, DocumentsPage, etc.)
├── modals/                  # Modal components (UploadModal, ProcessingModal, etc.)
├── icons/                   # Custom SVG icon components
├── animations/              # Animation components (BlurText, FadeContent, etc.)
└── home/                    # Home-specific components
```

**State Management:**
- React Context API (AuthContext for authentication state)
- Local component state with useState/useEffect
- No external state management library (Redux, Zustand)

**API Integration:**
- Centralized API service (`lib/api.ts`) with Axios singleton
- JWT token management with automatic injection via request interceptors
- Automatic token refresh on 401 responses with retry mechanism
- Chunked upload support for files >50MB (Cloudflare timeout workaround)
- Request retry with exponential backoff (max 3 attempts)
- Upload progress tracking via `onUploadProgress` callback
- TypeScript interfaces for all API responses

**Internationalization:**
- Custom i18n implementation (`lib/i18n.ts`)
- Thai/English language support
- Dynamic language switching

**Build Configuration:**
- Vite with React plugin
- Path alias: `@/` configured but files are at root level (not in `src/`)
- Bundle splitting: vendor chunks (React), API chunks (Axios)
- iframe embedding support with CSP headers
- Production build without sourcemaps

**Routing System:**
- Custom routing implementation in `App.tsx` (no React Router)
- State-based navigation using `editingDocumentInfo`, `viewingDocumentInfo`
- Navigation with dirty state detection via `isPageDirty`
- Modal confirmations for unsaved changes
- Force navigation support via `onForceBack` (bypasses dirty check for successful operations)

## Core Technologies

- **Backend**: NestJS, Prisma, PostgreSQL, Redis, Bull Queue, JWT
- **Frontend**: React 19, TypeScript 5.8, Vite 6.3, Axios, Custom CSS (no UI library)
- **Infrastructure**: Docker, PostgreSQL 16, Redis 7
- **Package Manager**: pnpm (all projects)

## Database Services

### PostgreSQL
- Port: 5432
- Database: `condoc_ocr_db` (or as configured in `.env`)
- Managed via Prisma ORM with migrations

### Redis
- Port: 6379
- Used for Bull Queue job management
- Memory limit: 256MB with LRU eviction
- Persistence: AOF enabled

## Environment Configuration

Each service requires its own `.env` file:

### Backend (.env)
```bash
DATABASE_URL=postgresql://user:pass@localhost:5432/condoc
JWT_SECRET=your_jwt_secret
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
MICROSOFT_CLIENT_ID=your_microsoft_client_id
MICROSOFT_CLIENT_SECRET=your_microsoft_client_secret
PIRSQUARE_OCR_TOKEN=your_ocr_api_token
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password
FRONTEND_URL=http://localhost:5173
BACKOFFICE_URL=http://localhost:5174
WEBHOOK_SECRET=your_webhook_secret
BULL_CONCURRENCY=1000
```

### Frontend/Backoffice (.env)
```bash
VITE_API_BASE_URL=http://localhost:3001
VITE_GOOGLE_CLIENT_ID=your_google_client_id
VITE_MICROSOFT_CLIENT_ID=your_microsoft_client_id
VITE_APP_NAME=ConDoc OCR
VITE_APP_DESCRIPTION=AI-powered document scanning
VITE_FRAME_ANCESTORS=*                    # CSP frame ancestors for iframe embedding
```

## OCR Processing Pipeline

1. **Document Upload**: User uploads PDF/image files (chunked upload for files >50MB)
2. **Credit Check**: System validates available credits (1 credit per page)
3. **Job Creation**: OCR job created with `pending` status
4. **Async Processing**: Fire-and-forget pattern to avoid Cloudflare timeouts
5. **Queue Processing**: Bull Queue manages concurrent processing via n8n workflow
6. **OCR API Call**: Document sent to PirSquare OCR service
7. **Result Storage**: Extracted data saved to database
8. **Webhook Delivery**: HMAC-signed webhook sent on completion
9. **Status Polling**: Frontend polls for job completion (3-second intervals)

## ABB Integration Workflow

The ABB (Automated Business Box) integration enables submitting Thai tax documents to the e-Tax system. This workflow is triggered when external users click "บันทึกและส่งออก ABB" (Save and Export to ABB).

**Key Implementation Details:**

1. **Token Management**:
   - External user accesses frontend with URL param: `?token=xxx` (externalToken)
   - AuthContext stores it in localStorage: `localStorage.setItem('externalToken', externalToken)`
   - Same externalToken is used for THREE purposes:
     1. POST to `/auth/external-token` API (receives JWT back for ConDoc backend auth)
     2. Authorization header when calling ibox-seller API: `Bearer {externalToken}`
     3. Payload `token` field when calling ibox-seller API
   - **CRITICAL**: Both Authorization header AND payload token use `externalToken` (NOT JWT, NOT jobId)
   - Frontend retrieves token via: `localStorage.getItem('externalToken')`

2. **Data Transformation** (in `EditDocumentPage.tsx`):
   - Convert all field types to match JSON schema (string→number, etc.)
   - Clean `vatType` field (remove % symbol before conversion)
   - Set hardcoded values for vrtSection fields:
     - `brand`: "CHANEL"
     - `category`: "Cosmetic & Perfumery Articles"
     - `categoryCode`: "C06"
     - `descriptionTh`: "เครื่องสำอาง"
     - `descriptionEn`: "MIROIR DOUBLE FACETTES"
   - Use correct field names: `docType`, `docTypeCode` (not `documentType`)
   - Include `jobId` in base64-encoded data for tracking purposes

3. **ABB Submission Steps**:
   - **STEP 1**: ABB Authentication - Get fresh token from ABB API
   - **STEP 2**: Send to External - Upload base64-encoded document to ABB
   - **STEP 3**: Check ABB Status - Wait 2 seconds, then check status with retry logic (max 3 attempts, 3s delay for 404)
   - **STEP 4**: Add ABB Tracking - Only if `statusResponse.data.documents` exists and has items

4. **Backend Endpoints** (in `src/abb/abb.controller.ts`):
   - `POST /abb/check-status`: Proxy to ABB status check API
   - `POST /abb/add-tracking`: Proxy to ibox-seller tracking API
   - Both endpoints receive `abbToken` from frontend (which contains `externalToken`)
   - Backend forwards `abbToken` as:
     - Authorization header: `Bearer {abbToken}`
     - Payload field: `token: abbToken`
   - Comprehensive logging enabled for debugging (request/response/errors)

5. **Critical Debugging Points**:
   - Verify `externalToken` exists in localStorage before calling `/abb/add-tracking`
   - Check console logs in both browser (F12) and backend terminal
   - Ensure `hasDocuments` condition passes (looks for `statusResponse.data.documents`)
   - Verify type conversion completes before base64 encoding
   - Confirm Authorization header matches payload token value

## API Documentation

- Swagger UI: http://localhost:3001/docs (development only)
- All endpoints require JWT authentication except `/health` and auth routes
- Bearer token format: `Authorization: Bearer <token>`
- Idempotency-Key header prevents duplicate OCR jobs

## Testing

```bash
# Backend tests
cd condoc-ocr-backend
pnpm test                    # Run all tests
pnpm test <pattern>          # Run specific test

# Frontend type checking (no test framework currently configured)
cd condoc-ocr-frontend       # or condoc-ocr-backoffice-frontend
pnpm type-check              # TypeScript validation only
pnpm lint                    # ESLint code quality checks
```

**Note**: Frontend currently lacks test framework setup (Jest/Vitest/React Testing Library). Consider adding testing infrastructure for better code reliability.

## Docker Deployment

```bash
# Start all services with Docker
cd condoc-ocr-backend
docker-compose up -d

# Services:
# - postgres: PostgreSQL database
# - redis: Redis for job queue
# - backend: NestJS application
```

### Frontend Docker Build

```bash
# Build frontend Docker image
cd condoc-ocr-frontend
docker build \
  --build-arg VITE_API_BASE_URL=http://localhost:3001 \
  --build-arg VITE_GOOGLE_CLIENT_ID=your_client_id \
  --build-arg VITE_MICROSOFT_CLIENT_ID=your_client_id \
  -t condoc-frontend .

# Run frontend container
docker run -p 80:80 condoc-frontend
```

### CI/CD Deployment

GitHub Actions automatically deploys to:
- **Production Server** (main branch): 188.166.211.113
  - Backend API: https://api.condoc.ai
  - Frontend: https://app.condoc.ai
  - Backoffice: https://backoffice.condoc.ai
- **Development Server** (dev branch): 128.199.120.251
  - Backend API: https://dev-api.condoc.ai
  - Frontend: https://dev.condoc.ai
  - Backoffice: https://dev-backoffice.condoc.ai

Deployment uses SSH to pull latest code and rebuild containers on target servers.
Both servers use **Nginx as reverse proxy** with SSL certificates from Let's Encrypt.

**Deployment Path:** All environments deploy to `/opt/condoc` on their respective servers.

**Server Nginx Configuration:**

All nginx configs are located at `/etc/nginx/sites-available/` with symlinks in `/etc/nginx/sites-enabled/`

*Dev Server (128.199.120.251):*
- `backend` - Reverse proxy: dev-api.condoc.ai → localhost:3001
- `frontend` - Reverse proxy: dev.condoc.ai → localhost:8080
- `backoffice` - Reverse proxy: dev-backoffice.condoc.ai → localhost:8081

*Production Server (188.166.211.113):*
- `backend` - Reverse proxy: api.condoc.ai → localhost:3001
- `frontend` - Reverse proxy: app.condoc.ai → localhost:80
- `backoffice` - Reverse proxy: backoffice.condoc.ai → localhost:8081

All configs include: HTTPS/SSL via Let's Encrypt (auto-renewed), WebSocket support, proxy headers, health checks

**Frontend Docker Architecture:**
- Multi-stage build: Node.js (build) → Nginx (serve)
- Dynamic nginx config selection based on NODE_ENV via `docker-entrypoint.sh`
- Supports both HTTP-only (dev) and HTTPS (production) modes
- Single Dockerfile for both environments (no more Dockerfile.dev)
- Static file serving with Nginx
- Health check with curl
- Environment variables loaded from `.env` file automatically
- `.npmrc` file locks pnpm configuration to prevent CI/CD lockfile mismatches
- Optimized for production deployment

## Performance Optimization

- Bull Queue handles up to 1000 concurrent OCR jobs
- Redis configured with 256MB memory limit and LRU eviction
- Worker polls every second (configurable via WORKER_INTERVAL_MS)
- File upload timeout: 1 minute (reduced from 60 minutes to avoid Cloudflare timeouts)
- OCR processing handled asynchronously via polling
- Cloudflare timeout limits: 100s (free), 600s (pro)
- Use `DISABLE_BULL_QUEUE=true` for faster dev startup

## Security Considerations

- JWT tokens expire after 7 days
- HMAC-SHA256 for webhook signatures
- Role-based access control (super_admin, admin, member)
- Environment variables for sensitive configuration
- HTTPS required in production
- CSP headers for iframe embedding security

## Common Development Tasks

### Adding New API Endpoint
1. Create module/controller/service in `condoc-ocr-backend/src/`
2. Add DTOs for validation
3. Update Swagger documentation
4. Register in app.module.ts

### Database Schema Changes
1. Edit `condoc-ocr-backend/prisma/schema.prisma`
2. Run `pnpm prisma:migrate` to create migration
3. Run `pnpm prisma:generate` to update client
4. Update affected services and DTOs

### Adding New Frontend Component
1. Create component file in appropriate directory (`components/`, `components/pages/`, `components/modals/`)
2. Use TypeScript interfaces for props typing
3. Follow existing naming conventions (PascalCase)
4. Add to exports if it's a reusable component
5. Consider creating icon components in `components/icons/` if needed

### Adding New API Endpoint Integration
1. Update API service class in `lib/api.ts`
2. Add TypeScript interface for request/response data
3. Implement error handling in API method
4. Update components to use new API integration
5. Consider adding loading states and error handling in UI

### Frontend Development Workflow
1. **Development**: Use `pnpm dev` - Vite will auto-find available port
2. **Type Safety**: Run `pnpm type-check` before committing
3. **Code Quality**: Use `pnpm lint:fix` for automatic fixes
4. **Production Build**: `pnpm build` creates optimized bundle in `dist/`
5. **Preview**: `pnpm preview` to test production build locally

### Adding New Document Type
1. Update schema in project settings
2. Add validation in upload flow
3. Update OCR result parsing
4. Add editing interface components

### Implementing New OCR Provider
1. Create provider service in `condoc-ocr-backend/src/ocr/providers/`
2. Implement OCR interface methods
3. Add provider configuration to environment
4. Update OCR service to use new provider

## Important File Locations

### Frontend Core Files
- **API Service**: `lib/api.ts` (20.9 KB) - All backend communication, chunked uploads, retry logic
- **Authentication**: `contexts/AuthContext.tsx` (10.2 KB) - Auth state management, OAuth flows
- **i18n**: `lib/i18n.ts` (24.2 KB) - Thai/English translations (custom implementation)
- **Main App**: `App.tsx` (57.8 KB) - Routing, navigation, workspace/project state
- **Edit Document**: `components/pages/EditDocumentPage.tsx` (184.3 KB) - OCR field editing, ABB integration
- **Documents Page**: `components/pages/DocumentsPage.tsx` (52.0 KB) - Document listing, filtering, batch operations
- **Styles**: `styles.css` (5.2 KB) - Global styles (mobile-optimized with Tailwind CDN)

### Configuration Files
- **Vite Config**: `vite.config.ts` - Build and dev server settings
- **TypeScript**: `tsconfig.json`, `tsconfig.node.json`
- **ESLint**: `eslint.config.js` - Linting rules
- **Docker**: `Dockerfile`, `docker-compose.yml`, `docker-compose.dev.yml`
- **Nginx**: `nginx.conf`, `nginx.dev.conf`, `nginx.hybrid.conf`

## Frontend Architecture Patterns

### Navigation and Dirty State Management
The app uses a custom navigation system with dirty state detection to prevent data loss:

**Navigation Flow:**
```typescript
// App.tsx maintains navigation state
const [editingDocumentInfo, setEditingDocumentInfo] = useState<EnrichedDocument | null>(null);
const [isPageDirty, setIsPageDirty] = useState(false);

// Normal navigation (with dirty check)
const handleNavigateBack = () => {
  if (isPageDirty) {
    setNavigationTarget('home'); // Triggers confirmation modal
  } else {
    setEditingDocumentInfo(null);
  }
};

// Force navigation (bypass dirty check for successful operations like ABB submission)
const handleForceNavigateBack = () => {
  setEditingDocumentInfo(null);
  setIsPageDirty(false);
};
```

**When to use `onForceBack`:**
- After successful API operations (ABB submission, document save)
- When navigating after system-initiated state changes
- To prevent confirmation modals for completed operations

**When to use `onBack`:**
- User-initiated navigation (back button, cancel)
- Navigation that should check for unsaved changes

### Modal Patterns

**Responsive Modal Design:**
```typescript
// Mobile (<768px): Bottom sheet with handle bar
// Desktop (≥768px): Anchored popover with smart positioning

const ConfirmAnchor: React.FC<ConfirmAnchorProps> = ({ anchorEl, open, onClose, onConfirm }) => {
  // Mobile detection
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Desktop: Anchored positioning with flip logic and boundary clamping
  // Mobile: Bottom sheet with drag handle

  // Scroll lock (including parent window for iframe)
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';

      // Notify parent window if in iframe
      if (window.self !== window.top) {
        window.parent.postMessage({ type: 'LOCK_SCROLL' }, '*');
      }
    }
  }, [open]);
};
```

**Parent window must listen for scroll lock messages:**
```javascript
// In parent page (if embedding in iframe)
window.addEventListener('message', (event) => {
  if (event.data.type === 'LOCK_SCROLL') {
    document.body.style.overflow = 'hidden';
  } else if (event.data.type === 'UNLOCK_SCROLL') {
    document.body.style.overflow = '';
  }
});
```

### Session Tracking
App tracks user activity across navigation:
```typescript
// Session state in App.tsx
const [sessionNewDocs, setSessionNewDocs] = useState<Set<string>>(new Set());
const [sessionProcessedDocs, setSessionProcessedDocs] = useState<Set<string>>(new Set());
const [sessionTrashedDocs, setSessionTrashedDocs] = useState<Set<string>>(new Set());

// Used for UI badges and highlighting
// Persists until user dismisses or navigates away from documents page
```

## Known Issues and Solutions

### Cloudflare Timeout
- **Problem**: Cloudflare times out long-running OCR requests
- **Solution**: Implemented async processing with polling mechanism (3-second intervals)

### CORS Issues with iframe Embedding
- **Problem**: Cross-origin restrictions when embedding in external sites
- **Solution**: Configure CSP headers via `VITE_FRAME_ANCESTORS` env variable

### Large File Uploads
- **Problem**: Files >50MB fail to upload
- **Solution**: Automatic chunked upload implementation in `lib/api.ts` (50MB chunks)

### React State Update Timing
- **Problem**: Async setState causes stale state in navigation checks
- **Solution**: Use `onForceBack` callback to bypass async state checks for critical operations

### ABB Integration Common Issues

**Token-Related Issues:**
- **Problem**: Wrong token used for ibox-seller API authentication
- **Root Cause**: Confusion between three different tokens (externalToken, JWT, jobId)
- **Solution**: Use `localStorage.getItem('externalToken')` for BOTH Authorization header and payload token
- **Problem**: Authorization header mismatch with payload token
- **Root Cause**: Backend using JWT instead of externalToken
- **Solution**: Backend must use `body.abbToken` for Authorization header: `Bearer ${body.abbToken}`

**Integration Flow Issues:**
- **Problem**: `/abb/add-tracking` not called after check-status succeeds
- **Root Cause**: Missing `externalToken` in localStorage
- **Solution**: Verify external user logged in via `?token=xxx` URL param
- **Problem**: Type mismatch errors in ABB submission
- **Solution**: Use `convertToSchemaType()` function to convert all values before base64 encoding
- **Problem**: Wrong field names in payload (documentType vs docType)
- **Solution**: Use exact field names from schema: `docType`, `docTypeCode`, `abbToken`

**Debugging Tips:**
- Check browser console for "🔑 Token Debug" logs showing externalToken value
- Check backend logs for "📤 FORWARDING TO IBOX-SELLER API" showing full headers and payload
- Verify Authorization header and payload token are identical
- Ensure externalToken is not undefined/null before making API calls