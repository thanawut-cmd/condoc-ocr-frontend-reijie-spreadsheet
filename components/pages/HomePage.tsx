
import React, { useState, useMemo, useRef, useEffect, Dispatch, SetStateAction } from 'react';
import { Project, User, Document, Template, EnrichedDocument, ScannedBatch } from '../../App';
import MainHeader from '../Header';
import FileUpload from '../home/FileUpload';
import UploadModal from '../modals/UploadModal';
import ReadyToScanModal from '../modals/ReadyToScanModal';
import RecentDocuments from '../home/RecentDocuments';
import CameraCapture from '../CameraCapture';
import { apiService } from '../../lib/api';
import AppFooter from '../AppFooter';
import BackTitleSection from '../BackTitleSection';
import FloatingBackButton from '../FloatingBackButton';
import FloatingBackButtonOutside from '../FloatingBackButtonOutside';

interface HomePageProps {
  user: User;
  project: Project;
  workspace?: { id: string; name: string };
  workspaceId: string;
  scannedBatches: ScannedBatch[];
  onBack?: () => void;
  onFilesSelectedForProcessing: (files: File[], projectId: string) => void;
  onDocumentClick: (doc: EnrichedDocument) => void;
  onBatchClick: (batch: ScannedBatch) => void;
  onDeleteDocument: (doc: EnrichedDocument) => void;
  onDeleteBatch: (batch: ScannedBatch) => void;
  onDeleteDocumentDirect?: (doc: EnrichedDocument) => Promise<void>; // Direct delete for bulk ops
  onDeleteBatchDirect?: (batch: ScannedBatch) => Promise<void>; // Direct delete for bulk ops
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
  newlyAddedDocsInfo: { docIds: string[], projectId: string } | null;
  newlyAddedBatchInfo: { batchId: string, projectId: string } | null;
  credits?: number;
  onRefreshCredits?: () => void;
  documentsRefreshTrigger?: number;
  onLogoClick?: () => void;
  onShowToast?: (message: string, type?: 'success' | 'processing' | 'deleted') => void;
  onLoadDocuments: (projectId: string, userName: string, projectName: string) => Promise<Document[]>;
  cachedDocuments?: Document[];
  onAddMockDocument?: (docId: string, filename: string, jobId: string) => void;
  viewedDocs?: Set<string>;
  sessionNewDocs?: Set<string>;
  sessionNewBatches?: Set<string>;
  sessionProcessedDocs?: Set<string>;
  onUpdateSessionNewDocs?: Dispatch<SetStateAction<Set<string>>>;
  onUpdateSessionProcessedDocs?: Dispatch<SetStateAction<Set<string>>>;
  sessionTrashedDocs?: Set<string>;
}

// Helper to parse "DD/MM/YYYY - HH:mm" strings back into Date objects for sorting
const parseDateString = (dateStr: string): Date => {
    if (!dateStr || !dateStr.includes(' - ')) return new Date(0); // Invalid date
    const [datePart, timePart] = dateStr.split(' - ');
    const [day, month, year] = datePart.split('/').map(Number);
    const [hours, minutes] = timePart.split(':').map(Number);
    // month is 0-indexed in JS Date
    return new Date(year, month - 1, day, hours, minutes);
};

