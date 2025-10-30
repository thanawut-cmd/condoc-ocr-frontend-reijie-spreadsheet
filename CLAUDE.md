# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

ConDoc OCR is a multi-tenant document processing platform with OCR capabilities, consisting of three main components:
- **Backend** (`../condoc-ocr-backend/`): NestJS API server managing workspaces, documents, OCR jobs, and credit-based billing
- **Frontend** (`condoc-ocr-frontend-new/`): React 19 user application for document upload and OCR processing (this repository)
- **Backoffice** (`../condoc-ocr-backoffice-frontend/`): React 19 admin dashboard for system management

## Quick Start Commands

### Development (All Services)
```bash
# Start all services in parallel
cd ../condoc-ocr-backend && pnpm dev &
pnpm dev &
cd ../condoc-ocr-backoffice-frontend && pnpm dev &

# Backend runs on http://localhost:3001
# Frontend runs on http://localhost:5173 (auto-finds available port)
# Backoffice runs on http://localhost:5174
```

### Frontend Commands (This Repository)
```bash
pnpm dev                          # Start dev server (auto-finds available port, default 5173)
pnpm build                        # Build for production
pnpm type-check                   # TypeScript type checking
pnpm lint                         # ESLint code quality checks
pnpm lint:fix                     # Auto-fix linting issues
pnpm preview                      # Preview production build locally
pnpm clean                        # Clean dist and node_modules

# Docker commands
docker-compose up -d              # Run production container on port 8080
docker build -t condoc-frontend . # Build Docker image
docker run -p 8080:80 condoc-frontend # Run container on port 8080
```

### Testing Commands
```bash
# Frontend validation (this repository)
pnpm type-check                   # TypeScript validation only
pnpm lint                         # ESLint code quality checks

# Backend tests (for reference)
cd ../condoc-ocr-backend
pnpm test                         # Run all tests
pnpm test <pattern>               # Run specific test
```

### Backend Commands (for reference)
```bash
cd ../condoc-ocr-backend
pnpm dev                          # Start dev server
DISABLE_BULL_QUEUE=true pnpm dev # Start without Bull Queue (faster startup)
pnpm prisma:generate              # Generate Prisma client
pnpm prisma:migrate               # Run database migrations
pnpm prisma:seed                  # Seed database
pnpm test                         # Run tests
pnpm lint                         # Lint code
pnpm build                        # Build for production
```

### Backoffice Commands (for reference)
```bash
cd ../condoc-ocr-backoffice-frontend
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
├── pages/                    # Main page components (HomePage, DocumentsPage, EditDocumentPage, etc.)
├── modals/                  # Modal components (UploadModal, ProcessingModal, TableModal, etc.)
├── icons/                   # Custom SVG icon components (TableIcon, FileIcon, etc.)
├── animations/              # Animation components (BlurText, FadeContent, etc.)
├── home/                    # Home-specific components
├── ui/                      # UI components (tabs, toggle buttons, etc.)
└── common/                  # Common reusable components
```

**Spreadsheet Editing:**
- **SpreadsheetTable**: Table view for editing multiple documents in a spreadsheet format
- **SpreadsheetCell**: Individual cell component with focused editing
- **TableModal**: Modal for viewing and editing table data
- Auto-scroll to current document/row
- Row height modes: fixed and hug content
- Real-time field updates with optimistic UI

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
- Vite 6.2 with React plugin
- Path alias: `@/` configured to point to `./` directory (all files are at root level, not in `src/`)
- Bundle splitting: vendor chunks (React), API chunks (Axios)
- iframe embedding support with CSP headers via `VITE_FRAME_ANCESTORS`
- Production build without sourcemaps
- Auto-port detection in development mode
- Server runs on all interfaces (host: true) for mobile testing
- Package manager: pnpm with `.npmrc` auto-install-peers=true
- Material-UI components available via @mui packages
- React Spreadsheet library for table editing functionality

