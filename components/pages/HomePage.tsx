import React, { useState, useRef, useMemo, useEffect } from 'react';
import { apiService } from '../../lib/api';
import { Project, User, Document, Template } from '../../App';
import FileUpload from '../home/FileUpload';
import UploadModal from '../modals/UploadModal';
import ReadyToScanModal from '../modals/ReadyToScanModal';
import CameraCapture from '../CameraCapture';
import { TrashIcon } from '../icons/TrashIcon';
import { DownloadIcon } from '../icons/DownloadIcon';
import { ClockIcon } from '../icons/ClockIcon';
import Header from '../Header';
import { FileIcon } from '../icons/FileIcon';


const VerticalEllipsisIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01" />
    </svg>
);


// --- Confirmation Modal for Deletion ---
interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message, t }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[102]">
            <div className="bg-white p-6 rounded-2xl shadow-lg w-full max-w-[26rem] mx-4">
                <h2 className="text-xl font-bold text-gray-900">{title}</h2>
                <p className="text-base text-gray-600 my-4">{message}</p>
                <div className="flex justify-end gap-3">
                    <button onClick={onClose} className="bg-white text-gray-800 font-semibold py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-100 text-base">
                        {t('cancel')}
                    </button>
                    <button onClick={onConfirm} className="bg-red-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-700 text-base">
                        {t('delete')}
                    </button>
                </div>
            </div>
        </div>
    );
};


// --- Actions Dropdown Component ---
interface DocumentActionsDropdownProps {
  onDownload: () => void;
  onDelete: () => void;
  onClose: () => void;
  t: (key: string) => string;
}

const DocumentActionsDropdown: React.FC<DocumentActionsDropdownProps> = ({ onDownload, onDelete, onClose, t }) => {
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  return (
    <div ref={dropdownRef} className="absolute top-10 right-4 w-56 bg-white rounded-xl shadow-lg border border-gray-200 z-10 p-2">
      <button
        onClick={onDownload}
        className="w-full flex items-center gap-3 px-4 py-3 text-base text-gray-700 rounded-md hover:bg-gray-100"
      >
        <DownloadIcon className="h-6 w-6" />
        <span>Download</span>
      </button>
      <button
        onClick={onDelete}
        className="w-full flex items-center gap-3 px-4 py-3 text-base text-red-600 rounded-md hover:bg-red-50"
      >
        <TrashIcon className="h-6 w-6" />
        <span>{t('delete')}</span>
      </button>
    </div>
  );
};


// --- Scanned Document Component ---
const CheckCircleIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
    </svg>
);

interface ScannedDocumentProps {
    doc: Document;
    t: (key: string) => string;
    onClick: () => void;
    onDownload: (doc: Document) => void;
    onDelete: (doc: Document) => void;
}

// Helper function to parse the custom date string format
const parseScanDate = (dateString: string): Date => {
    const [datePart, timePart] = dateString.split(' - ');
    if (!datePart || !timePart) return new Date(0);
    const [day, month, year] = datePart.split('/').map(Number);
    const [hours, minutes] = timePart.split(':').map(Number);
    // JS Date constructor uses 0-indexed months
    if (isNaN(day) || isNaN(month) || isNaN(year) || isNaN(hours) || isNaN(minutes)) {
        return new Date(0);
    }
    return new Date(year, month - 1, day, hours, minutes);
};