const HomePage: React.FC<HomePageProps> = ({
  user,
  project,
  workspace,
  workspaceId,
  scannedBatches,
  onBack,
  onFilesSelectedForProcessing,
  onDocumentClick,
  onBatchClick,
  onDeleteDocument,
  onDeleteBatch,
  onDeleteDocumentDirect,
  onDeleteBatchDirect,
  t,
  onLogout,
  newlyAddedDocsInfo,
  newlyAddedBatchInfo,
  credits,
  onRefreshCredits,
  documentsRefreshTrigger,
  onLogoClick,
  onShowToast,
  onLoadDocuments,
  cachedDocuments,
  onAddMockDocument: _onAddMockDocument,
  viewedDocs: _viewedDocs,
  sessionNewDocs: externalSessionNewDocs,
  sessionNewBatches: externalSessionNewBatches,
  sessionProcessedDocs: _externalSessionProcessedDocs,
  onUpdateSessionNewDocs,
  onUpdateSessionProcessedDocs: _onUpdateSessionProcessedDocs,
  sessionTrashedDocs: _sessionTrashedDocs,
}) => {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isReadyToScanModalOpen, setIsReadyToScanModalOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const [uploadSource, setUploadSource] = useState<'camera' | 'file' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [localSessionNewDocs, setLocalSessionNewDocs] = useState<Set<string>>(
    externalSessionNewDocs ? new Set(externalSessionNewDocs) : new Set()
  );
  const [localSessionNewBatches, setLocalSessionNewBatches] = useState<Set<string>>(
    externalSessionNewBatches ? new Set(externalSessionNewBatches) : new Set()
  );
  const [projectDocuments, setProjectDocuments] = useState<Document[]>(cachedDocuments || []);
  const [documentsLoading, setDocumentsLoading] = useState<boolean>(!cachedDocuments || cachedDocuments.length === 0);
  const [pollingTimeoutId, setPollingTimeoutId] = useState<NodeJS.Timeout | null>(null);
  const [pollingAttempts, setPollingAttempts] = useState<number>(0);
  const [lastPollTime, setLastPollTime] = useState<number>(0);
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    if (externalSessionNewDocs) {
      setLocalSessionNewDocs(new Set(externalSessionNewDocs));
    }
  }, [externalSessionNewDocs]);

  useEffect(() => {
    if (externalSessionNewBatches) {
      setLocalSessionNewBatches(new Set(externalSessionNewBatches));
    }
  }, [externalSessionNewBatches]);

  const sessionNewDocs = externalSessionNewDocs ?? localSessionNewDocs;
  const sessionNewBatches = externalSessionNewBatches ?? localSessionNewBatches;

  const updateSessionNewDocs = (updater: (prev: Set<string>) => Set<string>) => {
    setLocalSessionNewDocs(prev => updater(new Set(prev)));
    if (onUpdateSessionNewDocs) {
      onUpdateSessionNewDocs(prev => updater(new Set(prev)));
    }
  };

  const updateSessionNewBatches = (updater: (prev: Set<string>) => Set<string>) => {
    setLocalSessionNewBatches(prev => updater(new Set(prev)));
  };

  // Check if mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (newlyAddedDocsInfo && newlyAddedDocsInfo.projectId === project.id) {
      updateSessionNewDocs(prev => {
        const newSet = new Set(prev);
        newlyAddedDocsInfo.docIds.forEach(id => newSet.add(id));
        return newSet;
      });
    }
  }, [newlyAddedDocsInfo, project.id]);

  useEffect(() => {
    if (newlyAddedBatchInfo && newlyAddedBatchInfo.projectId === project.id) {
      updateSessionNewBatches(prev => {
        const newSet = new Set(prev);
        newSet.add(newlyAddedBatchInfo.batchId);
        return newSet;
      });
    }
  }, [newlyAddedBatchInfo, project.id]);

  // Load project documents with cache support
  const loadProjectDocuments = async (isInitialLoad: boolean = false, forceRefresh: boolean = false) => {
    if (!project.id) return;

    // If we have cache and not forcing refresh, use it immediately
    if (cachedDocuments && cachedDocuments.length > 0 && !forceRefresh) {
      // Already initialized from cache, just do background refresh
      const freshDocs = await onLoadDocuments(project.id, user.name, project.name);

      // Only update if data actually changed
      const hasChanges = cachedDocuments.length !== freshDocs.length ||
        freshDocs.some((newDoc, index) => {
          const oldDoc = cachedDocuments[index];
          return !oldDoc ||
                 oldDoc.documentId !== newDoc.documentId ||
                 oldDoc.ocrStatus !== newDoc.ocrStatus ||
                 oldDoc.name !== newDoc.name;
        });

      if (hasChanges) {
        setProjectDocuments(freshDocs);
      }
      return;
    }

    // No cache or force refresh - show loading and fetch
    if (isInitialLoad || forceRefresh) {
      setDocumentsLoading(true);
    }

    try {
      const transformedDocs = await onLoadDocuments(project.id, user.name, project.name);
      setProjectDocuments(transformedDocs);
    } catch (error) {
      console.error('Failed to load project documents:', error);
      setProjectDocuments([]);
    } finally {
      if (isInitialLoad || forceRefresh) {
        setDocumentsLoading(false);
      }
    }
  };

  // Load documents when component mounts or project changes
  useEffect(() => {
    // Check if we have cache - if yes, don't fetch immediately
    const hasCache = cachedDocuments && cachedDocuments.length > 0;

    // Only fetch if no cache exists
    if (!hasCache) {
      loadProjectDocuments(true); // Show loading since no cache
    }
    // If cache exists, we already have the data - no need to fetch immediately
    // Polling will handle updates if there are processing documents
  }, [project.id]);

  // Watch for documents refresh trigger changes
  useEffect(() => {
    if (documentsRefreshTrigger && documentsRefreshTrigger > 0) {
      loadProjectDocuments(false, true); // Refresh with loading (force refresh)
    }
  }, [documentsRefreshTrigger]);

  // Smart polling with exponential backoff and debouncing
  useEffect(() => {
    // Check if any documents are processing
    const hasProcessingDocs = projectDocuments.some(doc =>
      doc.ocrStatus === 'queued' || doc.ocrStatus === 'running'
    );

    if (hasProcessingDocs) {
      // Calculate polling interval with exponential backoff
      // Start at 3s, then 6s, 12s, 24s, max 30s
      const baseInterval = 3000;
      const maxInterval = 30000;
      const interval = Math.min(baseInterval * Math.pow(2, pollingAttempts), maxInterval);

      // Debounce: ensure at least interval time has passed since last poll
      const timeSinceLastPoll = Date.now() - lastPollTime;
      const delay = Math.max(interval - timeSinceLastPoll, 0);

      // Schedule next poll
      const timeoutId = setTimeout(() => {
        // Check if tab is active before polling
        if (!document.hidden) {
          loadProjectDocuments(false); // Polling - no loading spinner
          setLastPollTime(Date.now());
          setPollingAttempts(prev => prev + 1);
        } else {
          // If tab is hidden, reset attempts for when it becomes active
          setPollingAttempts(0);
        }
      }, delay);

      setPollingTimeoutId(timeoutId);

      // Cleanup on unmount or when dependencies change
      return () => {
        clearTimeout(timeoutId);
      };
    } else {
      // No documents processing, clear timeout and reset
      if (pollingTimeoutId) {
        clearTimeout(pollingTimeoutId);
        setPollingTimeoutId(null);
      }
      setPollingAttempts(0);
    }
  }, [projectDocuments, pollingAttempts, lastPollTime]);

  // Handle visibility change to pause/resume polling
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // Tab became active, reset polling attempts for fresh start
        setPollingAttempts(0);
        // Check for updates immediately
        const hasProcessingDocs = projectDocuments.some(doc =>
          doc.ocrStatus === 'queued' || doc.ocrStatus === 'running'
        );
        if (hasProcessingDocs) {
          loadProjectDocuments(false); // Visibility change - no loading spinner
          setLastPollTime(Date.now());
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [projectDocuments]);

  const handleOpenUploadModal = () => setIsUploadModalOpen(true);
  
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const newFiles = Array.from(event.target.files);
      
      // If modal is already open, append files instead of replacing
      if (isReadyToScanModalOpen) {
        setStagedFiles(prev => [...prev, ...newFiles]);
      } else {
        setStagedFiles(newFiles);
        setUploadSource('file');
        setIsReadyToScanModalOpen(true);
      }
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSelectFilesClick = () => {
    setIsUploadModalOpen(false);
    fileInputRef.current?.click();
  };
  
  const handleCameraClick = () => {
    console.log('Camera button clicked');
    setIsUploadModalOpen(false);
    setIsCameraOpen(true);
    console.log('Camera state set to true');
  };

  const handleCameraCapture = (file: File) => {
    // If modal is already open, append files instead of replacing
    if (isReadyToScanModalOpen && uploadSource === 'camera') {
      setStagedFiles(prev => [...prev, file]);
    } else {
      setStagedFiles([file]);
      setUploadSource('camera');
      setIsReadyToScanModalOpen(true);
    }
    setIsCameraOpen(false);
  };
  
  const handleConfirmScan = async (filesToScan: File[]) => {
    // Modal already closed by ReadyToScanModal itself
    setStagedFiles([]);

    // Show success notification
    // Process files (this was moved to ReadyToScanModal)

    // Reset polling attempts for immediate fresh polling
    setPollingAttempts(0);
    setLastPollTime(0);

    // Immediate refresh to show new documents with "processing" status
    await loadProjectDocuments();
    
    // Additional refresh after a short delay to catch quick processes
    setTimeout(async () => {
      await loadProjectDocuments();
    }, 2000);
    
    // Another refresh after longer delay for slower processes
    setTimeout(async () => {
      await loadProjectDocuments();
    }, 5000);
    
    if (onRefreshCredits) {
      onRefreshCredits();
    }

    // The smart polling system will automatically handle status updates
    // No need for duplicate polling here
  };

  const displayItems = useMemo(() => {
    // Use API documents instead of mock data from project.items
    // Documents are already sorted by createdAt desc from API
    const sortedDocs = projectDocuments
      .filter(doc => doc.status !== 'trashed');
    
    const enrichedDocs: EnrichedDocument[] = sortedDocs.map(doc => ({
      ...doc,
      workspaceId: 'ws_1', // Placeholder, not available in HomePage props
      workspaceName: 'Placeholder WS', // Placeholder
      projectId: project.id,
      projectName: project.name
    }));

    const combined: (EnrichedDocument | ScannedBatch)[] = [...scannedBatches, ...enrichedDocs];

    combined.sort((a, b) => {
        const dateStrA = 'scanDate' in a ? a.scanDate : a.createdAt;
        const dateStrB = 'scanDate' in b ? b.scanDate : b.createdAt;
        const dateA = parseDateString(dateStrA);
        const dateB = parseDateString(dateStrB);
        return dateB.getTime() - dateA.getTime();
    });
    
    return combined;
  }, [projectDocuments, scannedBatches, project.id]);

  return (
    <>
      <div className="home-page-wrapper min-h-screen bg-[#F2F2F7] relative flex flex-col">
        <div className="home-page-main flex-1 flex flex-col">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
            multiple
            accept="image/*,application/pdf,.heic"
          />
          {/* Fixed Header - Use sticky positioning for better iframe support */}
          <div className="home-header-container sticky-header top-0 left-0 right-0 bg-[#F2F2F7]">
          <MainHeader
            title={project.name}
            subtitle={workspace?.name || project.name}
            onBack={onBack}
            user={user}
            onLogout={onLogout}
            credits={credits}
            workspaceId={workspaceId}
            t={t}
            onLogoClick={onLogoClick}
          />
        </div>

      {/* Back Button + Document Title */}
      <BackTitleSection
        title="เอกสาร"
        onBack={onBack}
        className="pb-2 pt-1 md:pt-2"
        sectionId="home-back-title"
      />

      <FloatingBackButtonOutside
        isVisible={!!onBack}
        onBack={onBack || (() => {})}
        topPosition={76}
        triggerElementId="home-back-title"
        hideOnScroll={true}
        scrollMargin="-3% 0px -65% 0px"
      />

      {/* Fixed Upload Section - Mobile only */}
      <div className="home-mobile-upload md:hidden sticky top-[56px] left-0 right-0 z-40 bg-[#F2F2F7]">
        <div className="pt-2 pb-0 px-4">
          <FileUpload
              onUploadClick={handleOpenUploadModal}
              onFilesSelected={(files) => {
                setStagedFiles(files);
                setUploadSource('file');
                setIsReadyToScanModalOpen(true);
              }}
              currentProjectId={project.id}
              currentProjectName={project.name}
              t={t}
          />
        </div>

      </div>

      {/* Main content - Remove top padding since we're using sticky now */}
      <main className="home-main md:pt-0">
        <div className="home-main-content p-4 pb-24 md:max-w-[1200px] md:mx-auto md:px-24 md:pb-32">

          {/* Desktop version - Not fixed */}
          <div className="home-desktop-upload hidden md:block mb-4">
            <FileUpload
                onUploadClick={handleOpenUploadModal}
                onFilesSelected={(files) => {
                  setStagedFiles(files);
                  setUploadSource('file');
                  setIsReadyToScanModalOpen(true);
                }}
                currentProjectId={project.id}
                currentProjectName={project.name}
                t={t}
            />
          </div>

          {/* Recent Documents Section */}
          <RecentDocuments
              key={project.id}
              items={displayItems}
              onViewDocument={onDocumentClick}
              onViewBatch={onBatchClick}
              onDeleteDocument={onDeleteDocument}
              onDeleteBatch={onDeleteBatch}
              onDeleteDocumentDirect={onDeleteDocumentDirect}
              onDeleteBatchDirect={onDeleteBatchDirect}
              onRefreshDocuments={() => loadProjectDocuments(false, true)}
              t={t}
              sessionNewDocs={sessionNewDocs}
              sessionNewBatches={sessionNewBatches}
              projectName={project.name}
              isPolling={!!pollingTimeoutId}
              isLoading={documentsLoading}
              hideHeader={false}
              isFromCache={!!(cachedDocuments && cachedDocuments.length > 0)}
          />
        </div>
      </main>
      </div>
      <div className="home-footer">
        <AppFooter />
      </div>
      </div>

      {/* Modals rendered outside relative container */}
      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSelectFilesClick={handleSelectFilesClick}
        onCameraClick={handleCameraClick}
        t={t}
      />

      <ReadyToScanModal
        isOpen={isReadyToScanModalOpen}
        onClose={() => setIsReadyToScanModalOpen(false)}
        files={stagedFiles}
        onFilesChange={setStagedFiles}
        onConfirmScan={handleConfirmScan}
        onAddFilesClick={() => {
          // Check the upload source and open appropriate interface
          if (uploadSource === 'camera') {
            setIsCameraOpen(true);
          } else {
            fileInputRef.current?.click();
          }
        }}
        initialUploadSource={uploadSource}
        selectedProjectId={project.id}
        workspaceId={workspaceId}
        t={t}
        onRefreshCredits={onRefreshCredits}
        onShowToast={onShowToast}
      />

      <CameraCapture
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCameraCapture}
        t={t}
      />
    </>
  );
};

export default HomePage;