**Routing System:**
- Custom routing implementation in `App.tsx` (no React Router)
- State-based navigation using `editingDocumentInfo`, `viewingDocumentInfo`
- Navigation with dirty state detection via `isPageDirty`
- Modal confirmations for unsaved changes
- Force navigation support via `onForceBack` (bypasses dirty check for successful operations)

## Core Technologies

- **Backend**: NestJS, Prisma, PostgreSQL, Redis, Bull Queue, JWT
- **Frontend**: React 19.1.1, TypeScript 5.8, Vite 6.2, Axios 1.11, Tailwind CSS 3.4, Material-UI 7.3.4, React Spreadsheet 0.10.1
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

1. **Token Management (CRITICAL - Dual Token Pattern)**:
   - External user accesses frontend with URL param: `?token=xxx` (externalToken)
   - AuthContext stores it in localStorage: `localStorage.setItem('externalToken', externalToken)`
   - **TWO SEPARATE TOKENS** used for different purposes:

     **Token 1: `externalToken`**
     - Used for ibox-seller API Authorization header: `Bearer {externalToken}`
     - Retrieved via: `localStorage.getItem('externalToken')`
     - Also sent to `/auth/external-token` to get JWT for ConDoc backend auth

     **Token 2: `abbToken` (jobId)**
     - Used ONLY for payload `token` field in `/abb/add-tracking` request
     - Value comes from OCR job processing (jobId)
     - **NO FALLBACK** - must be jobId only

   - **Location**: `EditDocumentPage.tsx:3303-3334`
   - Both tokens sent to backend in request body for `/abb/add-tracking`
   - Backend separates them for different purposes (see backend CLAUDE.md)

2. **Required Field Validation** (NEW - October 2024):
   - **Before ABB submission**, all required fields validated against project schema
   - **Implementation**: `validateRequiredFields()` function (EditDocumentPage.tsx:3365-3445)
   - **Process**:
     1. Reads required fields from project schema JSON
     2. Filters out hidden/auto-filled fields (token, documentType, etc.)
     3. Checks if all required fields have non-empty values
     4. Returns validation results with missing field names
   - **UI Feedback**:
     - Red borders on fields with errors: `border-red-500 border-2 ring-2 ring-red-200` (line 1860)
     - Styled validation modal instead of alert (lines 30-101)
     - Auto-scroll to first error field
     - Clear error highlighting after successful validation
   - **User Experience**: Modal shows Thai field labels for missing fields with "เข้าใจแล้ว กลับไปกรอกข้อมูล" button

3. **Document Locking After Submission** (NEW - October 2024):
   - **Purpose**: Prevent re-submission of documents already sent to ABB
   - **Mechanism**:
     - After successful ABB submission, `abbSubmittedAt` timestamp stored in database
     - Local document state immediately updated (EditDocumentPage.tsx:3275-3299)
     - Parent cache updated via `onUpdateDocumentMetadata` callback (App.tsx:1162-1197)
   - **UI Changes When Locked**:
     - All form fields become read-only (`disabled` attribute)
     - "บันทึกและส่งออก ABB" button hidden
     - Success message displayed with tracking ID
   - **State Synchronization**: Ensures consistency between database, local state, and cached state

4. **Data Transformation** (in `EditDocumentPage.tsx`):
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

5. **ABB Submission Steps**:
   - **STEP 0**: Validate Required Fields - Check all required fields filled (blocks submission if validation fails)
   - **STEP 1**: ABB Authentication - Get fresh token from ABB API
   - **STEP 2**: Send to External - Upload base64-encoded document to ABB
   - **STEP 3**: Check ABB Status - Wait 2 seconds, then check status with retry logic (max 3 attempts, 3s delay for 404)
   - **STEP 4**: Add ABB Tracking - Only if `statusResponse.data.documents` exists and has items
   - **STEP 5**: Update Document State - Set `abbSubmittedAt` and lock document for editing

6. **Backend Endpoints** (in `src/abb/abb.controller.ts`):
   - `POST /abb/check-status`: Proxy to ABB status check API
   - `POST /abb/add-tracking`: Proxy to ibox-seller tracking API
   - **Token handling in backend**:
     - Receives both `abbToken` (jobId) and `externalToken` in request body
     - Authorization header: `Bearer {externalToken}` (for ibox-seller auth)
     - Payload token field: `token: abbToken` (jobId for tracking)
   - Comprehensive logging enabled for debugging (request/response/errors)

