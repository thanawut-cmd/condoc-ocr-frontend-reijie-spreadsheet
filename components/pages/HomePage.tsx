
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Project, User, Document, Template, EnrichedDocument, ScannedBatch } from '../../App';
import Header from '../Header';
import FileUpload from '../home/FileUpload';
import UploadModal from '../modals/UploadModal';
import ReadyToScanModal from '../modals/ReadyToScanModal';
import RecentDocuments from '../home/RecentDocuments';
import CameraCapture from '../CameraCapture';
import { apiService } from '../../lib/api';

interface HomePageProps {
  user: User;
  project: Project;
  workspaceId: string;
  scannedBatches: ScannedBatch[];
  onBack?: () => void;
  onFilesSelectedForProcessing: (files: File[], projectId: string) => void;
  onDocumentClick: (doc: EnrichedDocument) => void;
  onBatchClick: (batch: ScannedBatch) => void;
  onDeleteDocument: (doc: EnrichedDocument) => void;
  onDeleteBatch: (batch: ScannedBatch) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
  newlyAddedDocsInfo: { docNames: string[], projectId: string } | null;
  newlyAddedBatchInfo: { batchId: string, projectId: string } | null;
  credits?: number;
  onRefreshCredits?: () => void;
  documentsRefreshTrigger?: number;
  onLogoClick?: () => void;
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
  workspaceId,
  scannedBatches,
  onBack,
  onFilesSelectedForProcessing,
  onDocumentClick,
  onBatchClick,
  onDeleteDocument,
  onDeleteBatch,
  t,
  onLogout,
  newlyAddedDocsInfo,
  newlyAddedBatchInfo,
  credits,
  onRefreshCredits,
  documentsRefreshTrigger,
  onLogoClick,
}) => {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isReadyToScanModalOpen, setIsReadyToScanModalOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const [uploadSource, setUploadSource] = useState<'camera' | 'file' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sessionNewDocs, setSessionNewDocs] = useState<Set<string>>(new Set());
  const [sessionNewBatches, setSessionNewBatches] = useState<Set<string>>(new Set());
  const [projectDocuments, setProjectDocuments] = useState<Document[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState<boolean>(false);
  const [pollingTimeoutId, setPollingTimeoutId] = useState<NodeJS.Timeout | null>(null);
  const [pollingAttempts, setPollingAttempts] = useState<number>(0);
  const [lastPollTime, setLastPollTime] = useState<number>(0);
  const [isMobile, setIsMobile] = useState<boolean>(false);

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
        setSessionNewDocs(prev => {
            const newSet = new Set(prev);
            newlyAddedDocsInfo.docNames.forEach(name => newSet.add(name));
            return newSet;
        });
    }
  }, [newlyAddedDocsInfo, project.id]);

  useEffect(() => {
    if (newlyAddedBatchInfo && newlyAddedBatchInfo.projectId === project.id) {
        setSessionNewBatches(prev => {
            const newSet = new Set(prev);
            newSet.add(newlyAddedBatchInfo.batchId);
            return newSet;
        });
    }
  }, [newlyAddedBatchInfo, project.id]);

  // Load project documents from API
  const loadProjectDocuments = async () => {
    if (!project.id) return;
    
    setDocumentsLoading(true);
    try {
      const documents = await apiService.getProjectDocuments(project.id);
      console.log('Loaded project documents:', documents);
      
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
        
        return {
          name: doc.filename || doc.name,
          scanDate: formattedDate,
          createdAt: formattedDate,
          template: project.name,
          type: 'document' as const,
          uploader: { 
            name: user.name, 
            initials: user.name.split(' ').map(n => n[0]).join('').toUpperCase() 
          },
          status: 'saved' as const,
          pageCount: doc.pageCount || 1,
          documentId: doc.id,
          scannedData: doc.ocrResults || [],
          ocrStatus
        };
      });
      
      setProjectDocuments(transformedDocs);
    } catch (error) {
      console.error('Failed to load project documents:', error);
      setProjectDocuments([]);
    } finally {
      setDocumentsLoading(false);
    }
  };

  // Load documents when component mounts or project changes
  useEffect(() => {
    loadProjectDocuments();
  }, [project.id]);

  // Watch for documents refresh trigger changes
  useEffect(() => {
    if (documentsRefreshTrigger && documentsRefreshTrigger > 0) {
      loadProjectDocuments();
    }
  }, [documentsRefreshTrigger]);

  // Smart polling with exponential backoff and debouncing
  useEffect(() => {
    // Clear any existing timeout
    if (pollingTimeoutId) {
      clearTimeout(pollingTimeoutId);
      setPollingTimeoutId(null);
    }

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
          loadProjectDocuments();
          setLastPollTime(Date.now());
          setPollingAttempts(prev => prev + 1);
        } else {
          // If tab is hidden, reset attempts for when it becomes active
          setPollingAttempts(0);
        }
      }, delay);

      setPollingTimeoutId(timeoutId);
    } else {
      // Reset attempts when no documents are processing
      setPollingAttempts(0);
    }

    // Cleanup on unmount or when dependencies change
    return () => {
      if (pollingTimeoutId) {
        clearTimeout(pollingTimeoutId);
      }
    };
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
          loadProjectDocuments();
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
    <div className="min-h-screen bg-[#F2F2F7] relative">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        className="hidden"
        multiple
        accept="image/*,application/pdf,.heic"
      />
      {/* Fixed Header - Use sticky positioning for better iframe support */}
      <div className="sticky top-0 left-0 right-0 z-50">
        <Header
          title={project.name}
          onBack={onBack}
          user={user}
          onLogout={onLogout}
          credits={credits}
          t={t}
          onLogoClick={onLogoClick}
        />
      </div>
      
      {/* Fixed Upload Section - Mobile only */}
      <div className="md:hidden sticky top-[56px] left-0 right-0 z-40 bg-[#F2F2F7] border-b border-gray-200 pb-4">
        <div className="p-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-2 px-1">{t('homePage.addNewDocument')}</h2>
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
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
        </div>
        
        {/* Recent Documents Header - Also Fixed on Mobile */}
        <div className="px-4 mt-6">
          <div className="flex items-center justify-between mb-2 px-1">
            <h2 className="text-xl font-bold text-gray-800">{t('homePage.aiScannedRecent')}</h2>
            {projectDocuments.some(doc => doc.ocrStatus === 'queued' || doc.ocrStatus === 'running') && pollingTimeoutId && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500"></div>
                <span>กำลังอัปเดตสถานะ...</span>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Main content - Remove top padding since we're using sticky now */}
      <main className="md:pt-4">
        <div className="p-4 pb-24 md:max-w-[1200px] md:mx-auto md:px-24 md:pb-32">
          {/* Desktop version - Not fixed */}
          <div className="hidden md:block mb-12">
            <div className="text-center">
              <h2 className="text-4xl font-bold text-gray-800 mb-6">{t('homePage.addNewDocument')}</h2>
              <div className="bg-transparent p-0 shadow-none border-none">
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
          </div>
          
          {/* Recent Documents Section */}
          <RecentDocuments
              items={displayItems}
              onViewDocument={onDocumentClick}
              onViewBatch={onBatchClick}
              onDeleteDocument={onDeleteDocument}
              onDeleteBatch={onDeleteBatch}
              t={t}
              sessionNewDocs={sessionNewDocs}
              sessionNewBatches={sessionNewBatches}
              projectName={project.name}
              isPolling={!!pollingTimeoutId}
              hideHeader={isMobile}
          />
        </div>
      </main>
      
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
      />

      <CameraCapture
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCameraCapture}
        t={t}
      />
    </div>
  );
};

export default HomePage;