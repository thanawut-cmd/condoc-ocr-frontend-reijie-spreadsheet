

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
  workspaceId: string;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onRefreshCredits?: () => void;
  onShowToast?: (message: string, type?: 'success' | 'processing') => void;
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
  workspaceId,
  t,
  onRefreshCredits,
  onShowToast,
}) => {
  const [totalCredits, setTotalCredits] = useState<number>(files.length || 0);
  const [isCalculatingCredits, setIsCalculatingCredits] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isAnimating, setIsAnimating] = React.useState(false);
  const [shouldRender, setShouldRender] = React.useState(false);
  
  // Calculate total credits needed based on file types
  const calculateCredits = async (filesToCheck: File[]) => {
    console.log('Calculating credits for files:', filesToCheck.map(f => ({ name: f.name, type: f.type, size: f.size })));
    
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
          console.log(`Analyzing PDF: ${file.name}`);
          const analysisResponse = await apiService.analyzeFile(selectedProjectId, file);
          console.log(`PDF analysis response:`, analysisResponse);
          const credits = analysisResponse.estimatedCredits || 1;
          totalCreditsNeeded += credits;
          console.log(`PDF ${file.name} needs ${credits} credits`);
        } else {
          // Images = 1 credit each
          totalCreditsNeeded += 1;
          console.log(`Image ${file.name} needs 1 credit`);
        }
      }
    } catch (error) {
      console.error('Failed to calculate credits:', error);
      // Fallback: assume 1 credit per file
      totalCreditsNeeded = filesToCheck.length;
    }
    
    console.log(`Total credits needed: ${totalCreditsNeeded}`);
    setTotalCredits(totalCreditsNeeded);
    setIsCalculatingCredits(false);
  };

  // Handle animation on mount/unmount
  React.useEffect(() => {
    let openTimeout: NodeJS.Timeout;
    let closeTimeout: NodeJS.Timeout;

    if (isOpen) {
      // Force reset animation state first
      setIsAnimating(false);
      setShouldRender(false);

      // Use requestAnimationFrame to ensure DOM update before animation
      requestAnimationFrame(() => {
        setShouldRender(true);
        // Small delay to trigger animation
        openTimeout = setTimeout(() => setIsAnimating(true), 50);
      });
    } else {
      setIsAnimating(false);
      // Wait for animation to finish before unmounting
      closeTimeout = setTimeout(() => setShouldRender(false), 300);
    }

    // Cleanup timeouts
    return () => {
      clearTimeout(openTimeout);
      clearTimeout(closeTimeout);
    };
  }, [isOpen]);

  // Calculate credits when files change
  React.useEffect(() => {
    calculateCredits(files);
  }, [files, selectedProjectId]);

  // Reset processing state when modal opens/closes
  React.useEffect(() => {
    if (!isOpen) {
      setIsProcessing(false);
    }
  }, [isOpen]);

  const handleRemoveFile = (indexToRemove: number) => {
    const newFiles = files.filter((_, index) => index !== indexToRemove);
    onFilesChange(newFiles);
    // If all files are removed, close the modal.
    if (newFiles.length === 0) {
        onClose();
    }
  };

  const handleConfirm = async () => {
    console.log('handleConfirm called', { 
      filesLength: files.length, 
      totalCredits, 
      isProcessing,
      workspaceId 
    });
    
    if (files.length === 0 || totalCredits === 0 || isProcessing) return;
    
    // Validate files before processing
    console.log('Validating files before processing...');
    for (const file of files) {
      console.log(`Validating file: ${file.name}`, {
        type: file.type,
        size: file.size,
        lastModified: file.lastModified
      });
      
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert(`ไฟล์ ${file.name} มีขนาดใหญ่เกินไป (${(file.size / 1024 / 1024).toFixed(2)} MB) กรุณาใช้ไฟล์ขนาดไม่เกิน 10 MB`);
        return;
      }
      
      // Check if file is empty
      if (file.size === 0) {
        alert(`ไฟล์ ${file.name} ว่างเปล่า กรุณาเลือกไฟล์ใหม่`);
        return;
      }
      
      // Check supported file types
      const supportedTypes = [
        'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 
        'application/pdf', 'image/heic', 'image/heif'
      ];
      
      if (!supportedTypes.includes(file.type) && !file.name.toLowerCase().includes('.heic')) {
        alert(`ไฟล์ ${file.name} ไม่รองรับ กรุณาใช้ไฟล์ประเภท PDF, PNG, JPG, HEIC เท่านั้น`);
        return;
      }
    }
    console.log('All files validated successfully');
    
    setIsProcessing(true);
    
    try {
      // Test API connectivity first
      console.log('Testing API connectivity...');
      try {
        await apiService.getUserProfile();
        console.log('API connectivity test passed');
      } catch (connectivityError) {
        console.error('API connectivity test failed:', connectivityError);
        alert('ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต');
        setIsProcessing(false);
        return;
      }
      
      // Create description for credit transaction
      let description: string;
      if (files.length === 1) {
        // Single file - show the filename
        description = files[0].name;
      } else {
        // Multiple files - show first filename + count
        const firstName = files[0].name;
        const remainingCount = files.length - 1;
        description = `${firstName} +${remainingCount} more`;
      }

      // Deduct credits first
      console.log('Calling deductCredits API...');
      const deductResult = await apiService.deductCredits(
        workspaceId,
        totalCredits,
        `AI Scanner - ${files.length} files`,
        description
      );
      
      if (!deductResult.ok) {
        // Show error message for insufficient credits
        alert(`เครดิตไม่เพียงพอ ต้องการ ${totalCredits} เครดิต แต่มีเพียง ${deductResult.currentBalance} เครดิต`);
        setIsProcessing(false);
        return;
      }
      
      // Refresh credits display
      if (onRefreshCredits) {
        onRefreshCredits();
      }

      // Show toast notification with processing type
      if (onShowToast) {
        onShowToast(t('processingDocuments', { count: files.length }), 'processing');
      }

      // Close modal immediately after starting processing
      onClose();

      // Notify parent that processing has started
      onConfirmScan(files);
      
      // Process OCR in background
      const uploadedDocs = [];
      
      // Helper function to retry failed requests
      const retryRequest = async (fn: () => Promise<any>, retries = 2, delay = 1000): Promise<any> => {
        try {
          return await fn();
        } catch (error) {
          console.log(`Request failed, ${retries} retries remaining`);
          if (retries > 0) {
            await new Promise(resolve => setTimeout(resolve, delay));
            return retryRequest(fn, retries - 1, delay * 2);
          }
          throw error;
        }
      };
      
      for (const file of files) {
        try {
          console.log(`Processing file: ${file.name}`);
          console.log(`File details:`, {
            name: file.name,
            type: file.type,
            size: file.size,
            lastModified: file.lastModified
          });
          
          // 1. Upload document metadata with retry
          console.log(`Step 1: Uploading document metadata for ${file.name}...`);
          const uploadResult = await retryRequest(
            () => apiService.uploadDocument(selectedProjectId, file)
          );
          console.log('Step 1 completed - Upload result:', uploadResult);
          
          // 2. Create OCR job with file with retry
          console.log(`Step 2: Creating OCR job for document ${uploadResult.id}...`);
          const ocrJob = await retryRequest(
            () => apiService.createOcrJob(selectedProjectId, uploadResult.id, file)
          );
          console.log('Step 2 completed - OCR job created:', ocrJob);
          
          uploadedDocs.push({
            name: file.name,
            documentId: uploadResult.id,
            jobId: ocrJob.jobId
          });
          
          console.log(`Successfully processed file: ${file.name}`);
          
        } catch (error: any) {
          console.error(`FAILED to process file: ${file.name}`);
          console.error('Error object:', error);
          console.error('Error message:', error.message);
          console.error('Error name:', error.name);
          console.error('Error code:', error.code);
          
          // Log detailed error information
          if (error.response) {
            console.error('HTTP Error Response:');
            console.error('  Status:', error.response.status);
            console.error('  Status Text:', error.response.statusText);
            console.error('  Headers:', error.response.headers);
            console.error('  Data:', error.response.data);
          } else if (error.request) {
            console.error('Network Error - No response received:');
            console.error('  Request:', error.request);
          } else {
            console.error('Other Error:', error.message);
          }
          
          // Log if it's a timeout error
          if (error.code === 'ECONNABORTED') {
            console.error('Request timed out');
          }
          
          // Continue with other files even if one fails
        }
      }
      
      if (uploadedDocs.length === 0) {
        // Show error notification if all files failed
        console.error('No files were successfully uploaded');
        alert('ไม่สามารถประมวลผลไฟล์ได้ กรุณาตรวจสอบการเชื่อมต่อและลองใหม่อีกครั้ง');
      }
    } catch (error) {
      console.error('Failed to process:', error);
      alert('เกิดข้อผิดพลาดในการประมวลผล กรุณาลองใหม่อีกครั้ง');
      setIsProcessing(false);
    }
  };
  
  // Use calculated credits instead of simple file count
  
  const addMoreButtonText = initialUploadSource === 'camera'
    ? t('uploadModal.camera')
    : t('uploadModal.selectFile');

  if (!shouldRender) return null;

  return (
    <>
      {/* Grey Overlay with fade animation */}
      <div
        className={`fixed inset-0 bg-black/60 flex items-center justify-center z-[100] transition-opacity duration-300 ease-out ${
          isAnimating ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
      >
        {/* Modal Panel with scale animation */}
        <div
          className={`bg-white rounded-2xl shadow-2xl p-6 w-[350px] flex flex-col gap-4 transition-all duration-300 ease-out ${
            isAnimating ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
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
                disabled={files.length === 0 || isCalculatingCredits || isProcessing}
                className="w-full bg-black text-white font-semibold py-3 px-4 rounded-lg hover:bg-gray-800 transition-colors text-base disabled:bg-gray-400"
            >
                {isProcessing ?
                  'กำลังประมวลผล...' :
                  isCalculatingCredits ?
                  'กำลังคำนวณ...' :
                  'ดำเนินการ'
                }
            </button>
        </div>
        </div>
      </div>
    </>
  );
};

export default ReadyToScanModal;