7. **Critical Debugging Points**:
   - Verify `externalToken` exists in localStorage before calling `/abb/add-tracking`
   - Verify `jobId` available from OCR processing (becomes `abbToken`)
   - Check console logs for "🔑 Token Debug" showing both token values
   - Check browser console (F12) and backend terminal logs
   - Ensure `hasDocuments` condition passes (looks for `statusResponse.data.documents`)
   - Verify type conversion completes before base64 encoding
   - Confirm Authorization header uses `externalToken`, payload token uses `jobId`
   - Check validation modal appears if required fields missing (not plain alert)
   - Verify red borders show on fields with validation errors

## API Documentation

- Swagger UI: http://localhost:3001/docs (development only)
- All endpoints require JWT authentication except `/health` and auth routes
- Bearer token format: `Authorization: Bearer <token>`
- Idempotency-Key header prevents duplicate OCR jobs

## Testing

### Current Testing Setup
- **Frontend**: TypeScript validation (`pnpm type-check`) and ESLint code quality checks (`pnpm lint`)
- **Backend**: Full test suite available in ../condoc-ocr-backend/

### Testing Commands
```bash
# Frontend validation (this repository)
pnpm type-check              # TypeScript validation only
pnpm lint                    # ESLint code quality checks

# Backend tests (for reference)
cd ../condoc-ocr-backend
pnpm test                    # Run all tests
pnpm test <pattern>          # Run specific test
```

**Note**: Frontend currently lacks test framework setup (Jest/Vitest/React Testing Library). TypeScript validation and ESLint are used for code quality assurance. When adding tests:
- Consider Vitest for unit testing (better Vite integration)
- Use React Testing Library for component testing
- Set up MSW for API mocking in tests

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
docker build \
  --build-arg VITE_API_BASE_URL=http://localhost:3001 \
  --build-arg VITE_GOOGLE_CLIENT_ID=your_client_id \
  --build-arg VITE_MICROSOFT_CLIENT_ID=your_client_id \
  -t condoc-frontend .

# Run frontend container
docker run -p 80:80 condoc-frontend

# Or use docker-compose (runs on port 8080)
docker-compose up -d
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
- HTTP-only mode (SSL handled by reverse proxy)
- Static file serving with Nginx
- Health check endpoint at `/health`
- Environment variables passed as build args
- `.npmrc` file ensures `auto-install-peers=true`
- Optimized for production deployment
- Runs on port 80 inside container, typically mapped to 8080 on host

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

### Frontend Development Workflow (This Repository)
1. **Development**: Use `pnpm dev` - Vite will auto-find available port (default 5173)
2. **Type Safety**: Run `pnpm type-check` before committing
3. **Code Quality**: Use `pnpm lint:fix` for automatic fixes
4. **Production Build**: `pnpm build` creates optimized bundle in `dist/`
5. **Preview**: `pnpm preview` to test production build locally
6. **Docker**: Use `docker-compose up -d` to test production container

### Adding New Frontend Component
1. Create component file in appropriate directory (`components/`, `components/pages/`, `components/modals/`)
2. Use TypeScript interfaces for props typing
3. Follow existing naming conventions (PascalCase)
4. Add to exports if it's a reusable component
5. Consider creating icon components in `components/icons/` if needed

### Adding New API Endpoint Integration
1. Update API service class in `lib/api.ts`
2. Add TypeScript interface for request/response data
3. Implement error handling in API method with retry logic
4. Update components to use new API integration
5. Consider adding loading states and error handling in UI

### Working with ABB Integration
1. Always validate required fields before submission using `validateRequiredFields()`
2. Use dual-token pattern: `externalToken` for Authorization header, `jobId` for payload
3. Update document state with `abbSubmittedAt` after successful submission
4. Use `onUpdateDocumentMetadata` callback to sync parent cache
5. Document becomes read-only after ABB submission

