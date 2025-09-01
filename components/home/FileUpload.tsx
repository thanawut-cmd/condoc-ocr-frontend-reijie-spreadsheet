import React, { useState } from 'react';

// --- Props Interface ---
interface FileUploadProps {
  onFilesSelected: (files: File[], projectId: string) => void;
  onUploadClick: () => void;
  currentProjectId: string;
  currentProjectName: string;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const UploadAreaIcon: React.FC = () => (
    <div className="relative w-12 h-12 md:w-16 md:h-16 flex items-center justify-center flex-shrink-0">
        <svg width="40" height="48" viewBox="0 0 40 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <path d="M26 0H8C3.58172 0 0 3.58172 0 8V40C0 44.4183 3.58172 48 8 48H32C36.4183 48 40 44.4183 40 40V14L26 0Z" fill="#F1F5F9"/>
        </svg>
        <div 
            className="absolute w-8 h-8 md:w-10 md:h-10 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-md border-2 border-white"
            style={{ transform: 'translate(8px, 8px)' }}
        >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 md:h-6 md:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5M5 12l7-7 7 7" />
            </svg>
        </div>
    </div>
);


// --- Main FileUpload Component ---
const FileUpload: React.FC<FileUploadProps> = ({ onFilesSelected, onUploadClick, currentProjectId, t }) => {
  const [isDragActive, setIsDragActive] = useState(false);

  const handleFilesProcess = (newFiles: FileList) => {
    if (newFiles.length > 0) {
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
        className={`relative flex w-full p-4 md:p-12 border-2 border-dashed rounded-xl transition-colors cursor-pointer ${isDragActive ? 'border-blue-400 bg-blue-50' : 'border-gray-300 bg-transparent hover:bg-gray-50 md:bg-white md:shadow-lg md:border-gray-200'}`}
      >
        <div className="flex flex-row items-center gap-4 md:flex-col md:w-full md:justify-center md:gap-6">
            <UploadAreaIcon />
            <div className="text-left pointer-events-none md:text-center">
              <p className="text-lg font-semibold text-gray-800 md:text-2xl">{t('fileUpload.title')}</p>
              <p className="text-sm text-gray-500 md:text-base">{t('fileUpload.supportedFormats')}</p>
            </div>
        </div>
      </div>
  );
};

export default FileUpload;