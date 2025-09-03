# 🎨 ConDoc OCR Frontend - Detailed Documentation

## 📱 **Application Overview**

ConDoc OCR Frontend เป็น Progressive Web Application ที่พัฒนาด้วย React 19 และ TypeScript เพื่อให้ผู้ใช้สามารถอัปโหลด สแกน และจัดการเอกสารผ่าน OCR system ได้อย่างง่ายดายและมีประสิทธิภาพ

### **✨ Key Features**
- **📤 Document Upload**: Drag & drop, camera capture, file browser
- **🔍 Real-time OCR**: Live processing status with progress tracking
- **📊 Document Management**: Create, edit, delete, restore documents
- **👥 Multi-workspace**: Team collaboration with workspace switching  
- **🔐 OAuth Authentication**: Google & Microsoft sign-in
- **🌐 Multi-language**: Thai (ไทย) and English support
- **💳 Credit System**: Real-time usage tracking and billing
- **📱 Responsive Design**: Mobile-first with adaptive layouts
- **📄 Export Features**: CSV download of OCR results
- **✏️ Inline Editing**: Edit document names and OCR results directly

---

## 🛠️ **Technical Stack**

### **Core Framework**
- **React 19.1.1**: Latest React with concurrent features and automatic batching
- **TypeScript**: Full type safety throughout the application
- **Vite 6.2.0**: Lightning-fast development server and build tool
- **Custom CSS**: Tailwind-inspired utility classes with custom design system

### **Libraries & Tools**
- **Axios 1.11.0**: HTTP client with request/response interceptors
- **React Context**: State management for authentication and app state
- **Vite**: Module bundler with hot reload and optimized builds
- **TypeScript**: Static type checking and IntelliSense support

### **Development Tools**
- **ESLint**: Code linting with TypeScript rules
- **Vite Dev Server**: Hot reload with instant feedback
- **TypeScript Compiler**: Real-time type checking
- **Responsive Design**: Mobile-first CSS with breakpoint system

---

## 🏗️ **Project Structure**

```
condoc-ocr-frontend/
├── components/                 # Reusable UI components
│   ├── animations/            # Animation components
│   │   ├── BlurText.tsx       # Text blur animation
│   │   ├── FadeContent.tsx    # Fade in/out transitions
│   │   └── SpotlightCard.tsx  # Card hover effects
│   │
│   ├── home/                  # Home page specific components
│   │   ├── FileUpload.tsx     # Drag & drop file upload
│   │   ├── Home.tsx           # Main home component
│   │   ├── RecentDocuments.tsx # Document list with actions
│   │   └── Sidebar.tsx        # Navigation sidebar
│   │
│   ├── icons/                 # SVG icon components
│   │   ├── CheckIcon.tsx      # Success indicators
│   │   ├── FileIcon.tsx       # Document type icons
│   │   ├── DownloadIcon.tsx   # Export actions
│   │   └── [40+ icon components]
│   │
│   ├── modals/                # Modal dialog components  
│   │   ├── LogoutModal.tsx    # User logout confirmation
│   │   ├── OcrModal.tsx       # OCR processing dialog
│   │   ├── ProcessingModal.tsx # Job progress tracking
│   │   ├── UploadModal.tsx    # File upload interface
│   │   └── RestoreProjectSelectionModal.tsx
│   │
│   ├── pages/                 # Full page components
│   │   ├── DocumentsPage.tsx  # Document listing page
│   │   ├── EditDocumentPage.tsx # Document editor with OCR results
│   │   ├── HomePage.tsx       # Dashboard/landing page
│   │   ├── ProjectsPage.tsx   # Project management
│   │   ├── TrashPage.tsx      # Deleted documents
│   │   └── ViewDocumentPage.tsx # Read-only document view
│   │
│   ├── Header.tsx             # App header with navigation
│   ├── Login.tsx              # Authentication page
│   ├── UserProfile.tsx        # User account management
│   ├── WorkspaceModal.tsx     # Workspace creation/editing
│   └── [Additional components]
│
├── contexts/                   # React Context providers
│   └── AuthContext.tsx        # Authentication state management
│
├── lib/                       # Utilities and services
│   ├── api.ts                 # API client with interceptors
│   └── i18n.ts               # Internationalization setup
│
├── App.tsx                    # Main application component
├── index.tsx                  # Application entry point
├── styles.css                 # Global styles and CSS variables
└── metadata.json             # App metadata and configuration
```