### Backend Development Tasks
For backend-related tasks, refer to `../condoc-ocr-backend/CLAUDE.md`:
1. **Adding New API Endpoint**: Create module/controller/service in backend
2. **Database Schema Changes**: Edit Prisma schema and run migrations
3. **OCR Provider Implementation**: Add provider service in backend

### Debugging and Development Tips

**Console Debugging:**
- Frontend uses extensive console logging for debugging (search for `console.log`)
- Key debug patterns: `🔑 Token Debug`, `📤 API Request`, `📥 API Response`
- Use browser dev tools to monitor network requests and JWT tokens

**Common Development Issues:**
- **Port conflicts**: Vite auto-detects available ports, note the actual port on startup
- **CORS issues**: Ensure backend CORS allows your frontend origin
- **Token refresh failures**: Check localStorage for valid tokens, clear if stuck
- **Chunked upload timeouts**: Large files >50MB are split automatically
- **Mobile testing**: Use `host: true` in vite config to test on mobile devices

**Environment Variables:**
- All frontend env vars must be prefixed with `VITE_`
- Env vars are embedded at build time for production
- Use `.env.example` as template for required variables

## Form Validation System

### Schema-Based Required Field Validation

**Purpose**: Validate that all required fields are filled before allowing document submission (especially for ABB integration).

**Implementation** (`EditDocumentPage.tsx:3365-3445`):
```typescript
const validateRequiredFields = (): {
  isValid: boolean;
  missingFields: string[];
  missingFieldsSet: Set<string>
} => {
  // 1. Read required fields from project schema JSON
  let requiredFields: string[] = [];
  if (projectSchema) {
    // Handle multiple schema structures (array vs object, nested properties)
    if (Array.isArray(projectSchema) && projectSchema[0]?.items?.required) {
      requiredFields = projectSchema[0].items.required;
    } else if (projectSchema.items?.required) {
      requiredFields = projectSchema.items.required;
    }
    // ... other schema variations
  }

  // 2. Filter out hidden/auto-filled fields
  const fieldsToValidate = requiredFields.filter(field => !shouldHideField(field));

  // 3. Check each field for non-empty values
  const missingFields: string[] = [];
  const missingFieldsSet = new Set<string>();
  const dataToCheck = scannedData[0] || {};

  for (const requiredField of fieldsToValidate) {
    const value = dataToCheck[requiredField];
    if (value === undefined || value === null || value === '') {
      missingFields.push(requiredField);
      missingFieldsSet.add(requiredField);
    }
  }

  return { isValid: missingFields.length === 0, missingFields, missingFieldsSet };
};
```

**UI Components**:

1. **ValidationErrorModal** (lines 30-101):
   - Red-themed modal with warning icon
   - Lists all missing fields with Thai labels
   - "เข้าใจแล้ว กลับไปกรอกข้อมูล" confirmation button
   - Uses `ReactDOM.createPortal()` for proper z-index handling
   - Replaces plain `alert()` for better UX

2. **Field Error Highlighting** (line 1860):
   ```typescript
   <div className={`bg-gray-50 border rounded-md focus-within:ring-2 transition-colors ${
     validationErrors.has(fieldName)
       ? 'border-red-500 border-2 ring-2 ring-red-200'  // Error state
       : 'border-gray-200 focus-within:ring-blue-500'   // Normal state
   }`}>
   ```

3. **Auto-scroll to First Error** (lines 4141-4147):
   ```typescript
   setTimeout(() => {
     const firstErrorField = document.querySelector(
       `[data-field-name="${validation.missingFields[0]}"]`
     );
     if (firstErrorField) {
       firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
     }
   }, 100);
   ```

**Usage**:
- Called before showing ABB confirmation modal
- Prevents submission if validation fails
- Clears error state after successful validation
- Works with any project schema (dynamic field list)

## Important File Locations

