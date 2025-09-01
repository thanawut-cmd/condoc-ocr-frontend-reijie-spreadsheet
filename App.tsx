


import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Login from './components/Login';
import HomePage from './components/pages/HomePage';
import { ProjectIcon } from './components/icons/ProjectIcon';
import ProjectSelectionPage from './components/ProjectSelectionModal';
import WorkspaceSelectionPage from './components/WorkspaceSelectionModal';
import EditDocumentPage, { BatchEditDocumentPage } from './components/pages/EditDocumentPage';
import { translations } from './lib/i18n';
import { CloseIcon } from './components/icons/CloseIcon';


// --- Toast Notification Component ---
const CheckCircleIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-500 flex-shrink-0" fill="none" viewBox="0 0 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

interface ToastProps {
  message: string;
  onClose: () => void;
}

const Toast: React.FC<ToastProps> = ({ message, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, 3000); // Auto-close after 3 seconds

    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed top-5 right-5 z-[101] animate-slide-in-right">
      <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-4 flex items-center gap-3">
        <CheckCircleIcon />
        <p className="text-base font-semibold text-gray-800">{message}</p>
      </div>
    </div>
  );
};

interface NavigationConfirmationModalProps {
    isOpen: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    t: (key: string) => string;
}

const NavigationConfirmationModal: React.FC<NavigationConfirmationModalProps> = ({ isOpen, onConfirm, onCancel, t }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 flex items-center justify-center z-[101]">
            <div className="bg-white p-6 rounded-2xl shadow-lg w-full max-w-[26rem] mx-4">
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
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75 flex items-center justify-center z-[101]" onClick={onClose}>
            <div className="bg-white p-6 rounded-2xl shadow-lg w-full max-w-[26rem] mx-4" onClick={e => e.stopPropagation()}>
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
};


