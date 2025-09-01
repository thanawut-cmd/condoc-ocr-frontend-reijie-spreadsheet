import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Login from './components/Login';
import HomePage from './components/pages/HomePage';
import { ProjectIcon } from './components/icons/ProjectIcon';
import ProjectSelectionPage from './components/ProjectSelectionModal';
import WorkspaceSelectionPage from './components/WorkspaceSelectionModal';
import EditDocumentPage, { BatchEditDocumentPage } from './components/pages/EditDocumentPage';
import { translations } from './lib/i18n';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import CallbackHandler from './components/OAuth/CallbackHandler';
import { apiService } from './lib/api';


// --- Uploading Progress Modal ---
interface UploadingProgressModalProps {
  totalFiles: number;
  progress: number;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const UploadingProgressModal: React.FC<UploadingProgressModalProps> = ({
  totalFiles,
  progress,
  t
}) => {
  const titleKey = totalFiles === 1 ? 'uploadProgressModal.titleSingle' : 'uploadProgressModal.title';
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[102]">
      <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-sm mx-4">
        <p className="text-center font-semibold text-lg text-gray-800 mb-4">
          {t(titleKey, { total: totalFiles })}
        </p>
        <div className="flex items-center gap-4">
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div
              className="bg-black h-2.5 rounded-full transition-all duration-300 ease-linear"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <span className="font-semibold text-base text-gray-700">{progress}%</span>
        </div>
      </div>
    </div>
  );
};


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


// --- Data Structures ---
export interface User {
  name: string;
  avatarUrl: string;
}

export interface Uploader {
    name: string;
    initials: string;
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
    <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 p-8">
        <ProjectIcon className="h-24 w-24 text-gray-300 mb-6" />
        <h2 className="text-3xl font-bold text-gray-800">{t('noProjectSelected.title')}</h2>
        <p className="text-lg text-gray-500 mt-2">{t('noProjectSelected.subtitle')}</p>
    </div>
);


