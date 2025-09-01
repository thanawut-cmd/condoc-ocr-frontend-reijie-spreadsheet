

import React, { useState } from 'react';
import { CloseIcon } from '../icons/CloseIcon';
import { FileIcon } from '../icons/FileIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { PlusIcon } from '../icons/PlusIcon';
import { apiService } from '../../lib/api';

interface ReadyToScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  files: File[];
  onFilesChange: (files: File[]) => void;
  onConfirmScan: (files: File[]) => void;
  onAddFilesClick: () => void;
  initialUploadSource: 'camera' | 'file' | null;
  selectedProjectId: string;
  onRefreshData?: () => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

const FileListItem: React.FC<{ file: File; onRemove: () => void; }> = ({ file, onRemove }) => (
    <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="flex items-center gap-3 min-w-0">
            <FileIcon className="h-6 w-6 text-gray-400 flex-shrink-0" />
            <div className="min-w-0">
                <p className="font-semibold text-gray-800 truncate" title={file.name}>{file.name}</p>
                <p className="text-sm text-gray-500">{formatBytes(file.size)}</p>
            </div>
        </div>
        <button onClick={onRemove} className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-100 rounded-full transition-colors flex-shrink-0">
            <TrashIcon />
        </button>
    </div>
);

const ReadyToScanModal: React.FC<ReadyToScanModalProps> = ({
  isOpen,
  onClose,
  files,
  onFilesChange,
  onConfirmScan,
  onAddFilesClick,
  initialUploadSource,
  selectedProjectId,
  onRefreshData,
  t,
}) => {
  const [createdJobIds, setCreatedJobIds] = useState<string[]>([]);
  const [totalCredits, setTotalCredits] = useState<number>(0);
  const [isCalculatingCredits, setIsCalculatingCredits] = useState<boolean>(false);
  
  if (!isOpen) return null;
  
  const checkOcrJobsAndRefreshCredits = async () => {
    if (createdJobIds.length === 0) return;
    
    try {
      // Check if any jobs have started (moved from queued to running/completed/failed)
      for (const jobId of createdJobIds) {
        const jobStatus = await apiService.getOcrJobStatus(jobId);
        if (jobStatus.status !== 'queued') {
          // Job has been processed by worker, refresh credits now
          if (onRefreshData) {
            setTimeout(() => onRefreshData(), 500);
          }
          return; // Exit after first non-queued job
        }
      }
      
      // All jobs still queued, check again in 2 seconds
      setTimeout(() => {
        checkOcrJobsAndRefreshCredits();
      }, 2000);
    } catch (error) {
      console.error('Failed to check OCR job status:', error);
    }
  };
  
  // Calculate total credits needed based on file types
  const calculateCredits = async (filesToCheck: File[]) => {
    if (filesToCheck.length === 0) {
      setTotalCredits(0);
      return;
    }
    
    setIsCalculatingCredits(true);
    let totalCreditsNeeded = 0;
    
    try {
      for (const file of filesToCheck) {
        if (file.type === 'application/pdf') {
          // Analyze PDF file to get page count (without saving)
          const analysisResponse = await apiService.analyzeFile(selectedProjectId, file);
          totalCreditsNeeded += analysisResponse.estimatedCredits || 1;
        } else {
          // Images = 1 credit each
          totalCreditsNeeded += 1;
        }
      }
    } catch (error) {
      console.error('Failed to calculate credits:', error);
      // Fallback: assume 1 credit per file
      totalCreditsNeeded = filesToCheck.length;
    }
    
    setTotalCredits(totalCreditsNeeded);
    setIsCalculatingCredits(false);
  };

  // Calculate credits when files change
  React.useEffect(() => {
    calculateCredits(files);
  }, [files]);

  const handleRemoveFile = (indexToRemove: number) => {
    const newFiles = files.filter((_, index) => index !== indexToRemove);
    onFilesChange(newFiles);
    // If all files are removed, close the modal.
    if (newFiles.length === 0) {
        onClose();
    }
    // Recalculate credits when files change
    calculateCredits(newFiles);
  };

  const handleConfirm = async () => {
    if (files.length === 0) return;
    
    try {
      const jobIds: string[] = [];
      
      // Upload files and create OCR jobs
      for (const file of files) {
        const uploadResponse = await apiService.uploadDocument(selectedProjectId, file);
        const ocrResponse = await apiService.createOcrJob(selectedProjectId, uploadResponse.id);
        jobIds.push(ocrResponse.jobId);
      }
      
      setCreatedJobIds(jobIds);
      
      // Close modal and go back to project page immediately
      onClose();
      onConfirmScan(files);
      
      // Refresh data after a short delay to show new documents
      if (onRefreshData) {
        setTimeout(() => {
          onRefreshData();
        }, 2000);
      }
      
      // Check OCR job status before refreshing credits
      setTimeout(() => {
        checkOcrJobsAndRefreshCredits();
      }, 3000); // Start checking after 3 seconds
    } catch (error) {
      console.error('Failed to start OCR processing:', error);
      // Could show error toast here
    }
  };
  
  // Use calculated credits instead of simple file count
  
  const addMoreButtonText = initialUploadSource === 'camera'
    ? t('uploadModal.camera')
    : t('uploadModal.selectFile');


  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[100]" onClick={onClose}>
      <div 
        className="bg-white rounded-2xl shadow-2xl p-6 w-[350px] flex flex-col gap-4 animate-slide-in-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">{t('fileUpload.readyToScanTitle')}</h2>
          <button onClick={onClose} className="p-1 rounded-full text-gray-400 hover:bg-gray-100">
            <CloseIcon />
          </button>
        </div>
        
        <div className="max-h-64 overflow-y-auto space-y-2 pr-2 -mr-2 no-scrollbar">
            {files.map((file, index) => (
                <FileListItem key={`${file.name}-${index}-${file.lastModified}`} file={file} onRemove={() => handleRemoveFile(index)} />
            ))}
        </div>

        <div className="grid grid-cols-2 gap-4 mt-2">
            <button 
                onClick={onAddFilesClick}
                className="flex items-center justify-center gap-2 w-full bg-white text-gray-800 font-semibold py-3 px-4 rounded-lg border border-gray-300 hover:bg-gray-100 transition-colors text-base"
            >
                <PlusIcon />
                {addMoreButtonText}
            </button>
            <button 
                onClick={handleConfirm}
                disabled={files.length === 0 || isCalculatingCredits}
                className="w-full bg-black text-white font-semibold py-3 px-4 rounded-lg hover:bg-gray-800 transition-colors text-base disabled:bg-gray-400"
            >
                {isCalculatingCredits ? 
                  'กำลังคำนวณ...' : 
                  t('fileUpload.aiScanner', { count: totalCredits })
                }
            </button>
        </div>
      </div>
    </div>
  );
};

export default ReadyToScanModal;