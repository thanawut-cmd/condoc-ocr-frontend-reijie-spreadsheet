import React, { useState } from 'react';

// --- Props Interface ---
interface FileUploadProps {
  onFilesSelected: (files: File[], projectId: string) => void;
  onUploadClick: () => void;
  currentProjectId: string;
  currentProjectName: string;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

// --- New Icon Components from user prompt ---
const SoftFileIcon: React.FC = () => (
    <svg width="32" height="32" viewBox="0 0 80 96" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <filter id="soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000000" floodOpacity="0.1"/>
            </filter>
            <linearGradient id="file-gradient" x1="40" y1="0" x2="40" y2="96" gradientUnits="userSpaceOnUse">
                <stop stopColor="#E2E8F0"/>
                <stop offset="1" stopColor="#CBD5E1"/>
            </linearGradient>
        </defs>
        <path d="M52 0H16C7.16344 0 0 7.16344 0 16V80C0 88.8366 7.16344 96 16 96H64C72.8366 96 80 88.8366 80 80V28L52 0Z" fill="url(#file-gradient)" filter="url(#soft-shadow)"/>
        <path d="M52 0V28H80L52 0Z" fill="#F8FAFC" fillOpacity="0.8"/>
    </svg>
);

const UploadButtonIcon: React.FC = () => (
    <svg width="24" height="24" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="blue-gradient" x1="24" y1="0" x2="24" y2="48" gradientUnits="userSpaceOnUse">
                <stop stopColor="#60A5FA"/>
                <stop offset="1" stopColor="#3B82F6"/>
            </linearGradient>
            <filter id="button-shadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#3B82F6" floodOpacity="0.4"/>
            </filter>
        </defs>
        <circle cx="24" cy="24" r="24" fill="url(#blue-gradient)" filter="url(#button-shadow)" />
        <path d="M24 32V16M24 16L18 22M24 16L30 22" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
);

// --- Main FileUpload Component ---
const FileUpload: React.FC<FileUploadProps> = ({ onFilesSelected, onUploadClick, currentProjectId, t }) => {
  const [isDragActive, setIsDragActive] = useState(false);

  const handleFilesProcess = (newFiles: FileList) => {
    if (newFiles.length > 0) {
      // For drag-and-drop, we process directly instead of opening the staging modal
      onFilesSelected(Array.from(newFiles), currentProjectId);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setIsDragActive(true);
    else if (e.type === "dragleave") setIsDragActive(false);
  };
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setIsDragActive(false);
    if (e.dataTransfer.files) handleFilesProcess(e.dataTransfer.files);
  };
  
  return (
      <div 
        onClick={onUploadClick}
        onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
        className={`relative flex w-full py-6 px-6 border-2 border-dashed rounded-2xl transition-colors cursor-pointer ${isDragActive ? 'border-blue-400 bg-blue-50' : 'border-gray-300 bg-white hover:bg-gray-50'}`}
      >
        <div className="flex flex-row items-center gap-6 ml-2">
            <div className="relative w-12 h-10 flex-shrink-0">
                <div className="absolute top-0 left-0">
                    <SoftFileIcon />
                </div>
                <div className="absolute bottom-[-4px] right-[-4px]">
                    <UploadButtonIcon />
                </div>
            </div>
            <div className="text-left pointer-events-none">
              <p className="text-lg font-semibold text-gray-700">{t('fileUpload.title')}</p>
              <p className="text-sm text-gray-500">{t('fileUpload.supportedFormats')}</p>
            </div>
        </div>
      </div>
  );
};

export default FileUpload;