const ScannedDocument: React.FC<ScannedDocumentProps> = ({ doc, t, onClick, onDownload, onDelete }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const statusConfig = useMemo(() => ({
        new: {
          text: t('status.pending'), // รอตรวจสอบ (Pending Review)
          icon: <ClockIcon className="h-4 w-4" />,
          className: 'bg-yellow-100 text-yellow-700',
        },
        newly_saved: {
          text: t('new'), // ใหม่ (New)
          icon: <CheckCircleIcon />,
          className: 'bg-blue-100 text-blue-700',
        }
    }), [t]);

    const FIVE_MINUTES_IN_MS = 5 * 60 * 1000;
    const createdTimestamp = doc.createdAt ? parseScanDate(doc.createdAt).getTime() : 0;
    const isNewlyCreated = (new Date().getTime() - createdTimestamp) < FIVE_MINUTES_IN_MS;

    let badgeType: 'new' | 'newly_saved' | null = null;
    if (doc.status === 'new') {
        badgeType = 'new';
    } else if (doc.status === 'saved' && isNewlyCreated) {
        badgeType = 'newly_saved';
    }
    
    const config = badgeType ? statusConfig[badgeType] : null;

    const handleEllipsisClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(prev => !prev);
    };

    return (
        <div 
            onClick={onClick}
            className={`relative bg-white rounded-xl p-4 shadow-sm cursor-pointer transition-all hover:shadow-md hover:-translate-y-0.5 active:translate-y-0 active:shadow-sm ${isMenuOpen ? 'z-20' : ''}`}
        >
            <div className="flex justify-between items-start gap-4">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                    <FileIcon className="h-6 w-6 text-gray-400 flex-shrink-0 mt-0.5" />
                    <div className="min-w-0">
                        <h2 className="text-base font-semibold text-black truncate" title={doc.name}>{doc.name}</h2>
                        <p className="text-sm text-gray-500 mt-1 truncate" title={doc.template}>{doc.template}</p>
                        <p className="text-sm text-gray-500 mt-1">{t('scanDate')}: {doc.scanDate}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                    {config && (
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${config.className}`}>
                            {config.icon}
                            <span>{config.text}</span>
                        </div>
                    )}
                    <button onClick={handleEllipsisClick} className="relative z-20 p-1 text-gray-400 hover:text-gray-600">
                        <VerticalEllipsisIcon />
                    </button>
                    {isMenuOpen && (
                        <DocumentActionsDropdown
                            onDownload={() => { onDownload(doc); setIsMenuOpen(false); }}
                            onDelete={() => { onDelete(doc); setIsMenuOpen(false); }}
                            onClose={() => setIsMenuOpen(false)}
                            t={t}
                        />
                    )}
                </div>
            </div>
        </div>
    );
};


// --- HomePage Props ---
interface HomePageProps {
  user: User;
  project: Project;
  onBack: () => void;
  onFilesSelectedForProcessing: (files: File[], projectId: string) => void;
  onDocumentClick: (doc: Document) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
  onDocumentDelete: (doc: Document, projectId: string) => void;
  credits?: number;
  onRefreshCredits?: () => void;
}

const HomePage: React.FC<HomePageProps> = ({ user, project, onBack, onFilesSelectedForProcessing, onDocumentClick, t, onLogout, onDocumentDelete, credits, onRefreshCredits }) => {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [stagedFiles, setStagedFiles] = useState<File[] | null>(null);
  const [uploadSource, setUploadSource] = useState<'camera' | 'file' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteTarget, setDeleteTarget] = useState<Document | null>(null);
  const [apiDocuments, setApiDocuments] = useState<any[]>([]);
  const [ocrJobs, setOcrJobs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setStagedFiles(prev => (prev ? [...prev, ...newFiles] : newFiles));
      setIsUploadModalOpen(false);
    }
    // Reset the input value to allow selecting the same file again
    if (e.target) {
      e.target.value = '';
    }
  };
  
  const handleConfirmScan = (filesToScan: File[]) => {
      onFilesSelectedForProcessing(filesToScan, project.id);
      setStagedFiles(null);
      setUploadSource(null);
      // Refresh project data after upload to show new documents
      setTimeout(() => {
        fetchProjectData();
      }, 2000); // Wait 2 seconds for upload to complete
      
      // Refresh credits after OCR job starts and worker processes it
      if (onRefreshCredits) {
        setTimeout(() => {
          onRefreshCredits();
        }, 8000); // Wait 8 seconds for worker service to process and deduct credits
      }
  };
  
  const handleAddMoreFiles = () => {
      if (uploadSource === 'camera') {
        cameraInputRef.current?.click();
      } else {
        fileInputRef.current?.click();
      }
  };

  const handleSelectFilesClick = () => {
    setUploadSource('file');
    fileInputRef.current?.click();
  };

  const handleCameraClick = () => {
    setUploadSource('camera');
    setIsUploadModalOpen(false);
    setIsCameraOpen(true);
  };

  const handleCameraCapture = (file: File) => {
    setStagedFiles([file]);
    setIsCameraOpen(false);
  };
  
  const handleCloseReadyToScanModal = () => {
    setStagedFiles(null);
    setUploadSource(null);
  };

  const handleDownload = (doc: Document) => {
    const blob = new Blob([""], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = doc.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleDeleteRequest = (doc: Document) => {
    setDeleteTarget(doc);
  };

  const handleConfirmDelete = () => {
    if (deleteTarget) {
      onDocumentDelete(deleteTarget, project.id);
      setDeleteTarget(null);
    }
  };

  // Fetch documents and OCR jobs from API
  const fetchProjectData = async () => {
    try {
      setIsLoading(true);
      const [documents, jobs] = await Promise.all([
        apiService.getProjectDocuments(project.id),
        apiService.getProjectOcrJobs(project.id)
      ]);
      setApiDocuments(documents);
      setOcrJobs(jobs);
    } catch (error) {
      console.error('Failed to fetch project data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectData();
  }, [project.id]);

  // Convert API documents to Document format for display
  const convertApiDocumentToDocument = (apiDoc: any): Document => {
    const latestJob = apiDoc.latestOcrJob;
    const formatDate = (date: string | Date) => {
      const d = new Date(date);
      return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()} - ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    };

    return {
      type: 'document',
      name: apiDoc.filename,
      template: apiDoc.mimeType || 'Unknown',
      scanDate: formatDate(apiDoc.createdAt),
      createdAt: formatDate(apiDoc.createdAt),
      status: latestJob ? (latestJob.status === 'succeeded' ? 'saved' : latestJob.status === 'failed' ? 'new' : 'new') : 'new'
    };
  };

  const documents = useMemo(() => {
    // Use API documents if available, otherwise fall back to static data
    if (apiDocuments.length > 0) {
      return apiDocuments
        .map(convertApiDocumentToDocument)
        .slice(0, 10);
    }

    // Fallback to existing static logic
    const allDocs: Document[] = [];
    const collectDocs = (items: (Document | Template)[]) => {
        items.forEach(item => {
            if (item.type === 'document' && item.status !== 'trashed') {
                allDocs.push(item);
            } else if (item.type === 'template') {
                collectDocs(item.documents);
            }
        });
    };
    collectDocs(project.items);

    allDocs.sort((a, b) => parseScanDate(b.scanDate).getTime() - parseScanDate(a.scanDate).getTime());
    
    return allDocs.slice(0, 10);
  }, [project.items, apiDocuments]);


  return (
    <div className="w-full h-full bg-[#F2F2F7] flex flex-col font-sans">
      <Header
        title={project.name}
        onBack={onBack}
        user={user}
        onLogout={onLogout}
        credits={credits}
        t={t}
      />

      {/* Main Content */}
      <main className="p-4 flex-1 overflow-y-auto no-scrollbar">
        <div className="bg-white p-4 rounded-xl shadow-sm mb-6">
            <h2 className="text-[20px] font-bold text-gray-800 mb-4">เพิ่มเอกสารใหม่</h2>
            <FileUpload
                onFilesSelected={onFilesSelectedForProcessing}
                onUploadClick={() => setIsUploadModalOpen(true)}
                currentProjectId={project.id}
                currentProjectName={project.name}
                t={t}
            />
        </div>

        <div className="flex justify-between items-center mb-4">
             <h1 className="text-[20px] font-bold text-black">เอกสารที่ AI อ่านล่าสุด</h1>
        </div>
        
        <div className="space-y-3">
            {isLoading ? (
                <div className="bg-white rounded-xl p-8 shadow-sm text-center text-gray-500">
                    <p>กำลังโหลด...</p>
                </div>
            ) : documents.length > 0 ? (
                documents.map((doc, index) => (
                    <ScannedDocument 
                        key={`${doc.name}-${index}`} 
                        doc={doc} 
                        t={t} 
                        onClick={() => onDocumentClick(doc)}
                        onDownload={handleDownload}
                        onDelete={handleDeleteRequest}
                    />
                ))
            ) : (
                <div className="bg-white rounded-xl p-8 shadow-sm text-center text-gray-500">
                    <p>{t('homePage.noRecentDocs')}</p>
                    <p className="text-sm">{t('homePage.uploadToStart')}</p>
                </div>
            )}
        </div>
      </main>

      {/* Hidden Inputs and Modal */}
      <input 
        ref={fileInputRef} 
        type="file" 
        multiple 
        className="hidden" 
        onChange={handleFileChange} 
        accept=".jpg,.jpeg,.png,.webp,.pdf" 
      />
      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSelectFilesClick={handleSelectFilesClick}
        onCameraClick={handleCameraClick}
        t={t}
      />
      <CameraCapture
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCameraCapture}
        t={t}
      />
      <ReadyToScanModal
        isOpen={stagedFiles !== null}
        onClose={handleCloseReadyToScanModal}
        files={stagedFiles || []}
        onFilesChange={setStagedFiles}
        onConfirmScan={handleConfirmScan}
        onAddFilesClick={handleAddMoreFiles}
        initialUploadSource={uploadSource}
        selectedProjectId={project.id}
        onRefreshData={fetchProjectData}
        t={t}
      />
       <ConfirmationModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={t('modals.deleteDoc.title')}
        message={t('modals.deleteDoc.message', { name: deleteTarget?.name || '' })}
        t={t}
      />
    </div>
  );
};

export default HomePage;