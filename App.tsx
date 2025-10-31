


import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import Login from './components/Login';
import HomePage from './components/pages/HomePage';
import { ProjectIcon } from './components/icons/ProjectIcon';
import ProjectSelectionPage from './components/ProjectSelectionModal';
import WorkspaceSelectionPage from './components/WorkspaceSelectionModal';
import EditDocumentPage from './components/pages/EditDocumentPage';
import { translations } from './lib/i18n';
import { CloseIcon } from './components/icons/CloseIcon';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { apiService } from './lib/api';
import Toast, { ToastType } from './components/Toast';

interface NavigationConfirmationModalProps {
    isOpen: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    t: (key: string) => string;
}

const NavigationConfirmationModal: React.FC<NavigationConfirmationModalProps> = ({ isOpen, onConfirm, onCancel, t }) => {
    useEffect(() => {
        if (isOpen) {
            // Prevent body scroll and save current scroll position
            const scrollY = window.scrollY;
            const scrollX = window.scrollX;

            // Lock both html and body to prevent all scrolling
            document.documentElement.style.overflow = 'hidden';
            document.body.style.position = 'fixed';
            document.body.style.top = `-${scrollY}px`;
            document.body.style.left = `-${scrollX}px`;
            document.body.style.width = '100%';
            document.body.style.height = '100%';
            document.body.style.overflow = 'hidden';

            // Prevent touch move for mobile devices
            const preventTouch = (e: TouchEvent) => {
                e.preventDefault();
            };
            document.body.addEventListener('touchmove', preventTouch, { passive: false });

            return () => {
                // Restore all scroll settings
                document.documentElement.style.overflow = '';
                document.body.style.position = '';
                document.body.style.top = '';
                document.body.style.left = '';
                document.body.style.width = '';
                document.body.style.height = '';
                document.body.style.overflow = '';
                document.body.removeEventListener('touchmove', preventTouch);
                window.scrollTo(scrollX, scrollY);
            };
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const modalContent = (
        <div
            className="bg-black/60 flex items-center justify-center p-4"
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100vw',
                height: '100vh',
                margin: 0,
                zIndex: 9999
            }}
        >
            <div className="bg-white p-6 rounded-2xl shadow-2xl w-full max-w-[26rem]">
                <h2 className="text-2xl font-bold text-gray-900">{t('modals.discardChanges.title')}</h2>
                <p className="text-base text-gray-600 my-4">{t('modals.discardChanges.message')}</p>
                <div className="flex justify-end gap-3">
                    <button onClick={onCancel} className="bg-white text-gray-800 font-semibold py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-100 text-base">
                        {t('modals.discardChanges.cancelButton')}
                    </button>
                    <button onClick={onConfirm} className="bg-red-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-700 text-base">
                        {t('modals.discardChanges.confirmButton')}
                    </button>
                </div>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};

interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmButtonText?: string;
    cancelButtonText?: string;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message, confirmButtonText, cancelButtonText }) => {
    useEffect(() => {
        if (isOpen) {
            // Prevent body scroll and save current scroll position
            const scrollY = window.scrollY;
            const scrollX = window.scrollX;

            // Lock both html and body to prevent all scrolling
            document.documentElement.style.overflow = 'hidden';
            document.body.style.position = 'fixed';
            document.body.style.top = `-${scrollY}px`;
            document.body.style.left = `-${scrollX}px`;
            document.body.style.width = '100%';
            document.body.style.height = '100%';
            document.body.style.overflow = 'hidden';

            // Prevent touch move for mobile devices
            const preventTouch = (e: TouchEvent) => {
                e.preventDefault();
            };
            document.body.addEventListener('touchmove', preventTouch, { passive: false });

            return () => {
                // Restore all scroll settings
                document.documentElement.style.overflow = '';
                document.body.style.position = '';
                document.body.style.top = '';
                document.body.style.left = '';
                document.body.style.width = '';
                document.body.style.height = '';
                document.body.style.overflow = '';
                document.body.removeEventListener('touchmove', preventTouch);
                window.scrollTo(scrollX, scrollY);
            };
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const modalContent = (
        <div
            className="bg-black/60 flex items-center justify-center p-4"
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: '100vw',
                height: '100vh',
                margin: 0,
                zIndex: 9999
            }}
            onClick={onClose}
        >
            <div className="bg-white p-6 rounded-2xl shadow-2xl w-full max-w-[26rem]" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-start mb-4">
                    <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors">
                        <CloseIcon />
                    </button>
                </div>
                <p className="text-base text-gray-600 my-4">{message}</p>
                <div className="flex justify-end gap-3">
                    <button onClick={onClose} className="bg-white text-gray-800 font-semibold py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-100 text-base">
                        {cancelButtonText}
                    </button>
                    <button onClick={onConfirm} className="bg-red-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-700 text-base">
                        {confirmButtonText}
                    </button>
                </div>
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
};


// --- Data Structures ---
export interface User {
  name: string;
  avatarUrl: string;
  sellerId?: string;
}

export interface Uploader {
    name: string;
    initials: string;
}

export interface LineItem {
    id: number;
    Item: string;
    Qty: number;
    Price: string;
    Total: string;
    confidence?: string;
    Confidence?: string;
}

export interface ScannedDataItem {
  id: number;
  [key: string]: any; // Allow for dynamic properties for main fields
  lineItems?: LineItem[];
}

export interface Document {
  name: string;
  scanDate: string; // Represents "Last Modified"
  createdAt: string; // Represents "Upload Time"
  template: string; // The name of the parent template or document type badge
  type: 'document';
  uploader: Uploader;
  status: 'new' | 'saved' | 'trashed';
  pageCount: number;
  deletedAt?: string; // ISO string date
  scannedData?: ScannedDataItem[];
  documentId?: string; // Backend document ID
  ocrJobId?: string; // OCR job ID for tracking
  ocrStatus?: 'queued' | 'running' | 'succeeded' | 'failed'; // OCR processing status
  size?: string | number;
  abbSubmittedAt?: string; // ISO string date when submitted to ABB
  abbTrackingId?: string; // ABB tracking ID
  rawOcrData?: any; // Raw OCR data from API
  ocrData?: any; // Transformed OCR data
  schema?: any; // Schema for the document
}

export interface Template {
  id: string;
  name: string;
  type: 'template'; // This is a folder
  documents: Document[];
}

export interface Project {
    id: string;
    name: string;
    description?: string;
    icon?: React.ReactNode;
    items: (Template | Document)[];
    lastUsed: string;
    documentCount?: number;
}

export interface Workspace {
    id: string;
    name: string;
    avatarUrl: string;
    projects: Project[];
}

// FIX: Add 'workspaceId' to EnrichedDocument to match its usage in the codebase.
export type EnrichedDocument = Document & {
    workspaceId: string;
    workspaceName: string;
    projectName: string;
    projectId: string;
};

// New type for a batch of scanned documents
export interface ScannedBatch {
  id: string;
  status: 'processing' | 'processed' | 'error';
  documents: Document[];
  createdAt: string;
  projectId: string;
}


// --- Mock Data Generation ---
const mockUploaders: Uploader[] = [
    { name: 'Nattira Bam', initials: 'NB' },
    { name: 'Wara Vee', initials: 'WV' },
    { name: 'Piti Sukjai', initials: 'PS' },
    { name: 'Manee Rakdee', initials: 'MR' },
    { name: 'Thanawut Prema', initials: 'TP' },
];

// Helper to format date and time as DD/MM/YYYY - HH:mm
const formatDate = (date: Date): string => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} - ${hours}:${minutes}`;
};


// Helper for Mock Data Generation
const generateDocuments = (
    count: number, 
    projectName: string, 
    namePrefix: string, 
    nameSuffixes: string[], 
    extensions: string[]
): Document[] => {
    const docs: Document[] = [];
    const usedNames = new Set<string>();

    for (let i = 0; i < count; i++) {
        let name;
        // Ensure unique names
        do {
            const suffix = nameSuffixes[Math.floor(Math.random() * nameSuffixes.length)];
            const ext = extensions[Math.floor(Math.random() * extensions.length)];
            const randomNum = String(Math.floor(Math.random() * 900) + 100).padStart(3, '0');
            name = `${namePrefix}_${suffix}_${randomNum}.${ext}`;
        } while (usedNames.has(name));
        usedNames.add(name);

        const date = new Date();
        date.setDate(date.getDate() - Math.floor(Math.random() * 90)); // Random date in the last 90 days
        date.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60)); // Add random time
        const dateStr = formatDate(date);
        
        const isTrashed = Math.random() < 0.1; // 10% chance of being trashed

        const doc: Document = {
            name: name,
            scanDate: dateStr,
            createdAt: dateStr,
            template: projectName, // Template name matches project name
            type: 'document',
            uploader: mockUploaders[Math.floor(Math.random() * mockUploaders.length)],
            status: isTrashed ? 'trashed' : 'saved',
            pageCount: Math.floor(Math.random() * 20) + 1,
            ...(isTrashed && { deletedAt: formatDate(new Date(date.getTime() + 86400000)) }) // Deleted one day after scan
        };
        docs.push(doc);
    }
    return docs;
};

const generateBranchDocuments = (count: number, branchName: string) => 
    generateDocuments(count, branchName, 'doc', ['ใบเสร็จ', 'สัญญา', 'เอกสาร'], ['pdf']);


const mockWorkspaces: Workspace[] = [
    {
        id: 'ws_1',
        name: 'บริษัท คอนด็อค เอไอ จำกัด',
        avatarUrl: 'https://placehold.co/32x32/000000/ffffff?text=C',
        projects: [
            { id: 'proj_1', name: 'ใบเสนอราคา', description: 'เสนอราคาสินค้า/บริการ', items: generateBranchDocuments(10, 'ใบเสนอราคา'), lastUsed: 'ใช้งานล่าสุด 5 นาทีที่แล้ว' },
            { id: 'proj_2', name: 'ใบแจ้งหนี้', description: 'เรียกเก็บเงินลูกค้า', items: generateBranchDocuments(15, 'ใบแจ้งหนี้'), lastUsed: 'ใช้งานล่าสุด 2 ชั่วโมงที่แล้ว' },
            { id: 'proj_3', name: 'ใบเสร็จรับเงิน', description: 'ยืนยันการชำระเงิน', items: generateBranchDocuments(8, 'ใบเสร็จรับเงิน'), lastUsed: 'ใช้งานล่าสุด 1 วันที่แล้ว' },
            { id: 'proj_4', name: 'ใบกำกับภาษี', description: 'เอกสารใช้ยื่นภาษี', items: generateBranchDocuments(12, 'ใบกำกับภาษี'), lastUsed: 'ใช้งานล่าสุด 3 วันที่แล้ว' },
            { id: 'proj_5', name: 'สัญญา/ข้อตกลง', description: 'ข้อตกลงระหว่างคู่สัญญา', items: generateBranchDocuments(5, 'สัญญา/ข้อตกลง'), lastUsed: 'ใช้งานล่าสุด 1 สัปดาห์ที่แล้ว' },
        ]
    }
];

const IS_LOGGED_IN_KEY = 'isUserLoggedIn';
const WORKSPACES_KEY = 'condocWorkspacesState';
const DEFAULT_PROJECT_KEY = 'condocDefaultProjectId';
const DEFAULT_WORKSPACE_KEY = 'condocDefaultWorkspaceId';
const LANGUAGE_KEY = 'condocLanguage';

const NoProjectSelected: React.FC<{ t: (key: string) => string }> = ({ t }) => (
    <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 p-8 h-full">
        <ProjectIcon className="h-24 w-24 text-gray-300 mb-6" />
        <h2 className="text-3xl font-bold text-gray-800">{t('noProjectSelected.title')}</h2>
        <p className="text-lg text-gray-500 mt-2">{t('noProjectSelected.subtitle')}</p>
    </div>
);


const AppContent: React.FC = () => {
  const { user: authUser, isAuthenticated, isLoading, logout } = useAuth();
  
  // Check if we're handling OAuth callback
  const isOAuthCallback = useMemo(() => {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.has('token') || urlParams.has('accessToken') || urlParams.has('error');
  }, []);
  
  const [user, setUser] = useState<User>({ name: 'Nattira Bam', avatarUrl: '' });

  // Update user data when authUser changes
  useEffect(() => {
    if (authUser) {
      console.log('authUser from context:', authUser);
      console.log('authUser.sellerId:', authUser.sellerId);
      console.log('Type of sellerId:', typeof authUser.sellerId);
      console.log('================================');
      
      setUser({
        name: authUser.name,
        avatarUrl: authUser.picture || '',
        sellerId: authUser.sellerId
      });
    }
  }, [authUser]);

  // Global message listener for iframe logout (App level)
  useEffect(() => {
    const handleGlobalMessage = (event: MessageEvent) => {
      console.log('🌐 [APP LEVEL] Message received:', event.data);
      
      if (event.data && event.data.type === 'logout') {
        console.log('🌐 [APP LEVEL] Logout message detected, calling logout...');
        logout();
      }
    };

    window.addEventListener('message', handleGlobalMessage);
    console.log('🌐 [APP LEVEL] Global message listener registered');

    return () => {
      window.removeEventListener('message', handleGlobalMessage);
    };
  }, [logout]);

  // Fallback: Check for external logout signal via localStorage
  useEffect(() => {
    const checkLogoutSignal = () => {
      const logoutSignal = localStorage.getItem('external_logout_signal');
      if (logoutSignal) {
        console.log('🔄 [FALLBACK] External logout signal detected');
        localStorage.removeItem('external_logout_signal');
        logout();
      }
    };

    // Check immediately
    checkLogoutSignal();

    // Poll every second (only for external users)
    let interval: NodeJS.Timeout | null = null;
    if (authUser?.sellerId) {
      interval = setInterval(checkLogoutSignal, 1000);
      console.log('🔄 [FALLBACK] Logout polling started for external user');
    }

    return () => {
      if (interval) {
        clearInterval(interval);
        console.log('🔄 [FALLBACK] Logout polling stopped');
      }
    };
  }, [authUser?.sellerId, logout]);

  // Add test function to simulate external logout
  useEffect(() => {
    (window as any).simulateExternalLogout = () => {
      console.log('🧪 Simulating external logout...');
      localStorage.setItem('external_logout_signal', 'true');
    };
  }, []);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => !!localStorage.getItem(IS_LOGGED_IN_KEY));
  // Always start with project selection page after login
  const [isProjectConfirmed, setIsProjectConfirmed] = useState<boolean>(false);
  const [isWorkspaceConfirmed, setIsWorkspaceConfirmed] = useState<boolean>(() => {
    const hasWorkspace = !!localStorage.getItem(DEFAULT_WORKSPACE_KEY);
    console.log('Initializing isWorkspaceConfirmed:', hasWorkspace, 'Workspace ID:', localStorage.getItem(DEFAULT_WORKSPACE_KEY));
    return hasWorkspace;
  });
  
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspacesLoading, setWorkspacesLoading] = useState<boolean>(false);
  const [workspacesError, setWorkspacesError] = useState<string | null>(null);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(() => {
    return localStorage.getItem(DEFAULT_WORKSPACE_KEY);
  });
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(() => {
    return localStorage.getItem(DEFAULT_PROJECT_KEY);
  });
  const [workspaceCredits, setWorkspaceCredits] = useState<number>(0);
  const [creditsLoading, setCreditsLoading] = useState<boolean>(false);
  
  const [toast, setToast] = useState<{ message: string; type?: ToastType; actionLabel?: string; onAction?: () => void; secondaryActionLabel?: string; onSecondaryAction?: () => void; autoClose?: boolean } | null>(null);
  const [newlyAddedDocsInfo, setNewlyAddedDocsInfo] = useState<{ docIds: string[], projectId: string } | null>(null);
  const [newlyAddedBatchInfo, setNewlyAddedBatchInfo] = useState<{ batchId: string, projectId: string } | null>(null);
  const [viewedDocs, setViewedDocs] = useState<Set<string>>(new Set());

  // Badge state - moved from HomePage to persist across navigation
  // Using documentId instead of name to support duplicate filenames
  const [sessionNewDocs, setSessionNewDocs] = useState<Set<string>>(new Set());
  const [sessionNewBatches, setSessionNewBatches] = useState<Set<string>>(new Set());
  const [sessionProcessedDocs, setSessionProcessedDocs] = useState<Set<string>>(new Set());

  // Track deleted documents per project to persist across navigation
  const [sessionTrashedDocs, setSessionTrashedDocs] = useState<Map<string, Set<string>>>(new Map());

  // State for Edit Pages
  const [editingDocumentInfo, setEditingDocumentInfo] = useState<EnrichedDocument | null>(null);

  // State for Document Navigation (Prev/Next in EditDocumentPage)
  const [documentsForNavigation, setDocumentsForNavigation] = useState<EnrichedDocument[]>([]);
  const [currentDocumentIndex, setCurrentDocumentIndex] = useState<number>(0);

  // State for Dirty Page Check & Navigation Confirmation
  const [isPageDirty, setIsPageDirty] = useState(false);
  const [navigationTarget, setNavigationTarget] = useState<{ type: 'page'; destination: 'home' | 'documents' } | { type: 'switch'; workspaceId: string; projectId: string } | { type: 'logout' } | { type: 'back_to_home' } | { type: 'back_to_project_selection' } | null>(null);
  
  // State for new scanned document batches
  const [scannedBatches, setScannedBatches] = useState<ScannedBatch[]>([]);
  
  // Trigger for refreshing documents
  const [documentsRefreshTrigger, setDocumentsRefreshTrigger] = useState<number>(0);

  // Cache for documents (memory-based, cleared on refresh)
  const [cachedDocuments, setCachedDocuments] = useState<Map<string, Document[]>>(new Map());

  // State for delete confirmation
  const [documentToDelete, setDocumentToDelete] = useState<EnrichedDocument | null>(null);
  const [batchToDelete, setBatchToDelete] = useState<ScannedBatch | null>(null);

  // Update sessionNewDocs when new documents are added
  useEffect(() => {
    if (newlyAddedDocsInfo && selectedProjectId === newlyAddedDocsInfo.projectId) {
      setSessionNewDocs(prev => {
        const newSet = new Set(prev);
        newlyAddedDocsInfo.docIds.forEach(id => newSet.add(id));
        return newSet;
      });
    }
  }, [newlyAddedDocsInfo, selectedProjectId]);

  // Update sessionNewBatches when new batches are added
  useEffect(() => {
    if (newlyAddedBatchInfo && selectedProjectId === newlyAddedBatchInfo.projectId) {
      setSessionNewBatches(prev => {
        const newSet = new Set(prev);
        newSet.add(newlyAddedBatchInfo.batchId);
        return newSet;
      });
    }
  }, [newlyAddedBatchInfo, selectedProjectId]);

  // Reset badge state when project changes
  useEffect(() => {
    setSessionNewDocs(new Set());
    setSessionNewBatches(new Set());
    setSessionProcessedDocs(new Set());
  }, [selectedProjectId]);

  // --- i18n State ---
  const [language, setLanguage] = useState<'th' | 'en'>(() => {
    return (localStorage.getItem(LANGUAGE_KEY) as 'th' | 'en') || 'th';
  });

  const handleSetLanguage = (lang: 'th' | 'en') => {
    setLanguage(lang);
    localStorage.setItem(LANGUAGE_KEY, lang);
  };

  const t = useCallback((key: string, vars: Record<string, string | number> = {}): string => {
    const resolve = (path: string, obj: any): string | undefined => {
        return path.split('.').reduce((prev, curr) => (prev ? prev[curr] : undefined), obj);
    };

    let translation = resolve(key, translations[language]);

    if (!translation) {
        translation = resolve(key, translations.en) || key;
    }
    
    return Object.entries(vars).reduce((acc, [k, v]) => acc.replace(`{${k}}`, String(v)), translation);
  }, [language]);


  const showToast = (message: string, type: ToastType = 'success', actionLabel?: string, onAction?: () => void, secondaryActionLabel?: string, onSecondaryAction?: () => void, autoClose: boolean = true) => {
    setToast({ message, type, actionLabel, onAction, secondaryActionLabel, onSecondaryAction, autoClose });
  };

  // Load workspaces from API
  const loadWorkspaces = async () => {
    if (!isAuthenticated) return;

    console.log('🔄 Loading workspaces...');
    setWorkspacesLoading(true);
    setWorkspacesError(null);

    try {
      // Call real API to get user's workspaces
      const workspacesFromApi = await apiService.getUserWorkspaces();
      console.log('✅ Workspaces loaded from API:', workspacesFromApi);
      
      // Transform API data to match frontend structure
      const transformedWorkspaces: Workspace[] = workspacesFromApi.map((ws: any) => ({
        id: ws.id,
        name: ws.name,
        avatarUrl: `https://placehold.co/32x32/007AFF/ffffff?text=${ws.name.charAt(0)}`,
        projects: ws.projects.map((project: any) => ({
          id: project.id,
          name: project.name,
          description: project.description || '',
          items: [], // Empty for now, will be populated when needed
          icon: <ProjectIcon className="h-5 w-5 text-gray-500"/>,
          lastUsed: new Date(project.createdAt).toLocaleDateString('th-TH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }),
          documentCount: project.documentCount || 0
        }))
      }));
      
      setWorkspaces(transformedWorkspaces);
      
      // Save to localStorage for offline use
      localStorage.setItem(WORKSPACES_KEY, JSON.stringify(transformedWorkspaces));
      
    } catch (error) {
      console.error('❌ Failed to load workspaces from API:', error);
      setWorkspacesError('Failed to load workspaces');
      console.log('📦 Falling back to localStorage...');
      
      // Try to load from localStorage as fallback
      try {
        const savedState = localStorage.getItem(WORKSPACES_KEY);
        if (savedState) {
          const loadedWorkspacesData = JSON.parse(savedState);
          
          // Rehydrate localStorage data with proper typing
          const rehydratedWorkspaces: Workspace[] = loadedWorkspacesData.map((ws: any) => ({
            id: ws.id,
            name: ws.name,
            avatarUrl: ws.avatarUrl,
            projects: (ws.projects || []).map((project: any) => ({
              id: project.id,
              name: project.name,
              description: project.description || '',
              items: project.items || [],
              icon: <ProjectIcon className="h-5 w-5 text-gray-500"/>,
              lastUsed: project.lastUsed || 'N/A',
              documentCount: project.documentCount || 0
            }))
          }));
          
          setWorkspaces(rehydratedWorkspaces);
        } else {
          // Final fallback to mock data only if no localStorage data
          setWorkspaces(mockWorkspaces);
        }
      } catch (localStorageError) {
        console.error('Failed to load from localStorage:', localStorageError);
        setWorkspaces(mockWorkspaces);
      }
    } finally {
      setWorkspacesLoading(false);
    }
  };


  // Load workspace data when authentication status changes
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      loadWorkspaces();
      // Clear project from localStorage (only workspace is persisted)
      localStorage.removeItem(DEFAULT_PROJECT_KEY);
    } else if (!isAuthenticated) {
      // Clear workspace data when not authenticated
      setWorkspaces([]);
      setIsWorkspaceConfirmed(false);
      setIsProjectConfirmed(false);
      setSelectedWorkspaceId(null);
      setSelectedProjectId(null);
    }
  }, [isAuthenticated, isLoading]);

  // Handle auto-selection and default project restoration
  useEffect(() => {
    if (!isAuthenticated || isLoading || workspaces.length === 0) return;

    // Check if we're coming from OAuth callback by looking for cleared URL params
    const isFromOAuthCallback = window.location.search === '' && 
                               sessionStorage.getItem('justLoggedIn') === 'true';
    
    // First try to restore default workspace only (project must be selected manually)
    if (!isFromOAuthCallback) {
        const defaultWorkspaceId = localStorage.getItem(DEFAULT_WORKSPACE_KEY);

        if (defaultWorkspaceId) {
            const workspace = workspaces.find(ws => ws.id === defaultWorkspaceId);
            if (workspace) {
                setSelectedWorkspaceId(workspace.id);
                setIsWorkspaceConfirmed(true);
                // User must select project manually - removed auto-restore project
                return; // Successfully restored workspace, exit early
            }
        }

        // If saved workspace not found, don't clean up immediately
        // as the workspaces might still be loading
        console.log('Could not restore saved workspace, but keeping in localStorage');
    }

    // Auto-selection logic for new/fresh login users
    if (workspaces.length === 1) {
        const singleWorkspace = workspaces[0];
        setSelectedWorkspaceId(singleWorkspace.id);
        setIsWorkspaceConfirmed(true);

        // User must always select project manually (removed auto-project selection)
    }
    
    // Clear the flag after checking
    if (isFromOAuthCallback) {
        sessionStorage.removeItem('justLoggedIn');
    }
  }, [isAuthenticated, isLoading, workspaces]);

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isPageDirty) {
        event.preventDefault();
        // This is required for the prompt to appear in some browsers.
        event.returnValue = ''; 
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isPageDirty]);

  const setWorkspacesState = (updater: (prev: Workspace[]) => Workspace[]) => {
      setWorkspaces(prevWorkspaces => {
          const newWorkspaces = updater(prevWorkspaces);
          
          // Create a serializable version without React nodes for localStorage
          const serializableWorkspaces = newWorkspaces.map(ws => ({
              ...ws,
              projects: ws.projects.map(p => {
                  const { icon, ...rest } = p; // Destructure to remove 'icon'
                  return rest;
              })
          }));

          localStorage.setItem(WORKSPACES_KEY, JSON.stringify(serializableWorkspaces));
          return newWorkspaces;
      });
  };

  const handleLogin = () => {
    // Login is now handled by AuthContext
    // This function is kept for backward compatibility but doesn't need implementation
  };

  const performLogout = async () => {
    await logout();
    localStorage.removeItem(DEFAULT_PROJECT_KEY);
    localStorage.removeItem(DEFAULT_WORKSPACE_KEY);
    setSelectedWorkspaceId(null);
    setSelectedProjectId(null);
    setIsWorkspaceConfirmed(false);
    setIsProjectConfirmed(false);
    setIsLoggedIn(false);
  };
  
  const handleLogout = () => {
    if (isPageDirty && editingDocumentInfo) {
        setNavigationTarget({ type: 'logout' });
        return;
    }
    performLogout();
  };
  
  const handleWorkspaceAndProjectSwitch = (workspaceId: string, projectId: string) => {
     if (isPageDirty && editingDocumentInfo) {
        setNavigationTarget({ type: 'switch', workspaceId, projectId });
    } else {
        setEditingDocumentInfo(null);
        setSelectedWorkspaceId(workspaceId);
        setSelectedProjectId(projectId);
    }
  };
  
  const handleNavigateBack = () => {
    if (isPageDirty && editingDocumentInfo) {
        setNavigationTarget({ type: 'back_to_home' });
    } else {
        setEditingDocumentInfo(null);
    }
  };

  // Force navigate back without checking isDirty (used after successful ABB submission)
  const handleForceNavigateBack = () => {
    setEditingDocumentInfo(null);
    setIsPageDirty(false);
  };

  // Load and cache project documents
  // Mock data storage for simulating OCR progress
  const mockDocumentsRef = useRef<Map<string, any>>(new Map());

  // Function to add mock document (called from ReadyToScanModal)
  const addMockDocument = useCallback((docId: string, filename: string, jobId: string) => {
    const mockDoc = {
      id: docId,
      filename: filename,
      createdAt: new Date().toISOString(),
      pageCount: 1,
      latestOcrJob: {
        jobId: jobId,
        status: 'queued',
        createdAt: new Date().toISOString()
      },
      ocrResults: null
    };
    mockDocumentsRef.current.set(docId, mockDoc);
    console.log(`🎭 MOCK: Added document ${filename} to mock storage`);
  }, []);

  const loadProjectDocuments = useCallback(async (projectId: string, userName: string, projectName: string): Promise<Document[]> => {
    const isMockMode = import.meta.env.VITE_MOCK_MODE === 'true';

    try {
      let documents;

      if (isMockMode) {
        // 🎭 MOCK MODE: Use mock data
        console.log('🎭 MOCK: Loading mock documents...');
        const mockDocs = Array.from(mockDocumentsRef.current.values());

        // Simulate status progression for mock documents
        mockDocs.forEach((doc: any) => {
          if (doc.latestOcrJob) {
            const job = doc.latestOcrJob;
            const now = Date.now();
            const elapsed = now - new Date(job.createdAt).getTime();

            // Simulate status changes over time
            if (job.status === 'queued' && elapsed > 2000) {
              job.status = 'running';
              console.log(`🎭 MOCK: ${doc.filename} -> running`);
            } else if (job.status === 'running' && elapsed > 5000) {
              job.status = 'succeeded';
              // Add mock OCR results
              doc.ocrResults = [
                {
                  ผู้ขาย: 'บริษัท ตัวอย่าง จำกัด',
                  ที่อยู่: '123 ถนนสุขุมวิท กรุงเทพฯ 10110',
                  เลขที่ใบกำกับภาษี: 'INV-2024-001',
                  วันที่: new Date().toLocaleDateString('th-TH'),
                  Items: [
                    { Name: 'สินค้า A', QTY: 2, Price: 100, Total: 200 },
                    { Name: 'สินค้า B', QTY: 1, Price: 150, Total: 150 }
                  ],
                  sum_total: 350
                }
              ];
              console.log(`🎭 MOCK: ${doc.filename} -> succeeded`);
            }
          }
        });

        documents = mockDocs;
      } else {
        // REAL MODE: Call actual API
        documents = await apiService.getProjectDocuments(projectId);
      }

      // Sort documents by createdAt descending (newest first)
      documents.sort((a: any, b: any) => {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      // Helper to format date as DD/MM/YYYY - HH:mm
      const formatDate = (date: Date): string => {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${day}/${month}/${year} - ${hours}:${minutes}`;
      };

      // Transform API documents to match frontend format
      const transformedDocs: Document[] = documents.map((doc: any) => {
        const createdDate = new Date(doc.createdAt);
        const formattedDate = formatDate(createdDate);

        // Get OCR status from latest job
        let ocrStatus: 'queued' | 'running' | 'succeeded' | 'failed' | undefined;
        if (doc.latestOcrJob) {
          ocrStatus = doc.latestOcrJob.status;
        }

        // Determine uploader name: updatedByUser (if exists) > createdByUser > "ไม่ทราบ"
        let uploaderName = 'ไม่ทราบ';
        if (doc.updatedByUser && doc.updatedByUser.name) {
          uploaderName = doc.updatedByUser.name;
        } else if (doc.createdByUser && doc.createdByUser.name) {
          uploaderName = doc.createdByUser.name;
        }

        return {
          name: doc.filename || doc.name,
          scanDate: formattedDate,
          createdAt: formattedDate,
          template: projectName,
          type: 'document' as const,
          uploader: {
            name: uploaderName,
            initials: uploaderName !== 'ไม่ทราบ' ? uploaderName.split(' ').map(n => n[0]).join('').toUpperCase() : '?'
          },
          status: 'saved' as const,
          pageCount: doc.pageCount || 1,
          documentId: doc.id,
          scannedData: doc.ocrResults || [],
          ocrStatus,
          abbSubmittedAt: doc.abbSubmittedAt,
          abbTrackingId: doc.abbTrackingId
        };
      });

      // Update cache
      setCachedDocuments(prev => {
        const newCache = new Map(prev);
        newCache.set(projectId, transformedDocs);
        return newCache;
      });

      return transformedDocs;
    } catch (error) {
      console.error('Failed to load project documents:', error);
      return [];
    }
  }, []);

  const handleBackToProjectSelection = () => {
    if (isPageDirty) {
        setNavigationTarget({ type: 'back_to_project_selection' });
    } else {
        setIsProjectConfirmed(false);
        // Clear project from localStorage when going back
        localStorage.removeItem(DEFAULT_PROJECT_KEY);
    }
  };

  const handleBackToWorkspaceSelection = () => {
    setIsProjectConfirmed(false);
    setIsWorkspaceConfirmed(false);
    setSelectedWorkspaceId(null);
    setSelectedProjectId(null);
    // Clear both from localStorage when going back to workspace selection
    localStorage.removeItem(DEFAULT_PROJECT_KEY);
    localStorage.removeItem(DEFAULT_WORKSPACE_KEY);
  };

  const handleLogoClick = () => {
    // Navigate to workspace selection (home page)
    setIsProjectConfirmed(false);
    setIsWorkspaceConfirmed(false);
    setSelectedWorkspaceId(null);
    setSelectedProjectId(null);
    setEditingDocumentInfo(null);
    // Clear both from localStorage
    localStorage.removeItem(DEFAULT_PROJECT_KEY);
    localStorage.removeItem(DEFAULT_WORKSPACE_KEY);
  };

  // Load workspace credits
  const loadWorkspaceCredits = async (workspaceId: string) => {
    setCreditsLoading(true);
    try {
      const credits = await apiService.getWorkspaceCredits(workspaceId);
      setWorkspaceCredits(credits);
    } catch (error) {
      console.error('Failed to load workspace credits:', error);
      setWorkspaceCredits(0);
    } finally {
      setCreditsLoading(false);
    }
  };

  // Auto-load credits when workspace is selected
  useEffect(() => {
    if (selectedWorkspaceId && isWorkspaceConfirmed) {
      loadWorkspaceCredits(selectedWorkspaceId);
    }
  }, [selectedWorkspaceId, isWorkspaceConfirmed]);

  // Wrapper function to handle document clicks from HomePage
  const handleDocumentClickFromHome = (doc: EnrichedDocument) => {
    // Get all documents from the cache for this project
    const allDocs = cachedDocuments.get(selectedProjectId!) || [];

    console.log('📁 [App] Document cache debug:', {
      projectId: selectedProjectId,
      cacheSize: allDocs.length,
      firstDoc: allDocs[0] ? {
        name: allDocs[0].name,
        id: (allDocs[0] as any).id || (allDocs[0] as any).documentId,
        documentId: (allDocs[0] as any).documentId,
        hasScannedData: !!(allDocs[0] as any).scannedData,
        keys: Object.keys(allDocs[0])
      } : null
    });

    // Find the index of the clicked document
    const index = allDocs.findIndex(d => (d as EnrichedDocument).documentId === doc.documentId);

    // Call handleViewDocument with all parameters
    handleViewDocument(doc, allDocs as EnrichedDocument[], index >= 0 ? index : undefined);
  };

  // Clear any persisted mock data on mount
  useEffect(() => {
    // Clear mock workspaces from localStorage if they contain mock data
    const savedWorkspaces = localStorage.getItem('workspaces');
    if (savedWorkspaces) {
      try {
        const workspaces = JSON.parse(savedWorkspaces);
        const hasMockData = workspaces.some((ws: any) => 
          ws.projects?.some((p: any) => 
            p.name === 'สัญญา/ข้อตกลง' || 
            p.items?.some((item: any) => item.name === 'เอกสารที่สแกน')
          )
        );
        
        if (hasMockData) {
          console.warn('Clearing mock data from localStorage');
          localStorage.removeItem('workspaces');
          // Don't remove selected workspace/project IDs here
        }
      } catch (e) {
        console.error('Error parsing saved workspaces:', e);
      }
    }
    
    // Clear any persisted batch data from localStorage
    localStorage.removeItem('scannedBatches');
    
    // Clear any mock batches from state
    setScannedBatches([]);
  }, []); // Run only once on mount

  const handleWorkspaceSelectionConfirm = (workspaceId: string) => {
    setSelectedWorkspaceId(workspaceId);
    setIsWorkspaceConfirmed(true);
    setIsProjectConfirmed(false); // Reset project confirmation
    setSelectedProjectId(null);
    
    // Save selected workspace
    localStorage.setItem(DEFAULT_WORKSPACE_KEY, workspaceId);
  };
  
  const confirmNavigation = () => {
    if (!navigationTarget) return;

    switch (navigationTarget.type) {
        case 'switch':
            setSelectedWorkspaceId(navigationTarget.workspaceId);
            setSelectedProjectId(navigationTarget.projectId);
            break;
        case 'logout':
            performLogout();
            break;
        case 'back_to_project_selection':
            setIsProjectConfirmed(false);
            // Clear project from localStorage when navigating back
            localStorage.removeItem(DEFAULT_PROJECT_KEY);
            break;
        case 'page': // falls through
        case 'back_to_home':
            break;
    }

    setIsPageDirty(false);
    setNavigationTarget(null);
    setEditingDocumentInfo(null);
  };
  
  const cancelNavigation = () => {
    setNavigationTarget(null);
  };
  
  const handleConfirmProject = (projectId: string, setAsDefault: boolean) => {
    const ws = workspaces.find(w => w.projects.some(p => p.id === projectId));
    if (ws) {
        setSelectedWorkspaceId(ws.id);
        setSelectedProjectId(projectId);
        setIsProjectConfirmed(true);

        // Only save workspace (project selection is not persisted)
        localStorage.setItem(DEFAULT_WORKSPACE_KEY, ws.id);
    }
  };

  const handleStartProcessingBatch = async (files: File[], projectId: string) => {
    // Modal now handles the API calls directly and shows toast
    // This function just triggers refresh

    if (files.length === 0) return;

    // Trigger document refresh after a short delay
    setTimeout(() => {
      setDocumentsRefreshTrigger(prev => prev + 1);
    }, 3000); // Wait 3 seconds for processing to start
  };

  const handleViewBatch = (batch: ScannedBatch) => {
    // Batch viewing is no longer used since we don't create batches
    console.warn('handleViewBatch called but batches are deprecated');
  };

  const handleViewDocument = (doc: EnrichedDocument, allDocs?: EnrichedDocument[], index?: number) => {
    console.log('🔍 [NAV] handleViewDocument called:', {
      docName: doc.name,
      allDocsLength: allDocs?.length,
      index,
      hasNavData: !!(allDocs && index !== undefined)
    });

    // Save documentId for scroll restoration
    if (doc.documentId) {
      sessionStorage.setItem('lastViewedDocumentId', doc.documentId);
    }

    setEditingDocumentInfo(doc);

    // Set navigation context if provided
    if (allDocs && index !== undefined) {
      console.log('✅ [NAV] Setting navigation context:', { docsCount: allDocs.length, index });
      setDocumentsForNavigation(allDocs);
      setCurrentDocumentIndex(index);
    } else {
      console.log('❌ [NAV] Clearing navigation context (no data provided)');
      // Clear navigation if not provided
      setDocumentsForNavigation([]);
      setCurrentDocumentIndex(0);
    }

    // Mark document as viewed using documentId
    if (doc.documentId) {
      setViewedDocs(prev => {
        const newSet = new Set(prev);
        newSet.add(doc.documentId!);
        return newSet;
      });
    }
  };

  // Navigate to a specific document by index
  const handleNavigateToDocument = (index: number) => {
    if (index >= 0 && index < documentsForNavigation.length) {
      const targetDoc = documentsForNavigation[index];
      setEditingDocumentInfo(targetDoc);
      setCurrentDocumentIndex(index);

      // Don't mark as viewed when navigating with Prev/Next
      // Documents are only marked as viewed when first opened via handleViewDocument
      // This preserves "New" badges during navigation within Edit session
    }
  };

  
  const handleSaveDocument = (doc: Document) => {
      const { projectId } = editingDocumentInfo || {};
      if (!projectId) return;

      setWorkspacesState(prev => prev.map(ws => ({
          ...ws,
          projects: ws.projects.map(p => {
              if (p.id === projectId) {
                  const updatedItems = p.items.map(item => {
                      // FIX: When creating the updated document object inline, its `status` type could be widened
                      // to a generic `string` by TypeScript. By creating an explicitly typed `Document` constant
                      // first, we ensure the `status` property retains its specific literal type ('saved').
                      if (item.type === 'document' && item.name === editingDocumentInfo?.name) {
                          const savedDoc: Document = { ...doc, status: 'saved' };
                          return savedDoc;
                      }
                      return item;
                  });
                  return { ...p, items: updatedItems };
              }
              return p;
          })
      })));
      setEditingDocumentInfo(null);
      setNewlyAddedDocsInfo({ docIds: doc.documentId ? [doc.documentId] : [], projectId });
      showToast(t('toasts.docSaved'));
  };

  // Update document metadata in cache (e.g., after ABB submission)
  const handleUpdateDocumentMetadata = (documentId: string, updates: Partial<EnrichedDocument>) => {
    const { projectId } = editingDocumentInfo || {};
    if (!projectId) return;

    console.log('📝 Updating document metadata in cache:', { documentId, updates });

    setWorkspacesState(prev => prev.map(ws => ({
      ...ws,
      projects: ws.projects.map(p => {
        if (p.id === projectId) {
          const updatedItems = p.items.map(item => {
            if (item.type === 'document' && item.documentId === documentId) {
              const updatedDoc = { ...item, ...updates };
              console.log('✅ Updated document in workspacesState:', updatedDoc);
              return updatedDoc;
            }
            return item;
          });
          return { ...p, items: updatedItems };
        }
        return p;
      })
    })));

    // Update cachedDocuments Map
    setCachedDocuments(prev => {
      const newCache = new Map(prev);
      const projectDocs = newCache.get(projectId);
      if (projectDocs) {
        const updatedDocs = projectDocs.map(doc =>
          doc.documentId === documentId ? { ...doc, ...updates } : doc
        );
        newCache.set(projectId, updatedDocs);
        console.log('✅ Updated document in cachedDocuments:', { documentId, updates });
      }
      return newCache;
    });

    // Also update editingDocumentInfo if it's the same document
    if (editingDocumentInfo && editingDocumentInfo.documentId === documentId) {
      setEditingDocumentInfo({ ...editingDocumentInfo, ...updates });
    }

    // Update documentsForNavigation if present
    if (documentsForNavigation.length > 0) {
      setDocumentsForNavigation(prev => prev.map(doc =>
        doc.documentId === documentId ? { ...doc, ...updates } : doc
      ));
    }
  };

  // Handle updating all documents (for spreadsheet view OCR data fetching)
  const handleUpdateAllDocuments = (updatedDocuments: EnrichedDocument[]) => {
    console.log('📊 [App] Updating all documents in navigation:', updatedDocuments.length);
    setDocumentsForNavigation(updatedDocuments);
  };

  // Direct delete function for bulk operations (no modal)
  const deleteDocumentDirectly = async (doc: EnrichedDocument) => {
    try {
      // Call API to soft delete the document
      console.log('Deleting document:', {
        projectId: doc.projectId,
        documentId: doc.documentId,
        documentName: doc.name
      });

      // Call API to soft delete (API will handle mock mode internally)
      if (doc.documentId) {
        await apiService.softDeleteDocument(doc.projectId, doc.documentId);
        console.log('Soft delete API call successful');
      } else {
        console.warn('No documentId found, skipping API call');
      }

      // Remove from local state (since we now load from API, this will be updated on next reload)
      setWorkspacesState(prev => {
          return prev.map(ws => {
              return {
                  ...ws,
                  projects: ws.projects.map(p => {
                      if (p.id === doc.projectId) {
                          const newItems = p.items.map(item => {
                              // Match by documentId if available, otherwise by name
                              const isMatch = item.type === 'document' && (
                                  (item.documentId && item.documentId === doc.documentId) ||
                                  (!item.documentId && item.name === doc.name)
                              );
                              if (isMatch) {
                                  const trashedDoc: Document = { ...item, status: 'trashed', deletedAt: formatDate(new Date()) };
                                  return trashedDoc;
                              }
                              return item;
                          });
                          return { ...p, items: newItems };
                      }
                      return p;
                  })
              };
          });
      });

      // Add to session trashed docs to persist across navigation
      if (doc.documentId) {
        console.log('[deleteDocumentDirectly] Adding to sessionTrashedDocs:', {
          projectId: doc.projectId,
          documentId: doc.documentId,
          documentName: doc.name
        });
        setSessionTrashedDocs(prev => {
          const newMap = new Map(prev);
          const projectTrashed = newMap.get(doc.projectId) || new Set();
          projectTrashed.add(doc.documentId!);
          newMap.set(doc.projectId, projectTrashed);
          console.log('[deleteDocumentDirectly] Updated sessionTrashedDocs for project:', doc.projectId, Array.from(projectTrashed));
          return newMap;
        });
      }

      // Trigger document refresh in HomePage
      setDocumentsRefreshTrigger(prev => prev + 1);

    } catch (error) {
      console.error('Failed to delete document:', error);
      throw error; // Re-throw to let caller handle
    }
  };

  const handleRequestDeleteDocument = (doc: EnrichedDocument) => {
    setDocumentToDelete(doc);
  };

  const confirmDeleteDocument = async () => {
    if (!documentToDelete) return;

    try {
      await deleteDocumentDirectly(documentToDelete);
      showToast(t('toasts.docDeleted', { name: documentToDelete.name }), 'deleted');
      setDocumentToDelete(null);
    } catch (error) {
      console.error('Failed to delete document:', error);
      showToast('เกิดข้อผิดพลาดในการลบเอกสาร');
    }
  };

  // Direct delete function for batch operations (no modal)
  const deleteBatchDirectly = async (batch: ScannedBatch) => {
    try {
      // Delete all documents in the batch
      for (const doc of batch.documents) {
        if (doc.documentId) {
          await apiService.softDeleteDocument(batch.projectId, doc.documentId);
          console.log('Deleted document from batch:', doc.name);
        }
      }

      // Remove from local state
      setWorkspacesState(prev => {
          return prev.map(ws => {
              return {
                  ...ws,
                  projects: ws.projects.map(p => {
                      if (p.id === batch.projectId) {
                          // Mark all documents in batch as trashed
                          const docNamesToDelete = new Set(batch.documents.map(d => d.name));
                          const newItems = p.items.map(item => {
                              if (item.type === 'document' && docNamesToDelete.has(item.name)) {
                                  const trashedDoc: Document = { ...item, status: 'trashed', deletedAt: formatDate(new Date()) };
                                  return trashedDoc;
                              }
                              return item;
                          });
                          return { ...p, items: newItems };
                      }
                      return p;
                  })
              };
          });
      });

      // Add all batch documents to session trashed docs
      setSessionTrashedDocs(prev => {
        const newMap = new Map(prev);
        const projectTrashed = newMap.get(batch.projectId) || new Set();
        batch.documents.forEach(doc => {
          if (doc.documentId) {
            projectTrashed.add(doc.documentId);
          }
        });
        newMap.set(batch.projectId, projectTrashed);
        return newMap;
      });

      // Trigger document refresh in HomePage
      setDocumentsRefreshTrigger(prev => prev + 1);

    } catch (error) {
      console.error('Failed to delete batch:', error);
      throw error; // Re-throw to let caller handle
    }
  };

  const handleRequestDeleteBatch = (batch: ScannedBatch) => {
      setBatchToDelete(batch);
  };

  const confirmDeleteBatch = async () => {
      if (!batchToDelete) return;

      try {
        await deleteBatchDirectly(batchToDelete);
        showToast(t('toasts.batchDeleted', { count: batchToDelete.documents.length }), 'deleted');
        setBatchToDelete(null);
      } catch (error) {
        console.error('Failed to delete batch:', error);
        showToast('เกิดข้อผิดพลาดในการลบชุดเอกสาร');
      }
  };

  const selectedWorkspace = useMemo(() => workspaces.find(ws => ws.id === selectedWorkspaceId), [workspaces, selectedWorkspaceId]);
  const selectedProject = useMemo(() => selectedWorkspace?.projects.find(p => p.id === selectedProjectId), [selectedWorkspace, selectedProjectId]);

  const batchesForCurrentProject = useMemo(() => {
    // Return empty array since we don't use batches anymore
    return [];
  }, []);

  // Show loading during OAuth callback processing
  if (isOAuthCallback && isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">{t('auth.processing') || 'กำลังเข้าสู่ระบบ...'}</p>
        </div>
      </div>
    );
  }

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">{t('loading') || 'กำลังโหลด...'}</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} t={t} />;
  }

  let currentPage: React.ReactNode;

  // Show loading only when workspaces are being fetched
  if (workspacesLoading) {
    currentPage = (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">{t('loading') || 'กำลังโหลด...'}</p>
        </div>
      </div>
    );
  } else if (!isWorkspaceConfirmed) {
    currentPage = (
      <WorkspaceSelectionPage
        workspaces={workspaces}
        onConfirmWorkspace={handleWorkspaceSelectionConfirm}
        user={user}
        t={t}
        onLogout={handleLogout}
        isLoading={workspacesLoading}
        error={workspacesError}
      />
    );
  } else if (!isProjectConfirmed || !selectedProject) {
    const selectedWorkspace = workspaces.find(ws => ws.id === selectedWorkspaceId);
    const workspaceProjects = selectedWorkspace ? selectedWorkspace.projects : [];
    currentPage = (
      <ProjectSelectionPage
        projects={workspaceProjects}
        onConfirmProject={handleConfirmProject}
        user={user}
        t={t}
        onLogout={handleLogout}
        onBack={handleBackToWorkspaceSelection}
        credits={workspaceCredits}
        workspaceId={selectedWorkspaceId || undefined}
        onLogoClick={handleLogoClick}
      />
    );
  } else if (editingDocumentInfo) {
      currentPage = (
          <EditDocumentPage
              document={editingDocumentInfo}
              user={user}
              workspace={selectedWorkspace}
              onBack={handleNavigateBack}
              onForceBack={handleForceNavigateBack}
              onSave={handleSaveDocument}
              onUpdateDocumentMetadata={handleUpdateDocumentMetadata}
              onUpdateAllDocuments={handleUpdateAllDocuments}
              onSetDirty={setIsPageDirty}
              onShowToast={showToast}
              t={t}
              onLogout={handleLogout}
              credits={workspaceCredits}
              allDocuments={documentsForNavigation.length > 0 ? documentsForNavigation : undefined}
              currentIndex={documentsForNavigation.length > 0 ? currentDocumentIndex : undefined}
              onNavigate={handleNavigateToDocument}
              sessionNewDocs={sessionNewDocs}
              sessionProcessedDocs={sessionProcessedDocs}
              viewedDocs={viewedDocs}
          />
      );
  } else {
    // Show back button to allow navigation back to project/workspace selection
    currentPage = (
       <div className="h-screen w-full font-sans">
          <HomePage
              user={user}
              project={selectedProject}
              workspace={selectedWorkspace}
              workspaceId={selectedWorkspaceId!}
              scannedBatches={batchesForCurrentProject}
                onBack={handleBackToProjectSelection}
              onFilesSelectedForProcessing={handleStartProcessingBatch}
              onDocumentClick={handleDocumentClickFromHome}
              onBatchClick={handleViewBatch}
                t={t}
              onLogout={handleLogout}
              newlyAddedDocsInfo={newlyAddedDocsInfo}
              credits={workspaceCredits}
              newlyAddedBatchInfo={newlyAddedBatchInfo}
              onDeleteDocument={handleRequestDeleteDocument}
              onDeleteBatch={handleRequestDeleteBatch}
              onDeleteDocumentDirect={deleteDocumentDirectly}
              onDeleteBatchDirect={deleteBatchDirectly}
              onRefreshCredits={() => {
                if (selectedWorkspaceId) {
                  loadWorkspaceCredits(selectedWorkspaceId);
                }
              }}
              documentsRefreshTrigger={documentsRefreshTrigger}
              onLogoClick={handleLogoClick}
              onShowToast={showToast}
              onLoadDocuments={loadProjectDocuments}
              cachedDocuments={cachedDocuments.get(selectedProject.id)}
              onAddMockDocument={addMockDocument}
              viewedDocs={viewedDocs}
              sessionNewDocs={sessionNewDocs}
              sessionNewBatches={sessionNewBatches}
              sessionProcessedDocs={sessionProcessedDocs}
              onUpdateSessionNewDocs={setSessionNewDocs}
              onUpdateSessionProcessedDocs={setSessionProcessedDocs}
              sessionTrashedDocs={sessionTrashedDocs.get(selectedProject.id) || new Set()}
          />
      </div>
    );
  }

  return (
    <>
      {currentPage}
      {toast && <Toast message={toast.message} type={toast.type} actionLabel={toast.actionLabel} onAction={toast.onAction} secondaryActionLabel={toast.secondaryActionLabel} onSecondaryAction={toast.onSecondaryAction} autoClose={toast.autoClose} isVisible={true} onClose={() => setToast(null)} />}
      <NavigationConfirmationModal isOpen={!!navigationTarget} onConfirm={confirmNavigation} onCancel={cancelNavigation} t={t} />
      <ConfirmationModal
        isOpen={!!documentToDelete}
        onClose={() => setDocumentToDelete(null)}
        onConfirm={confirmDeleteDocument}
        title={t('modals.deleteDoc.title')}
        message={t('modals.deleteDoc.message', { name: documentToDelete?.name || '' })}
        confirmButtonText={t('delete')}
        cancelButtonText={t('cancel')}
      />
      <ConfirmationModal
        isOpen={!!batchToDelete}
        onClose={() => setBatchToDelete(null)}
        onConfirm={confirmDeleteBatch}
        title={t('modals.deleteBatch.title')}
        message={t('modals.deleteBatch.message', { count: batchToDelete?.documents.length || 0 })}
        confirmButtonText={t('delete')}
        cancelButtonText={t('cancel')}
      />
    </>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