// --- Data Structures ---
export interface User {
  name: string;
  avatarUrl: string;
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
  status: 'processing' | 'processed';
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
const LANGUAGE_KEY = 'condocLanguage';

const NoProjectSelected: React.FC<{ t: (key: string) => string }> = ({ t }) => (
    <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 p-8 h-full">
        <ProjectIcon className="h-24 w-24 text-gray-300 mb-6" />
        <h2 className="text-3xl font-bold text-gray-800">{t('noProjectSelected.title')}</h2>
        <p className="text-lg text-gray-500 mt-2">{t('noProjectSelected.subtitle')}</p>
    </div>
);


const App: React.FC = () => {
  const [user, setUser] = useState<User>({ name: 'Nattira Bam', avatarUrl: '' });
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => !!localStorage.getItem(IS_LOGGED_IN_KEY));
  const [isProjectConfirmed, setIsProjectConfirmed] = useState<boolean>(false);
  
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspacesLoading, setWorkspacesLoading] = useState<boolean>(false);
  const [workspacesError, setWorkspacesError] = useState<string | null>(null);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [workspaceCredits, setWorkspaceCredits] = useState<number>(0);
  const [creditsLoading, setCreditsLoading] = useState<boolean>(false);
  
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const [newlyAddedDocsInfo, setNewlyAddedDocsInfo] = useState<{ docNames: string[], projectId: string } | null>(null);
  const [newlyAddedBatchInfo, setNewlyAddedBatchInfo] = useState<{ batchId: string, projectId: string } | null>(null);
  
  // State for Edit Pages
  const [batchEditingInfo, setBatchEditingInfo] = useState<{ docs: Document[], projectId: string } | null>(null);
  const [editingDocumentInfo, setEditingDocumentInfo] = useState<EnrichedDocument | null>(null);
  
  // State for Dirty Page Check & Navigation Confirmation
  const [isPageDirty, setIsPageDirty] = useState(false);
  const [navigationTarget, setNavigationTarget] = useState<{ type: 'page'; destination: 'home' | 'documents' } | { type: 'switch'; workspaceId: string; projectId: string } | { type: 'logout' } | { type: 'back_to_home' } | { type: 'back_to_project_selection' } | null>(null);
  
  // State for new scanned document batches
  const [scannedBatches, setScannedBatches] = useState<ScannedBatch[]>([]);

  // State for delete confirmation
  const [documentToDelete, setDocumentToDelete] = useState<EnrichedDocument | null>(null);
  const [batchToDelete, setBatchToDelete] = useState<ScannedBatch | null>(null);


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


  const showToast = (message: string) => {
    setToast({ message });
  };

  // Load workspaces from API
  const loadWorkspaces = async () => {
    if (!isAuthenticated) return;
    
    setWorkspacesLoading(true);
    setWorkspacesError(null);
    
    try {
        const savedState = localStorage.getItem(WORKSPACES_KEY);
        const loadedWorkspacesData = savedState ? JSON.parse(savedState) : null;

        if (loadedWorkspacesData) {
            // FIX: Rehydrating from localStorage loses type information. This logic ensures that `Document` objects
            // have their `status` property correctly typed as the union 'new' | 'saved' | 'trashed' instead of just 'string'.
            // This is done by explicitly reconstructing the objects to satisfy TypeScript's strict type checking
            // when the state is updated, resolving the assignment error.
            const fixDocumentStatus = (doc: any): Document => ({
                ...doc,
                status: doc.status as 'new' | 'saved' | 'trashed',
            });

            const rehydratedWorkspaces: Workspace[] = (loadedWorkspacesData as any[]).map((ws: any): Workspace => {
                const mockWorkspace = mockWorkspaces.find(mws => mws.id === ws.id);
                
                const rehydratedProjects: Project[] = (ws.projects as any[] || []).map((p: any): Project => {
                    const mockProject = mockWorkspace?.projects.find(mp => mp.id === p.id);

                    const fixItemStatus = (item: any): Template | Document => {
                        if (item.type === 'template') {
                            const template: Template = {
                                ...item,
                                documents: (item.documents as any[] || []).map(fixDocumentStatus),
                            };
                            return template;
                        }
                        // Assume it's a document if not a template
                        return fixDocumentStatus(item);
                    };
                    
                    return {
                        id: p.id,
                        name: p.name,
                        description: p.description,
                        items: (p.items as any[] || []).map(fixItemStatus),
                        icon: mockProject ? mockProject.icon : <ProjectIcon className="h-5 w-5 text-gray-500"/>,
                        lastUsed: mockProject ? mockProject.lastUsed : 'N/A'
                    };
                });
                
                return {
                    id: ws.id,
                    name: ws.name,
                    avatarUrl: ws.avatarUrl,
                    projects: rehydratedProjects
                };
            });
            setWorkspaces(rehydratedWorkspaces);
        } else {
            setWorkspaces(mockWorkspaces);
        }
      }
      
    } catch (error) {
      console.error('Failed to load workspaces:', error);
      setWorkspacesError('Failed to load workspaces');
      
      // Fallback to mock data on error
      setWorkspaces(mockWorkspaces);
    } finally {
      setWorkspacesLoading(false);
    }
  };


  // Load workspace data when authentication status changes
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      loadWorkspaces();
    } else if (!isAuthenticated) {
      // Clear workspace data when not authenticated
      setWorkspaces([]);
      setIsWorkspaceConfirmed(false);
      setIsProjectConfirmed(false);
      setSelectedWorkspaceId(null);
      setSelectedProjectId(null);
    }
  }, [isAuthenticated, isLoading]);

  // Handle default project restoration separately
  useEffect(() => {
    // Only restore default project if user was already authenticated before this session
    // Check if we're coming from OAuth callback by looking for cleared URL params
    const isFromOAuthCallback = window.location.search === '' && 
                               sessionStorage.getItem('justLoggedIn') === 'true';
    
    if (isAuthenticated && !isLoading && workspaces.length > 0 && !isFromOAuthCallback) {
        const defaultProjectId = localStorage.getItem(DEFAULT_PROJECT_KEY);
        if (defaultProjectId) {
            let found = false;
            for (const ws of workspaces) {
                const proj = ws.projects.find(p => p.id === defaultProjectId);
                if (proj) {
                    setSelectedWorkspaceId(ws.id);
                    setSelectedProjectId(proj.id);
                    setIsWorkspaceConfirmed(true);
                    setIsProjectConfirmed(true);
                    found = true;
                    break;
                }
            }
            if (!found) { // Default project might have been deleted
                localStorage.removeItem(DEFAULT_PROJECT_KEY);
            }
        }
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
    setSelectedWorkspaceId(null);
    setSelectedProjectId(null);
    setIsWorkspaceConfirmed(false);
    setIsProjectConfirmed(false);
    setIsLoggedIn(false);
  };
  
  const handleLogout = () => {
    if (isPageDirty && (batchEditingInfo || editingDocumentInfo)) {
        setNavigationTarget({ type: 'logout' });
        return;
    }
    performLogout();
  };
  
  const handleWorkspaceAndProjectSwitch = (workspaceId: string, projectId: string) => {
     if (isPageDirty && (batchEditingInfo || editingDocumentInfo)) {
        setNavigationTarget({ type: 'switch', workspaceId, projectId });
    } else {
        setEditingDocumentInfo(null);
        setBatchEditingInfo(null);
        setSelectedWorkspaceId(workspaceId);
        setSelectedProjectId(projectId);
    }
  };
  
  const handleNavigateBack = () => {
    if (isPageDirty && (batchEditingInfo || editingDocumentInfo)) {
        setNavigationTarget({ type: 'back_to_home' });
    } else {
        setBatchEditingInfo(null);
        setEditingDocumentInfo(null);
    }
  };

  const handleBackToProjectSelection = () => {
    if (isPageDirty) {
        setNavigationTarget({ type: 'back_to_project_selection' });
    } else {
        setIsProjectConfirmed(false);
    }
  };

  const handleBackToWorkspaceSelection = () => {
    setIsProjectConfirmed(false);
    setIsWorkspaceConfirmed(false);
    setSelectedWorkspaceId(null);
    setSelectedProjectId(null);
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

  const handleWorkspaceSelectionConfirm = (workspaceId: string) => {
    setSelectedWorkspaceId(workspaceId);
    setIsWorkspaceConfirmed(true);
    setIsProjectConfirmed(false); // Reset project confirmation
    setSelectedProjectId(null);
    // Load credits for selected workspace
    loadWorkspaceCredits(workspaceId);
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
            break;
        case 'page': // falls through
        case 'back_to_home':
            break;
    }

    setIsPageDirty(false);
    setNavigationTarget(null);
    setEditingDocumentInfo(null);
    setBatchEditingInfo(null);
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
        if (setAsDefault) {
            localStorage.setItem(DEFAULT_PROJECT_KEY, projectId);
        }
    }
  };

  const handleStartProcessingBatch = (files: File[], projectId: string) => {
    if (files.length === 0) return;

    const project = workspaces.flatMap(ws => ws.projects).find(p => p.id === projectId);
    const projectName = project ? project.name : 'Unknown Template';

    const newDocs: Document[] = files.map(file => {
      const userInitials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
      const nowStr = formatDate(new Date());
      return {
          name: file.name,
          scanDate: nowStr,
          createdAt: nowStr,
          template: projectName,
          type: 'document',
          uploader: { name: user.name, initials: userInitials },
          status: 'new', // status is 'new', but the batch status is 'processing'
          pageCount: 1, // Placeholder
      };
    });

    const newBatch: ScannedBatch = {
      id: `batch_${Date.now()}`,
      status: 'processing',
      documents: newDocs,
      createdAt: formatDate(new Date()),
      projectId: projectId,
    };

    setScannedBatches(prev => [newBatch, ...prev]);
    setNewlyAddedBatchInfo({ batchId: newBatch.id, projectId: newBatch.projectId });


    // Simulate processing time
    setTimeout(() => {
        setScannedBatches(prev => prev.map(batch =>
            batch.id === newBatch.id ? { ...batch, status: 'processed' } : batch
        ));
    }, 5000); // 5 seconds
  };
  
  const handleViewBatch = (batch: ScannedBatch) => {
    if (batch.status === 'processed') {
      setBatchEditingInfo({ docs: batch.documents, projectId: batch.projectId });
    }
  };

  const handleViewDocument = (doc: EnrichedDocument) => {
    setEditingDocumentInfo(doc);
  };

  const handleSaveDocuments = (docs: Document[]) => {
    if (docs.length === 0) {
        setBatchEditingInfo(null);
        return;
    }
    const projectId = batchEditingInfo?.projectId;
    if (!projectId) return;

    setWorkspacesState(prev => {
        return prev.map(ws => ({
            ...ws,
            projects: ws.projects.map(p => {
                if (p.id === projectId) {
                    const savedDocs = docs.map(doc => ({ ...doc, status: 'saved' as const }));
                    const savedDocsMap = new Map(savedDocs.map(doc => [doc.name, doc]));

                    // Update existing items and filter out new items to be added separately
                    const updatedItems = p.items.map(item => {
                        if (item.type === 'document' && savedDocsMap.has(item.name)) {
                            const updatedDoc = savedDocsMap.get(item.name)!;
                            savedDocsMap.delete(item.name); // Remove from map so it's not added again
                            return updatedDoc;
                        }
                        return item;
                    });

                    // Any remaining docs in the map are new. Add them to the front.
                    const newItems = [...Array.from(savedDocsMap.values()), ...updatedItems];
                    
                    return { ...p, items: newItems };
                }
                return p;
            })
        }));
    });
    setBatchEditingInfo(null);
    setNewlyAddedDocsInfo({ docNames: docs.map(d => d.name), projectId });
    showToast(t('toasts.docsSaved', { count: docs.length }));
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
      setNewlyAddedDocsInfo({ docNames: [doc.name], projectId });
      showToast(t('toasts.docSaved'));
  };

  const handleRequestDeleteDocument = (doc: EnrichedDocument) => {
    setDocumentToDelete(doc);
  };

  const confirmDeleteDocument = () => {
    if (!documentToDelete) return;

    setWorkspacesState(prev => {
        return prev.map(ws => {
            return {
                ...ws,
                projects: ws.projects.map(p => {
                    if (p.id === documentToDelete.projectId) {
                        const newItems = p.items.map(item => {
                            if (item.type === 'document' && item.name === documentToDelete.name) {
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

    showToast(t('toasts.docDeleted', { name: documentToDelete.name }));
    setDocumentToDelete(null);
  };

  const handleRequestDeleteBatch = (batch: ScannedBatch) => {
      setBatchToDelete(batch);
  };

  const confirmDeleteBatch = () => {
      if (!batchToDelete) return;

      setScannedBatches(prev => prev.filter(batch => batch.id !== batchToDelete.id));

      showToast(t('toasts.batchDeleted', { count: batchToDelete.documents.length }));
      setBatchToDelete(null);
  };

  const selectedWorkspace = useMemo(() => workspaces.find(ws => ws.id === selectedWorkspaceId), [workspaces, selectedWorkspaceId]);
  const selectedProject = useMemo(() => selectedWorkspace?.projects.find(p => p.id === selectedProjectId), [selectedWorkspace, selectedProjectId]);

  const batchesForCurrentProject = useMemo(() => {
    return scannedBatches.filter(batch => batch.projectId === selectedProjectId);
  }, [scannedBatches, selectedProjectId]);

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} t={t} />;
  }

  let currentPage: React.ReactNode;

  if (!isProjectConfirmed || !selectedProject) {
    const allProjects = workspaces.flatMap(ws => ws.projects);
    currentPage = (
      <ProjectSelectionPage
        projects={allProjects}
        onConfirmProject={handleConfirmProject}
        user={user}
        t={t}
        onLogout={handleLogout}
      />
    );
  } else if (batchEditingInfo) {
    currentPage = (
        <BatchEditDocumentPage
            documents={batchEditingInfo.docs}
            user={user}
            onBack={handleNavigateBack}
            onSave={handleSaveDocuments}
            onSetDirty={setIsPageDirty}
            t={t}
            onLogout={handleLogout}
        />
    );
  } else if (editingDocumentInfo) {
      currentPage = (
          <EditDocumentPage
              document={editingDocumentInfo}
              user={user}
              onBack={handleNavigateBack}
              onSave={handleSaveDocument}
              onSetDirty={setIsPageDirty}
              t={t}
              onLogout={handleLogout}
          />
      );
  } else {
    currentPage = (
       <div className="h-screen w-full font-sans">
          <HomePage
              user={user}
              project={selectedProject}
              scannedBatches={batchesForCurrentProject}
              onBack={handleBackToProjectSelection}
              onFilesSelectedForProcessing={handleStartProcessingBatch}
              onDocumentClick={handleViewDocument}
              onBatchClick={handleViewBatch}
              t={t}
              onLogout={handleLogout}
              newlyAddedDocsInfo={newlyAddedDocsInfo}
              newlyAddedBatchInfo={newlyAddedBatchInfo}
              onDeleteDocument={handleRequestDeleteDocument}
              onDeleteBatch={handleRequestDeleteBatch}
          />
      </div>
    );
  }

  return (
    <>
      {toast && <Toast message={toast.message} onClose={() => setToast(null)} />}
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
      {currentPage}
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