### Frontend Core Files
- **API Service**: `lib/api.ts` (~21KB) - All backend communication, chunked uploads, retry logic
- **Authentication**: `contexts/AuthContext.tsx` (~10KB) - Auth state management, OAuth flows
- **i18n**: `lib/i18n.ts` (~24KB) - Thai/English translations (custom implementation)
- **Main App**: `App.tsx` (~60KB) - Routing, navigation, workspace/project state, document cache management
- **Edit Document**: `components/pages/EditDocumentPage.tsx` (~184KB) - OCR field editing, ABB integration, validation system
- **Documents Page**: `components/pages/DocumentsPage.tsx` (~52KB) - Document listing, filtering, batch operations
- **Styles**: `styles.css` (~5KB) - Global styles (mobile-optimized with Tailwind CSS)

### Key Code Sections in EditDocumentPage.tsx
- **Lines 30-101**: ValidationErrorModal component
- **Lines 1860**: Field error highlighting with red borders
- **Lines 2359-2362**: Validation modal state
- **Lines 3275-3299**: Document state update after ABB submission (sets abbSubmittedAt, locks document)
- **Lines 3303-3334**: Dual-token pattern for ABB tracking (externalToken + jobId)
- **Lines 3365-3445**: validateRequiredFields() function
- **Lines 4131-4171**: Validation execution before ABB submission
- **Lines 4280-4284**: ValidationErrorModal JSX

### Key Code Sections in App.tsx
- **Lines 229-230**: Document interface with abbSubmittedAt and abbTrackingId fields
- **Lines 1162-1197**: handleUpdateDocumentMetadata() callback for cache updates
- **Line 1446**: onUpdateDocumentMetadata prop passed to EditDocumentPage

### Configuration Files
- **Vite Config**: `vite.config.ts` - Build and dev server settings with CSP headers
- **TypeScript**: `tsconfig.json`, `tsconfig.node.json`, `vite-env.d.ts`
- **ESLint**: `eslint.config.js` - Linting rules with React/TypeScript support
- **Tailwind**: `tailwind.config.js`, `postcss.config.js` - CSS utility framework
- **Docker**: `Dockerfile`, `docker-compose.yml`, `Dockerfile.dev` - Container setup
- **Nginx**: `nginx.conf` - Reverse proxy configuration for production
- **Environment**: `.env.example` - Environment variable template
- **Package Manager**: `.npmrc` - pnpm configuration with auto-install-peers

## Recent Updates and Improvements

### Latest Changes - Responsive Design and UI Enhancements
- Implemented responsive document title width using fraction classes for better mobile/desktop experience
- Adjusted padding and spacing for improved mobile usability
- Enhanced scroll-based visibility for floating back button
- Optimized document card layouts for different screen sizes
- Added spreadsheet-style table editing for batch document processing
- Implemented TableModal for detailed table data viewing and editing
- Added SpreadsheetCell component for focused cell editing with auto-scroll

### October 2024 - ABB Integration and Validation Enhancements

**1. Dual-Token Pattern for ABB Integration**
- **Problem**: Token confusion causing ABB tracking failures
- **Solution**: Separated token responsibilities:
  - `externalToken`: For ibox-seller API Authorization header
  - `jobId` (as `abbToken`): For payload token field
- **Files Modified**:
  - `EditDocumentPage.tsx:3303-3334` (frontend token handling)
  - `lib/api.ts:463-478` (API service interface)
  - Backend: `abb.controller.ts:166-251` (token separation)
- **Impact**: ABB tracking now works reliably with correct authentication

**2. Required Field Validation System**
- **Added**: Schema-based validation before ABB submission
- **Features**:
  - Reads required fields dynamically from project schema
  - Filters out hidden/auto-filled fields
  - Shows styled modal with missing field list (Thai labels)
  - Red border highlighting on error fields
  - Auto-scroll to first error
- **Files Modified**:
  - `EditDocumentPage.tsx:30-101` (ValidationErrorModal component)
  - `EditDocumentPage.tsx:3365-3445` (validateRequiredFields function)
  - `EditDocumentPage.tsx:1860` (error field styling)
  - `EditDocumentPage.tsx:4131-4171` (validation execution)
- **Impact**: Prevents incomplete data submission to ABB, better user experience

