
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
  scannedBatches: ScannedBatch[];
  onBack: () => void;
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
          scannedData: doc.ocrResults || []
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

  const handleOpenUploadModal = () => setIsUploadModalOpen(true);
  
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      setStagedFiles(Array.from(event.target.files));
      setUploadSource('file');
      setIsReadyToScanModalOpen(true);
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
    setIsUploadModalOpen(false);
    setIsCameraOpen(true);
  };

  const handleCameraCapture = (file: File) => {
    setStagedFiles([file]);
    setIsCameraOpen(false);
    setUploadSource('camera');
    setIsReadyToScanModalOpen(true);
  };
  
  const handleConfirmScan = async (filesToScan: File[]) => {
    // Process files
    onFilesSelectedForProcessing(filesToScan, project.id);
    setIsReadyToScanModalOpen(false);
    setStagedFiles([]);
    
    // Reload documents and credits after processing
    setTimeout(() => {
      loadProjectDocuments();
      if (onRefreshCredits) {
        onRefreshCredits();
      }
    }, 2000); // Wait 2 seconds for processing to complete
  };

  const displayItems = useMemo(() => {
    // Use API documents instead of mock data from project.items
    const sortedDocs = projectDocuments
      .filter(doc => doc.status !== 'trashed')
      .sort((a, b) => {
        return parseDateString(b.scanDate).getTime() - parseDateString(a.scanDate).getTime();
      });
    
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
    <div className="flex flex-col h-screen bg-[#F2F2F7]">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        className="hidden"
        multiple
        accept="image/*,application/pdf"
      />
      <Header
        title={project.name}
        onBack={onBack}
        user={user}
        onLogout={onLogout}
        credits={credits}
        t={t}
      />
      <main className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-6 md:max-w-[1200px] md:mx-auto md:pt-24 md:px-24 md:space-y-12">
            <div className="md:text-center">
              <h2 className="text-xl font-bold text-gray-800 mb-2 px-1 md:text-4xl md:mb-6">{t('homePage.addNewDocument')}</h2>
              <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 md:bg-transparent md:p-0 md:shadow-none md:border-none">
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
        onAddFilesClick={handleSelectFilesClick}
        initialUploadSource={uploadSource}
        selectedProjectId={project.id}
        t={t}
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