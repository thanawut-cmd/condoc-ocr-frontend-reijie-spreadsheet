import React, { useState } from 'react';

// --- Props Interface ---
interface FileUploadProps {
  onFilesSelected: (files: File[], projectId: string) => void;
  onUploadClick: () => void;
  currentProjectId: string;
  currentProjectName: string;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const UploadIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
    <div className={`relative w-12 h-12 md:w-16 md:h-16 flex items-center justify-center flex-shrink-0 ${className}`}>
        <svg width="40" height="48" viewBox="0 0 40 48" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <path d="M26 0H8C3.58172 0 0 3.58172 0 8V40C0 44.4183 3.58172 48 8 48H32C36.4183 48 40 44.4183 40 40V14L26 0Z" fill="#CBD5E1"/>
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

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onUploadClick();
    }
  };

  const uploadAreaHandlers = {
    onClick: onUploadClick,
    onDragEnter: handleDrag,
    onDragLeave: handleDrag,
    onDragOver: handleDrag,
    onDrop: handleDrop
  };
  
  return (
      <div className="md:bg-white md:p-5 md:rounded-2xl md:border md:border-gray-200 md:shadow-sm">
        {/* Mobile upload card */}
        <div className="md:hidden">
          <div className="bg-white rounded-[26px] p-1.5 shadow-[0_6px_18px_rgba(15,23,42,0.08)]">
            <div
              {...uploadAreaHandlers}
              onKeyDown={handleKeyDown}
              role="button"
              tabIndex={0}
              className={`flex items-center gap-3 px-3.5 py-4 border-2 border-dashed rounded-[22px] transition-colors ${isDragActive ? 'border-blue-400 bg-blue-50' : 'border-[#D7D9E0] bg-white'}`}
            >
              <UploadIcon className="shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-[20px] font-semibold text-gray-900 leading-snug">อัปโหลดเอกสาร</p>
                <p className="text-xs text-gray-500 tracking-wide uppercase leading-relaxed">รองรับ: PDF, PNG, JPG</p>
              </div>
            </div>
          </div>
        </div>

        {/* Desktop upload area */}
        <div className="hidden md:flex flex-col items-center">
          <div
            {...uploadAreaHandlers}
            onKeyDown={handleKeyDown}
            role="button"
            tabIndex={0}
            className={`relative flex flex-col items-center justify-center w-full min-h-[12rem] border-2 border-dashed rounded-xl transition-colors cursor-pointer ${isDragActive ? 'border-blue-400 bg-blue-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}
          >
            <div className="text-center text-gray-500">
              <UploadIcon className="mx-auto" />
              <h2 className="mt-2 text-2xl font-bold text-gray-900">เพิ่มเอกสาร</h2>
              <p className="mt-1 text-base text-gray-600 font-normal" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
                ลากไฟล์เพื่ออัปโหลด หรือ{' '}
                <span className="font-semibold text-orange-500">Browse เอกสาร</span>
              </p>
              <p className="mt-1 text-sm text-gray-400" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>Supports: PDF, PNG, JPG</p>
            </div>
          </div>
        </div>
      </div>
  );
};

export default FileUpload;
