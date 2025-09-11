

import React, { useState, useRef } from 'react';
import { UploadIcon } from '../icons/UploadIcon';
import { CloseIcon } from '../icons/CloseIcon';

interface OcrModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddDocument: (file: File) => void;
  setIsProcessingOCR?: (isProcessing: boolean) => void;
  t: (key: string) => string;
}

const OcrModal: React.FC<OcrModalProps> = ({ isOpen, onClose, onAddDocument, setIsProcessingOCR, t }) => {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isOcrButtonActive, setIsOcrButtonActive] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) {
    return null;
  }

  const resetState = () => {
    setFile(null);
    setIsProcessing(false);
    setIsOcrButtonActive(false);
    setIsDragActive(false);
  }

  const handleClose = () => {
    resetState();
    onClose();
  };
  
  const handleFileProcess = (selectedFile: File) => {
    setFile(selectedFile);
    setIsProcessing(true);
    if (setIsProcessingOCR) setIsProcessingOCR(true);
    setIsOcrButtonActive(false);

    // Simulate processing
    setTimeout(() => {
      setIsProcessing(false);
      if (setIsProcessingOCR) setIsProcessingOCR(false);
      setIsOcrButtonActive(true);
    }, 2000);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFileProcess(e.target.files[0]);
    }
  };

  const onBrowseClick = () => {
    inputRef.current?.click();
  };

  const handleOcrClick = () => {
    if (file) {
        onAddDocument(file);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50" onClick={handleClose}>
      <div className="relative bg-white p-6 rounded-2xl border border-gray-200 shadow-lg flex flex-col items-center w-full max-w-lg mx-4" onClick={(e) => e.stopPropagation()}>
        <button onClick={handleClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors">
            <CloseIcon />
        </button>
        <div 
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={!file ? onBrowseClick : undefined}
          className={`relative flex flex-col items-center justify-center w-full min-h-[12rem] border-2 border-dashed rounded-xl transition-colors mt-8 ${!file ? 'cursor-pointer' : ''} ${isDragActive ? 'border-orange-400 bg-orange-50' : 'border-gray-200 bg-white'} ${!file && !isDragActive ? 'hover:bg-gray-50' : ''}`}
        >
          <input ref={inputRef} type="file" className="hidden" onChange={handleChange} accept="image/*,application/pdf,.heic" />
          {isProcessing ? (
            <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500 mx-auto mb-2"></div>
                <p className="text-base text-gray-600">{t('processing')}</p>
            </div>
          ) : file ? (
             <div className="flex flex-col items-center justify-center w-full h-full p-4">
                <div className="text-center mb-4">
                    <p className="text-base text-gray-500">{t('modals.uploadedDocument')}</p>
                    <p className="font-medium text-lg text-gray-800 break-all">{file.name}</p>
                </div>
            </div>
          ) : (
            <div className="text-center text-gray-500">
              <UploadIcon />
              <p className="mt-2 text-xl text-gray-500">
                {t('fileUpload.dragAndDrop')} <span className="font-semibold text-orange-500">{t('browseDocs')}</span>
              </p>
              <p className="mt-1 text-base text-gray-400">{t('fileUpload.supportedFormats')}</p>
            </div>
          )}
        </div>
        <div className="mt-5 flex justify-center">
          <button 
            onClick={handleOcrClick}
            className="bg-[#F5C539] text-black font-bold py-3 px-12 text-xl rounded-lg shadow-md transition-all duration-300 ease-in-out disabled:bg-gray-200 disabled:cursor-not-allowed disabled:text-gray-500 disabled:shadow-none hover:enabled:bg-yellow-500 hover:enabled:shadow-lg focus:outline-none focus:ring-4 focus:ring-yellow-300"
            disabled={!isOcrButtonActive}
          >
            {t('fileUpload.scanWithAI')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default OcrModal;