**3. Document Lock After ABB Submission**
- **Problem**: Users could re-edit and re-send documents already submitted to ABB
- **Solution**: Document state management with cache synchronization
  - Set `abbSubmittedAt` timestamp after successful submission
  - Update local state immediately
  - Update parent cache via callback
  - Make all fields read-only
  - Hide submit button
- **Files Modified**:
  - `App.tsx:229-230` (Document interface with abbSubmittedAt field)
  - `App.tsx:1162-1197` (handleUpdateDocumentMetadata callback)
  - `App.tsx:1446` (prop passing to EditDocumentPage)
  - `EditDocumentPage.tsx:3275-3299` (state update after submission)
- **Impact**: Prevents accidental re-submission and data corruption

**Key Learnings**:
- Always update both local state AND parent cache for consistency
- Use callbacks for child-to-parent state updates
- Validate data at the UI layer before sending to external APIs
- Clear visual feedback (modals, borders, scrolling) improves UX significantly
- Git history is valuable for understanding original working implementations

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

**Token-Related Issues (FIXED - October 2024):**
- **Problem**: Wrong token used for ibox-seller API authentication
- **Root Cause**: Confusion between three different tokens (externalToken, JWT, jobId)
- **Solution**: Implemented **dual-token pattern** (EditDocumentPage.tsx:3303-3334, abb.controller.ts:237-251):
  - `externalToken` from localStorage for Authorization header
  - `jobId` as `abbToken` for payload token field (NO fallback)
  - Both sent to backend, backend separates them for different purposes
- **Historical Note**: Originally both used `externalToken`, then incorrectly changed to use JWT/mixed tokens, now correctly uses dual-token pattern

**Document Re-submission Issue (FIXED - October 2024):**
- **Problem**: Users could re-edit and re-submit documents already sent to ABB
- **Root Cause**: Document cache in App.tsx not updated with `abbSubmittedAt` after submission
- **Solution**:
  - Created `handleUpdateDocumentMetadata()` callback in App.tsx:1162-1197
  - EditDocumentPage calls this after successful ABB submission (lines 3275-3299)
  - Updates both local state and parent cache immediately
  - Fields become read-only, submit button hidden when `abbSubmittedAt` exists

**Validation Issues (FIXED - October 2024):**
- **Problem**: No validation before ABB submission, could send incomplete data
- **Root Cause**: Missing required field validation logic
- **Solution**:
  - Created `validateRequiredFields()` function (EditDocumentPage.tsx:3365-3445)
  - Validates all required fields from schema before showing confirmation
  - Filters out hidden/auto-filled fields to avoid false positives
- **Problem**: Poor UX - plain `alert()` with no visual feedback on errors
- **Solution**:
  - Created `ValidationErrorModal` component (lines 30-101) with styled design
  - Added red border styling for error fields: `border-red-500 border-2 ring-2 ring-red-200`
  - Auto-scroll to first error field
  - Modal shows Thai field labels for missing fields

**Integration Flow Issues:**
- **Problem**: `/abb/add-tracking` not called after check-status succeeds
- **Root Cause**: Missing `externalToken` or `jobId` in localStorage/state
- **Solution**:
  - Verify external user logged in via `?token=xxx` URL param
  - Ensure OCR processing completed (provides jobId)
  - Check console for "🔑 Token Debug" logs
- **Problem**: Type mismatch errors in ABB submission
- **Solution**: Use `convertToSchemaType()` function to convert all values before base64 encoding
- **Problem**: Wrong field names in payload (documentType vs docType)
- **Solution**: Use exact field names from schema: `docType`, `docTypeCode`

**Debugging Tips:**
- Check browser console for "🔑 Token Debug" logs showing both token values
- Check backend logs for "📤 FORWARDING TO IBOX-SELLER API" showing full headers and payload
- Verify Authorization header uses `externalToken`, payload token uses `jobId`
- Ensure both tokens are not undefined/null before making API calls
- Check validation modal displays if required fields missing (not plain alert)
- Verify red borders appear on fields with validation errors
- Confirm document becomes read-only after successful ABB submission