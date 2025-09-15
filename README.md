# ConDoc OCR Frontend

AI-powered document scanning and processing application built with React, TypeScript, and Vite.

## Features

- 🔐 **OAuth Authentication** - Google and Microsoft login
- 📁 **Workspace Management** - Multi-tenant workspace support
- 📄 **Document Processing** - PDF and image OCR with Thai language support
- 💳 **Credit System** - Usage-based credit tracking
- 📱 **Mobile-First Design** - Responsive mobile web application
- 🎯 **Real-time Updates** - Live OCR job status tracking

## Tech Stack

- **Frontend**: React 19 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **HTTP Client**: Axios
- **Authentication**: OAuth 2.0 (Google, Microsoft)

## Prerequisites

- Node.js 18+ or pnpm
- Backend API server running (ConDoc OCR Backend)

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd condoc-ocr-frontend
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Environment Configuration**
   ```bash
   cp .env.example .env
   ```
   
   Update `.env` with your configuration:
   ```env
   VITE_API_BASE_URL=http://localhost:3001
   VITE_GOOGLE_CLIENT_ID=your_google_client_id
   VITE_MICROSOFT_CLIENT_ID=your_microsoft_client_id
   ```

4. **Start development server**
   ```bash
   pnpm dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:5173`

## Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm preview` - Preview production build
- `pnpm type-check` - Run TypeScript type checking
- `pnpm lint` - Run ESLint
- `pnpm lint:fix` - Fix ESLint errors automatically
- `pnpm clean` - Clean build artifacts and node_modules

## Project Structure

```
src/
├── components/          # Reusable React components
│   ├── icons/          # SVG icon components
│   ├── modals/         # Modal dialogs
│   ├── pages/          # Page components
│   └── OAuth/          # Authentication components
├── contexts/           # React contexts (Auth, etc.)
├── lib/               # Utilities and API client
│   ├── api.ts         # API service layer
│   └── i18n.ts        # Internationalization
├── App.tsx            # Main application component
└── index.tsx          # Application entry point
```

## Key Features

### Authentication Flow
1. OAuth login with Google/Microsoft
2. JWT token management with refresh
3. Automatic token renewal

### Document Processing
1. File upload (PDF, JPG, PNG)
2. Automatic page count detection
3. Credit calculation based on pages
4. OCR job creation and monitoring
5. Real-time status updates

### Workspace Management
1. Multi-workspace support
2. Project organization
3. Credit tracking per workspace
4. User permissions and roles

## API Integration

The frontend communicates with the ConDoc OCR Backend API:

- **Authentication**: `/auth/*`
- **Workspaces**: `/workspaces/*`
- **Projects**: `/projects/*`
- **Documents**: `/projects/:id/documents/*`
- **OCR Jobs**: `/projects/:id/ocr-jobs/*`
- **Credits**: `/workspaces/:id/credits/*`

## Building for Production

```bash
pnpm build
```

The built files will be in the `dist/` directory, ready for deployment to any static hosting service.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend API URL | `http://localhost:3001` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth Client ID | - |
| `VITE_MICROSOFT_CLIENT_ID` | Microsoft OAuth Client ID | - |
| `VITE_APP_NAME` | Application name | `ConDoc OCR` |

## Contributing

1. Follow the existing code style
2. Use TypeScript for all new code
3. Add proper error handling
4. Test your changes thoroughly
5. Update documentation as needed

## Support

For support and questions, contact the Pi R Square development team.# Deploy trigger Tue Sep  9 11:57:34 +07 2025
# Deploy trigger Mon Sep 15 14:19:03 +07 2025
# Deploy trigger Mon Sep 15 15:34:26 +07 2025