---

## 🎨 **UI/UX Design System**

### **Color Palette**
```css
/* Primary Colors */
--primary-50: #eff6ff;
--primary-500: #3b82f6;
--primary-600: #2563eb;

/* Status Colors */
--success: #10b981;
--warning: #f59e0b;
--error: #ef4444;

/* Neutrals */
--gray-50: #f9fafb;
--gray-100: #f3f4f6;
--gray-900: #111827;
```

### **Typography Scale**
- **Headings**: Inter font family with consistent sizing
- **Body Text**: Optimized line heights for readability
- **Responsive**: Fluid typography that scales with screen size

### **Component Library**
- **Buttons**: Primary, secondary, danger variants
- **Forms**: Consistent input styling with validation states
- **Cards**: Document cards with hover states and actions
- **Modals**: Centered overlays with backdrop blur
- **Navigation**: Responsive sidebar and mobile menu

---

## 📡 **API Integration**

### **API Client Configuration**
```typescript
// lib/api.ts
class ApiService {
  private client = axios.create({
    baseURL: 'http://localhost:3001',
    timeout: 10000,
    withCredentials: true,
  });

  // Automatic token refresh
  // Request/response interceptors
  // Error handling
}
```

### **Key API Methods**
```typescript
// Authentication
loginWithEmail(email, password)
getUserProfile()
logout()

// Document Management
uploadDocument(projectId, file, meta)
getProjectDocuments(projectId)
updateDocumentName(projectId, documentId, name)
softDeleteDocument(projectId, documentId)

// OCR Processing  
createOcrJob(projectId, documentId, file)
getOcrJobStatus(jobId)
getDocumentOcrResults(documentId)
updateDocumentOcrResults(documentId, data)

// Workspace Management
getUserWorkspaces()
getWorkspaceCredits(workspaceId)
getWorkspaceProjects(workspaceId)
```

---

## 🔐 **Authentication Flow**

### **OAuth Integration**
```typescript
// Google OAuth
const handleGoogleLogin = () => {
  window.location.href = apiService.getGoogleAuthUrl();
};

// Microsoft OAuth  
const handleMicrosoftLogin = () => {
  window.location.href = apiService.getMicrosoftAuthUrl();
};

// Token Management
const authContext = {
  user: User | null,
  login: (tokens) => setTokens(tokens),
  logout: () => clearTokens(),
  isAuthenticated: () => !!getAccessToken()
};
```

### **Route Protection**
```typescript
// Protected routes require authentication
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Login />;
};
```

---

## 📱 **Responsive Design**

### **Breakpoints**
```css
/* Mobile First Approach */
/* Small devices (phones) */
@media (min-width: 640px) { /* sm */ }

/* Medium devices (tablets) */  
@media (min-width: 768px) { /* md */ }

/* Large devices (desktops) */
@media (min-width: 1024px) { /* lg */ }

/* Extra large devices */
@media (min-width: 1280px) { /* xl */ }
```

### **Adaptive Components**
- **Navigation**: Collapsible sidebar on mobile
- **Document Cards**: Grid layout adjusts to screen size
- **Modals**: Full-screen on mobile, centered on desktop
- **Upload Areas**: Touch-friendly targets on mobile

---

## 📄 **Document Processing Features**

### **File Upload**
```typescript
// Multiple upload methods
const uploadMethods = {
  dragDrop: 'Drag files directly into upload area',
  fileInput: 'Click to browse and select files',  
  camera: 'Capture documents with device camera',
  paste: 'Paste images from clipboard'
};

// Supported formats
const supportedTypes = [
  'application/pdf',
  'image/jpeg', 
  'image/png',
  'image/heic'
];
```

### **OCR Results Display**
```typescript
// Editable table component
<ScannedDataForm
  data={scannedData}
  onDataChange={handleDataChange}
  isLoading={isLoadingOcrData}
/>

// Export functionality
const downloadCSV = (docName, documentId) => {
  // Fetch OCR results and convert to CSV
  // Trigger download with proper filename
};
```

### **Document Management**
- **Inline Editing**: Click to edit document names
- **Bulk Actions**: Select multiple documents for operations  
- **Status Tracking**: Real-time OCR processing progress
- **Version History**: Track changes and modifications
- **Soft Delete**: Restore accidentally deleted documents