const AppContent: React.FC = () => {
  const { user: authUser, isAuthenticated, isLoading, logout } = useAuth();
  
  // Convert authUser to app User format
  const user = useMemo((): User => {
    if (authUser) {
      return {
        name: authUser.name,
        avatarUrl: authUser.picture
      };
    }
    return { name: 'Guest', avatarUrl: '' };
  }, [authUser]);
  const [isWorkspaceConfirmed, setIsWorkspaceConfirmed] = useState<boolean>(false);
  const [isProjectConfirmed, setIsProjectConfirmed] = useState<boolean>(false);
  
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [workspacesLoading, setWorkspacesLoading] = useState<boolean>(false);
  const [workspacesError, setWorkspacesError] = useState<string | null>(null);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [workspaceCredits, setWorkspaceCredits] = useState<number>(0);
  const [creditsLoading, setCreditsLoading] = useState<boolean>(false);
  
  const [currentPage, setCurrentPage] = useState<'home' | 'documents'>('home');
  const [animateHomePage, setAnimateHomePage] = useState(true);
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const [newlyAddedDocsInfo, setNewlyAddedDocsInfo] = useState<{ docNames: string[], projectId: string } | null>(null);
  
  // State for Edit Pages
  const [batchEditingInfo, setBatchEditingInfo] = useState<{ docs: Document[], projectId: string } | null>(null);
  const [editingDocumentInfo, setEditingDocumentInfo] = useState<EnrichedDocument | null>(null);
  
  // State for Dirty Page Check & Navigation Confirmation
  const [isPageDirty, setIsPageDirty] = useState(false);
  const [navigationTarget, setNavigationTarget] = useState<{ type: 'page'; destination: 'home' | 'documents' } | { type: 'switch'; workspaceId: string; projectId: string } | { type: 'logout' } | { type: 'back_to_home' } | { type: 'back_to_project_selection' } | null>(null);
  
  // State for Uploading Progress Modal
  const [uploadingState, setUploadingState] = useState<{
    files: File[];
    currentFileIndex: number;
    progress: number;
    projectId: string;
  } | null>(null);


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
      const apiWorkspaces = await apiService.getUserWorkspaces();
      
      // Transform API response to app format
      const transformedWorkspaces: Workspace[] = apiWorkspaces.map((workspace: any) => ({
        id: workspace.id,
        name: workspace.name,
        avatarUrl: `https://placehold.co/32x32/000000/ffffff?text=${workspace.name.charAt(0)}`,
        projects: workspace.projects.map((project: any) => ({
          id: project.id,
          name: project.name,
          description: project.description,
          icon: <ProjectIcon className="h-5 w-5 text-gray-500"/>,
          items: [], // Will be populated later if needed
          lastUsed: 'ใช้งานล่าสุดไม่ทราบ'
        }))
      }));
      
      setWorkspaces(transformedWorkspaces);
      
      // Auto-select workspace if user has only one
      if (transformedWorkspaces.length === 1) {
        const workspace = transformedWorkspaces[0];
        setSelectedWorkspaceId(workspace.id);
        setIsWorkspaceConfirmed(true);
        
        // Load credits for auto-selected workspace
        loadWorkspaceCredits(workspace.id);
        
        // If workspace has only one project, auto-select it too
        if (workspace.projects.length === 1) {
          setSelectedProjectId(workspace.projects[0].id);
          setIsProjectConfirmed(true);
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

  // Simulate file uploading for the progress modal
  useEffect(() => {
    if (!uploadingState) return;

    if (uploadingState.progress < 100) {
        const timer = setTimeout(() => {
            setUploadingState(current => {
                if (!current) return null;
                const newProgress = Math.min(100, current.progress + Math.floor(Math.random() * 20) + 10);
                return { ...current, progress: newProgress };
            });
        }, 200);
        return () => clearTimeout(timer);
    }

    const nextIndex = uploadingState.currentFileIndex + 1;
    if (nextIndex < uploadingState.files.length) {
        const timer = setTimeout(() => {
            setUploadingState(current => current ? { ...current, currentFileIndex: nextIndex, progress: 0 } : null);
        }, 400);
        return () => clearTimeout(timer);
    } else {
        const timer = setTimeout(() => {
            const successfulFiles = uploadingState.files;
            const projectId = uploadingState.projectId;

            if (successfulFiles.length > 0) {
                const project = workspaces.flatMap(ws => ws.projects).find(p => p.id === projectId);
                const projectName = project ? project.name : 'Unknown Template';

                const newDocs: Document[] = successfulFiles.map(file => {
                    const userInitials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
                    const nowStr = formatDate(new Date());
                    return {
                        name: file.name,
                        scanDate: nowStr,
                        createdAt: nowStr,
                        template: projectName,
                        type: 'document',
                        uploader: { name: user.name, initials: userInitials },
                        status: 'new',
                        pageCount: 1, // Placeholder
                    };
                });
                setBatchEditingInfo({ docs: newDocs, projectId: projectId });
            }
            
            setUploadingState(null);
        }, 600);
        return () => clearTimeout(timer);
    }
  }, [uploadingState, workspaces, user]);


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
    setCurrentPage('home');
  };
  
  const handleLogout = () => {
    if (isPageDirty && (batchEditingInfo || editingDocumentInfo)) {
        setNavigationTarget({ type: 'logout' });
        return;
    }
    performLogout();
  };
  
   const handleNavigate = (page: 'home' | 'documents') => {
    if (isPageDirty && (batchEditingInfo || editingDocumentInfo)) {
        setNavigationTarget({ type: 'page', destination: page });
    } else {
        setEditingDocumentInfo(null);
        setBatchEditingInfo(null);
        setCurrentPage(page);
    }
  };
  
  const handleWorkspaceAndProjectSwitch = (workspaceId: string, projectId: string) => {
     if (isPageDirty && (batchEditingInfo || editingDocumentInfo)) {
        setNavigationTarget({ type: 'switch', workspaceId, projectId });
    } else {
        setEditingDocumentInfo(null);
        setBatchEditingInfo(null);
        setSelectedWorkspaceId(workspaceId);
        setSelectedProjectId(projectId);
        setCurrentPage('home');
        setAnimateHomePage(true);
    }
  };
  
  const handleNavigateBack = () => {
    if (batchEditingInfo) {
        // For the Batch Edit page, always show the confirmation modal upon navigating back,
        // as leaving will discard the unsaved, newly uploaded documents.
        setNavigationTarget({ type: 'back_to_home' });
    } else if (isPageDirty && editingDocumentInfo) {
        // For the single document edit page, only show the modal if there are unsaved changes.
        setNavigationTarget({ type: 'back_to_home' });
    } else {
        // If no confirmation is needed (e.g., leaving a non-dirty single edit page), clear the state directly.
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

    // Perform the stored navigation action
    switch (navigationTarget.type) {
        case 'page':
            setCurrentPage(navigationTarget.destination);
            break;
        case 'switch':
            setSelectedWorkspaceId(navigationTarget.workspaceId);
            setSelectedProjectId(navigationTarget.projectId);
            setCurrentPage('home');
            setAnimateHomePage(true);
            break;
        case 'logout':
            performLogout();
            break;
        case 'back_to_home':
            // This action is handled by resetting state below,
            // which clears the edit view and returns to the previous page.
            break;
        case 'back_to_project_selection':
            // This action navigates from the home page back to project selection.
            setIsProjectConfirmed(false);
            break;
    }

    // Reset state
    setIsPageDirty(false);
    setNavigationTarget(null);
    setBatchEditingInfo(null); // Leaving the batch edit page
    setEditingDocumentInfo(null); // Leaving the single edit page
  };
  
  const cancelNavigation = () => {
    setNavigationTarget(null);
  };
  
  const handleProjectSelectionConfirm = (projectId: string, setAsDefault: boolean) => {
    setSelectedProjectId(projectId);
    setIsProjectConfirmed(true);
    if (setAsDefault) {
        localStorage.setItem(DEFAULT_PROJECT_KEY, projectId);
    } else {
        // Remove default if it was this one
        if (localStorage.getItem(DEFAULT_PROJECT_KEY) === projectId) {
            localStorage.removeItem(DEFAULT_PROJECT_KEY);
        }
    }
  };

    const handleBatchSave = (updatedDocs: Document[], projectId: string) => {
        const nowStr = formatDate(new Date());
        const finalizedDocs: Document[] = updatedDocs.map(doc => ({ 
            ...doc, 
            status: 'saved',
            scanDate: nowStr 
        }));

        setWorkspacesState(prevWorkspaces => {
            return prevWorkspaces.map(ws => {
                const projectToUpdate = ws.projects.find(p => p.id === projectId);
                if (!projectToUpdate) return ws;

                // Prepend new docs to maintain visibility at the top of the list
                const updatedItems = [...finalizedDocs, ...projectToUpdate.items];
                const newProjects = ws.projects.map(p =>
                    p.id === projectId ? { ...p, items: updatedItems } : p
                );
                return { ...ws, projects: newProjects };
            });
        });
        
        setNewlyAddedDocsInfo({ docNames: finalizedDocs.map(d => d.name), projectId: projectId });
        setCurrentPage('documents');
        showToast(t('toasts.docsSaved', { count: finalizedDocs.length }));
        
        setIsPageDirty(false); // Reset dirty state on save
        setBatchEditingInfo(null);
    };

    const handleSingleSave = (updatedDoc: Document, originalDocInfo: EnrichedDocument) => {
        const isNew = originalDocInfo.status === 'new';
        const projectId = originalDocInfo.projectId;
        const nowStr = formatDate(new Date());

        if (isNew) {
            const finalizedDoc: Document = { ...originalDocInfo, ...updatedDoc, status: 'saved', scanDate: nowStr };
            setWorkspacesState(prev => {
                return prev.map(ws => {
                    const proj = ws.projects.find(p => p.id === projectId);
                    if (!proj) return ws;
                    return {
                        ...ws,
                        projects: ws.projects.map(p => p.id === projectId ? { ...p, items: [finalizedDoc, ...p.items] } : p)
                    };
                });
            });
            setNewlyAddedDocsInfo({ docNames: [finalizedDoc.name], projectId });
            setCurrentPage('documents');
            showToast(t('toasts.docSaved'));
            setEditingDocumentInfo(null);
            setIsPageDirty(false);
        } else {
            // This is for updating an existing document (auto-save).
            // We only update the state and do not navigate away or show a toast.
            setWorkspacesState(prev => {
                return prev.map(ws => {
                    if (ws.id !== originalDocInfo.workspaceId) return ws;
                    return {
                        ...ws,
                        projects: ws.projects.map(p => {
                            if (p.id !== projectId) return p;
                            const updateItemsRecursively = (items: (Document | Template)[]): (Document | Template)[] => {
                                return items.map(item => {
                                    if (item.type === 'document' && item.name === originalDocInfo.name) {
                                        return { ...item, ...updatedDoc, status: 'saved', scanDate: nowStr };
                                    }
                                    if (item.type === 'template') {
                                        return { ...item, documents: updateItemsRecursively(item.documents) as Document[] };
                                    }
                                    return item;
                                });
                            };
                            return { ...p, items: updateItemsRecursively(p.items) };
                        })
                    };
                });
            });
        }
    };
    
    const handleFilesSelectedForProcessing = (files: File[], projectId: string) => {
        // Don't show progress modal, just stay on current page
        // Files will be uploaded via API directly in ReadyToScanModal
        
        // Refresh workspace credits after upload (credits will be deducted for OCR jobs)
        if (selectedWorkspaceId) {
            setTimeout(() => {
                loadWorkspaceCredits(selectedWorkspaceId);
            }, 6000); // Wait 6 seconds for worker service to process and deduct credits
        }
    };
    
    const handleDocumentDelete = (docToDelete: Document, projectId: string) => {
        setWorkspacesState(prevWorkspaces => {
            return prevWorkspaces.map(ws => {
                const projectToUpdate = ws.projects.find(p => p.id === projectId);
                if (!projectToUpdate) return ws;

                // Recursively find and remove the document
                const removeDoc = (items: (Document | Template)[]): (Document | Template)[] => {
                    return items.filter(item => {
                        if (item.type === 'document' && item.name === docToDelete.name) {
                            return false; // remove
                        }
                        if (item.type === 'template') {
                            item.documents = removeDoc(item.documents) as Document[];
                        }
                        return true; // keep
                    });
                };

                const updatedItems = removeDoc(projectToUpdate.items);

                const newProjects = ws.projects.map(p =>
                    p.id === projectId ? { ...p, items: updatedItems } : p
                );
                return { ...ws, projects: newProjects };
            });
        });
        showToast(t('toasts.docDeleted', { name: docToDelete.name }));
    };

    const allProjects = useMemo(() => workspaces.flatMap(ws => ws.projects), [workspaces]);
  const currentWorkspaceProjects = useMemo(() => {
    const workspace = workspaces.find(ws => ws.id === selectedWorkspaceId);
    return workspace ? workspace.projects : [];
  }, [workspaces, selectedWorkspaceId]);

  const currentWorkspace = workspaces.find(ws => ws.id === selectedWorkspaceId);
  const currentProject = currentWorkspace?.projects.find(p => p.id === selectedProjectId);

  const handleNavigateToEdit = (doc: Document) => {
    // Don't navigate to edit page, just stay on home page
    return;
    /*
    if (currentWorkspace && currentProject) {
        const enrichedDoc: EnrichedDocument = {
            ...doc,
            workspaceId: currentWorkspace.id,
            workspaceName: currentWorkspace.name,
            projectId: currentProject.id,
            projectName: currentProject.name,
        };
        setEditingDocumentInfo(enrichedDoc);
    } else {
        console.error("Cannot navigate to edit page: workspace or project not selected.");
    }
    */
  };

  const renderPage = () => {
    if (batchEditingInfo) {
        return <BatchEditDocumentPage 
            documents={batchEditingInfo.docs} 
            user={user}
            onBack={handleNavigateBack}
            onSave={(updatedDocs) => handleBatchSave(updatedDocs, batchEditingInfo.projectId)}
            onSetDirty={setIsPageDirty}
            t={t}
            onLogout={handleLogout}
        />
    }

     if (editingDocumentInfo) {
        return <EditDocumentPage
            document={editingDocumentInfo}
            user={user}
            onBack={handleNavigateBack}
            onSave={(updatedDoc) => handleSingleSave(updatedDoc, editingDocumentInfo)}
            onSetDirty={setIsPageDirty}
            t={t}
            onLogout={handleLogout}
        />
    }
      
    if (!currentProject) {
        return <NoProjectSelected t={t} />;
    }
    
    // The UI for switching pages (like the sidebar) has been removed,
    // so we default to the new HomePage layout.
    return <HomePage
        user={user}
        project={currentProject}
        onBack={handleBackToProjectSelection}
        onFilesSelectedForProcessing={handleFilesSelectedForProcessing}
        onDocumentClick={handleNavigateToEdit}
        t={t}
        onLogout={handleLogout}
        onDocumentDelete={handleDocumentDelete}
        credits={workspaceCredits}
        onRefreshCredits={() => selectedWorkspaceId && loadWorkspaceCredits(selectedWorkspaceId)}
    />;
  };

  const overallProgress = uploadingState
    ? Math.min(100, Math.round(
        ((uploadingState.currentFileIndex * 100 + uploadingState.progress) /
          (uploadingState.files.length * 100)) *
          100
      ))
    : 0;

  // Handle OAuth callback
  const urlParams = new URLSearchParams(window.location.search);
  const isOAuthCallback = urlParams.has('token') || urlParams.has('accessToken');
  
  if (isOAuthCallback) {
    return (
      <div className="bg-[#F2F2F7] min-h-screen flex items-center justify-center font-sans">
        <div className="w-full max-w-md h-screen bg-white shadow-2xl flex flex-col overflow-hidden">
          <CallbackHandler />
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-[#F2F2F7] min-h-screen flex items-center justify-center font-sans">
        <div className="w-full max-w-md h-screen bg-white shadow-2xl flex flex-col overflow-hidden">
          <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
          </div>
        </div>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return (
      <div className="bg-[#F2F2F7] min-h-screen flex items-center justify-center font-sans">
        <div className="w-full max-w-md h-screen bg-white shadow-2xl flex flex-col overflow-hidden">
            <Login onLogin={handleLogin} t={t} />
        </div>
      </div>
    );
  }

  if (!isWorkspaceConfirmed) {
    // Show loading state while fetching workspaces
    if (workspacesLoading) {
      return (
        <div className="bg-[#F2F2F7] min-h-screen flex items-center justify-center font-sans">
          <div className="w-full max-w-md h-screen bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="flex-1 flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black"></div>
            </div>
          </div>
        </div>
      );
    }

    // Show error state if workspace loading failed
    if (workspacesError) {
      return (
        <div className="bg-[#F2F2F7] min-h-screen flex items-center justify-center font-sans">
          <div className="w-full max-w-md h-screen bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center">
                <p className="text-red-600 mb-4">{workspacesError}</p>
                <button 
                  onClick={loadWorkspaces}
                  className="bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors"
                >
                  ลองใหม่
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
        <div className="bg-[#F2F2F7] min-h-screen flex items-center justify-center font-sans">
            <div className="w-full max-w-md h-screen bg-white shadow-2xl overflow-hidden">
              <WorkspaceSelectionPage
                workspaces={workspaces}
                onConfirmWorkspace={handleWorkspaceSelectionConfirm}
                user={user}
                t={t}
                onLogout={handleLogout}
              />
            </div>
        </div>
    );
  }

  if (!isProjectConfirmed) {
    return (
        <div className="bg-[#F2F2F7] min-h-screen flex items-center justify-center font-sans">
            <div className="w-full max-w-md h-screen bg-white shadow-2xl overflow-hidden">
              <ProjectSelectionPage
                projects={currentWorkspaceProjects}
                onConfirmProject={handleProjectSelectionConfirm}
                user={user} 
                t={t}
                onLogout={handleLogout}
                onBack={workspaces.length > 1 ? handleBackToWorkspaceSelection : undefined}
                credits={workspaceCredits}
              />
            </div>
        </div>
    );
  }

  return (
    <div className="bg-[#F2F2F7] min-h-screen flex items-center justify-center font-sans">
       {/* Removed progress modal - no longer needed */}
       <NavigationConfirmationModal isOpen={!!navigationTarget} onConfirm={confirmNavigation} onCancel={cancelNavigation} t={t} />
       {toast && <Toast message={toast.message} onClose={() => setToast(null)} />}
      <div className="relative w-full max-w-md h-screen bg-white flex flex-col overflow-hidden shadow-2xl">
        <main className="flex-1 overflow-y-auto no-scrollbar">
          {renderPage()}
        </main>
      </div>
    </div>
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