---

## ⚡ **Performance Optimizations**

### **Code Splitting**
- **Lazy Loading**: Components loaded on demand
- **Route Splitting**: Separate bundles per page
- **Dynamic Imports**: Reduce initial bundle size

### **State Management**  
- **Context API**: Efficient state updates
- **Local State**: Component-level state for UI
- **Memoization**: Prevent unnecessary re-renders

### **Asset Optimization**
- **Image Compression**: Optimized file formats
- **Bundle Analysis**: Vite bundle analyzer
- **Tree Shaking**: Remove unused code
- **Minification**: Production build optimization

---

## 🌐 **Internationalization (i18n)**

### **Language Support**
```typescript
// lib/i18n.ts
const translations = {
  en: {
    'homePage.title': 'Recent Documents',
    'upload.dragDrop': 'Drag files here to upload',
    'status.processing': 'Processing...'
  },
  th: {
    'homePage.title': 'เอกสารล่าสุด',
    'upload.dragDrop': 'ลากไฟล์มาที่นี่เพื่ออัปโหลด',
    'status.processing': 'กำลังประมวลผล...'
  }
};

const t = (key: string, vars?: Record<string, any>) => {
  // Translation function with variable interpolation
};
```

### **Dynamic Language Switching**
- **Real-time**: Change language without page reload
- **Persistence**: Remember user's language preference
- **Fallbacks**: Default to English if translation missing
- **Pluralization**: Handle singular/plural forms correctly

---

## 🧪 **Development Workflow**

### **Local Development**
```bash
# Install dependencies
pnpm install

# Start development server (port 5173)
pnpm dev

# Type checking
pnpm type-check

# Linting
pnpm lint
pnpm lint:fix

# Production build
pnpm build

# Preview production build
pnpm preview
```

### **Development Features**
- **Hot Module Replacement**: Instant updates during development
- **Error Overlays**: Display TypeScript errors in browser
- **Source Maps**: Debug original TypeScript code
- **Auto-refresh**: Automatic browser refresh on file changes

---

## 🏗️ **Build & Deployment**

### **Production Build**
```bash
# Create optimized production build
pnpm build

# Output: dist/ directory with:
# - Minified JavaScript bundles
# - Optimized CSS files  
# - Compressed images and assets
# - Service worker for PWA features
```

### **Environment Configuration**
```bash
# .env (development)
VITE_API_BASE_URL=http://localhost:3001
VITE_GOOGLE_CLIENT_ID=your_dev_client_id

# .env.production  
VITE_API_BASE_URL=https://api.yourdomain.com
VITE_GOOGLE_CLIENT_ID=your_prod_client_id
```

### **Docker Support**
```dockerfile
# Multi-stage build for production
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
```

---

## 📊 **Monitoring & Analytics**

### **Performance Monitoring**
- **Core Web Vitals**: LCP, FID, CLS tracking
- **Bundle Size**: Monitor JavaScript bundle sizes
- **Load Times**: Track page load performance
- **Error Tracking**: Capture and report client errors

### **User Experience Metrics**
- **User Flows**: Track document upload → OCR → export
- **Conversion Rates**: Successful document processing
- **Usage Patterns**: Most used features and workflows
- **Performance**: API response times from user perspective

---

## 🔧 **Configuration Files**

### **TypeScript Configuration**
```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

### **Vite Configuration**
```typescript
// vite.config.ts
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          api: ['axios']
        }
      }
    }
  }
});
```

---

## 🚀 **Getting Started**

### **Prerequisites**
- Node.js 18+ 
- pnpm package manager
- Modern web browser with ES2020 support

### **Quick Start**
```bash
# Clone and setup
git clone <repository-url>
cd condoc-ocr-frontend

# Install dependencies  
pnpm install

# Configure environment
cp .env.example .env
# Edit .env with your API endpoints

# Start development server
pnpm dev

# Visit http://localhost:5173
```

### **Environment Variables**
```bash
# Required
VITE_API_BASE_URL=http://localhost:3001

# Optional OAuth  
VITE_GOOGLE_CLIENT_ID=your_google_client_id
VITE_MICROSOFT_CLIENT_ID=your_microsoft_client_id
```

---

**🎨 Modern React Frontend for Enterprise Document Processing**  
*Built with performance, accessibility, and user experience in mind*