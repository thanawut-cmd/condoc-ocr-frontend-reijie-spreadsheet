
import React, { useState, useEffect, useRef } from 'react';
import { FileIcon } from '../icons/FileIcon';
import { Document as AppDocument, ScannedBatch } from '../../App';
import { MoreVerticalIcon } from '../icons/MoreVerticalIcon';
import { DownloadIcon } from '../icons/DownloadIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { apiService } from '../../lib/api';

// Extended document type for UI display
export type EnrichedDocument = AppDocument & {
    workspaceName: string;
    projectName: string;
    projectId: string;
};

export type DisplayItem = EnrichedDocument | ScannedBatch;

interface RecentDocumentsProps {
    items: DisplayItem[];
    onViewDocument: (doc: EnrichedDocument) => void;
    onViewBatch: (batch: ScannedBatch) => void;
    onDeleteDocument: (doc: EnrichedDocument) => void;
    onDeleteBatch: (batch: ScannedBatch) => void;
    t: (key: string, vars?: Record<string, string | number>) => string;
    sessionNewDocs: Set<string>;
    sessionNewBatches: Set<string>;
    projectName: string;
    isPolling?: boolean;
}

// Helper to check if item is a ScannedBatch
const isScannedBatch = (item: DisplayItem): item is ScannedBatch => {
    return 'status' in item && (item.status === 'processing' || item.status === 'processed');
};

const ScannedBatchCard: React.FC<{
    batch: ScannedBatch;
    onClick: (batch: ScannedBatch) => void;
    onDelete: (batch: ScannedBatch) => void;
    t: (key: string, vars?: Record<string, string | number>) => string;
    isNew: boolean;
    projectName: string;
}> = ({ batch, onClick, onDelete, t, isNew, projectName }) => {
    const isProcessing = batch.status === 'processing';
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const statusText = isProcessing ? t('homePage.processing') : t('homePage.processed');
    const statusBgColor = isProcessing ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800';
    const cursorClass = isProcessing ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-gray-50';
    const disabledClass = isProcessing ? 'opacity-70' : '';
    const highlightClass = isNew ? 'highlight-new-batch' : '';

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleMenuToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(prev => !prev);
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete(batch);
        setIsMenuOpen(false);
    }
    
    const handleDownload = async (e: React.MouseEvent) => {
        e.stopPropagation();
        // For batch, we'll download the first document's CSV
        // You can modify this to download all documents or merge them
        if (batch.documents && batch.documents.length > 0) {
            const firstDoc = batch.documents[0];
            if (firstDoc.documentId) {
                await downloadCSV(firstDoc.name, firstDoc.documentId);
            } else {
                alert('Document ID not available for download');
            }
        } else {
            alert('No documents in this batch to download');
        }
        setIsMenuOpen(false);
    }

    const handleClick = () => {
        if (!isProcessing) {
            onClick(batch);
        }
    };

    return (
        <div 
            onClick={handleClick}
            className={`bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-center justify-between transition-colors ${cursorClass} ${disabledClass} ${highlightClass}`}
        >
            <div className="flex items-center gap-4 overflow-hidden">
                <FileIcon className="h-6 w-6 text-gray-400 flex-shrink-0" />
                <div className="overflow-hidden">
                    <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-base text-gray-900 truncate">{t('homePage.scannedDocuments')}</h3>
                        {isNew && (
                            <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-1 rounded-full flex-shrink-0">{t('new')}</span>
                        )}
                    </div>
                    <p className="text-sm text-gray-500 truncate">
                        <span>{projectName}</span>
                        <span className="mx-1.5">·</span>
                        <span>{t('homePage.fileCount', { count: batch.documents.length })}</span>
                    </p>
                    <p className="text-sm text-gray-500 truncate">{t('scanDate')}: {batch.createdAt}</p>
                </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
                 {isProcessing && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900"></div>}
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusBgColor}`}>{statusText}</span>
                {!isProcessing && (
                    <div className="relative">
                        <button onClick={handleMenuToggle} className="p-2 text-gray-500 rounded-full hover:bg-gray-200">
                            <MoreVerticalIcon />
                        </button>
                        {isMenuOpen && (
                            <div ref={menuRef} 
                                className="absolute top-0 right-0 mt-2 w-56 overflow-hidden" 
                                style={{ 
                                    zIndex: 999999,
                                    opacity: 1,
                                    backgroundColor: '#ffffff',
                                    borderRadius: '0.5rem',
                                    border: 'none',
                                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4), 0 10px 10px -5px rgba(0, 0, 0, 0.1)',
                                    transform: 'translateZ(0)',
                                    backfaceVisibility: 'hidden',
                                    isolation: 'isolate'
                                }}>
                                <ul className="py-2" style={{ backgroundColor: '#ffffff' }}>
                                    {batch.status === 'processed' && (
                                        <li>
                                            <button onClick={handleDownload} 
                                                className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors"
                                                style={{ color: '#374151', backgroundColor: 'transparent' }}
                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                                                <DownloadIcon className="w-4 h-4" />
                                                <span>ดาวน์โหลด .CSV</span>
                                            </button>
                                        </li>
                                    )}
                                    <li>
                                        <button onClick={handleDelete} 
                                            className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors"
                                            style={{ color: '#dc2626', backgroundColor: 'transparent' }}
                                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#fef2f2'; e.currentTarget.style.color = '#b91c1c'; }}
                                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#dc2626'; }}>
                                            <TrashIcon className="w-4 h-4" />
                                            <span>ลบชุดเอกสาร</span>
                                        </button>
                                    </li>
                                </ul>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

const downloadCSV = async (docName: string, documentId: string) => {
  try {
    // Fetch OCR results from API
    const ocrResults = await apiService.getDocumentOcrResults(documentId);
    
    let csvContent = "";
    
    // Check if we have OCR data
    let data = null;
    if (ocrResults && ocrResults.success && ocrResults.data) {
      data = ocrResults.data;
    } else if (ocrResults && ocrResults.extractedData) {
      data = ocrResults.extractedData;
    } else if (ocrResults && typeof ocrResults === 'object') {
      data = ocrResults;
    }
    
    if (data) {
      // Convert JSON data to CSV format
      if (Array.isArray(data)) {
        // If data is an array, create CSV with headers
        if (data.length > 0) {
          const headers = Object.keys(data[0]);
          csvContent = headers.join(',') + '\n';
          
          data.forEach(row => {
            const values = headers.map(header => {
              const value = row[header];
              // Escape values that contain commas or quotes
              if (value && (value.toString().includes(',') || value.toString().includes('"'))) {
                return `"${value.toString().replace(/"/g, '""')}"`;
              }
              return value || '';
            });
            csvContent += values.join(',') + '\n';
          });
        }
      } else if (typeof data === 'object') {
        // If data is an object, create key-value pairs
        csvContent = "Field,Value\n";
        Object.entries(data).forEach(([key, value]) => {
          const val = value || '';
          if (val.toString().includes(',') || val.toString().includes('"')) {
            csvContent += `"${key}","${val.toString().replace(/"/g, '""')}"\n`;
          } else {
            csvContent += `${key},${val}\n`;
          }
        });
      }
    }
    
    // If no data, create empty CSV
    if (!csvContent) {
      csvContent = "No OCR data available\n";
    }
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      const filename = docName.includes('.') ? docName.split('.').slice(0, -1).join('.') : docName;
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  } catch (error) {
    console.error('Failed to download CSV:', error);
    alert('Failed to download CSV. Please try again.');
  }
};


const DocumentCard: React.FC<{
    doc: EnrichedDocument;
    onClick: (doc: EnrichedDocument) => void;
    onDelete: (doc: EnrichedDocument) => void;
    // FIX: Corrected the type for the 't' function prop to allow passing variables for translation, which was causing a type error.
    t: (key: string, vars?: Record<string, string | number>) => string;
    isNew: boolean;
}> = ({ doc, onClick, onDelete, t, isNew }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleMenuToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsMenuOpen(prev => !prev);
    };

    const handleDelete = (e: React.MouseEvent) => {
        e.stopPropagation();
        onDelete(doc);
        setIsMenuOpen(false);
    }
    
    const handleDownload = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (doc.documentId) {
            await downloadCSV(doc.name, doc.documentId);
        } else {
            alert('Document ID not available for download');
        }
        setIsMenuOpen(false);
    }
    
    const handleClick = () => {
        // Only allow click if OCR is succeeded or no OCR status (old documents)
        if (!doc.ocrStatus || doc.ocrStatus === 'succeeded') {
            onClick(doc);
        }
    };
    
    // Status display logic
    const getStatusDisplay = () => {
        if (!doc.ocrStatus) return null;
        
        switch (doc.ocrStatus) {
            case 'queued':
                return {
                    text: t('status.queued') || 'รอประมวลผล',
                    bgColor: 'bg-gray-100 text-gray-800',
                    icon: null
                };
            case 'running':
                return {
                    text: t('status.processing') || 'กำลังประมวลผล',
                    bgColor: 'bg-yellow-100 text-yellow-800',
                    icon: <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-yellow-800" />
                };
            case 'succeeded':
                return {
                    text: t('status.completed') || 'เสร็จสิ้น',
                    bgColor: 'bg-green-100 text-green-800',
                    icon: null
                };
            case 'failed':
                return {
                    text: t('status.failed') || 'ล้มเหลว',
                    bgColor: 'bg-red-100 text-red-800',
                    icon: null
                };
        }
    };
    
    const statusDisplay = getStatusDisplay();
    const isClickable = !doc.ocrStatus || doc.ocrStatus === 'succeeded';
    const cursorClass = isClickable ? 'cursor-pointer hover:bg-gray-50' : 'cursor-not-allowed';
    const opacityClass = isClickable ? '' : 'opacity-70';

    return (
    <div 
        onClick={handleClick}
        className={`bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-center justify-between transition-colors ${cursorClass} ${opacityClass}`}
    >
        <div className="flex items-center gap-4 overflow-hidden">
            <FileIcon className="h-6 w-6 text-gray-400 flex-shrink-0" />
            <div className="overflow-hidden">
                <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-base text-gray-900 truncate" title={doc.name}>{doc.name}</h3>
                    {isNew && (
                        <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-1 rounded-full flex-shrink-0">{t('new')}</span>
                    )}
                </div>
                <p className="text-sm text-gray-500 truncate">
                    <span>{doc.projectName}</span>
                    <span className="mx-1.5">·</span>
                    <span>{t('homePage.fileCount', { count: 1 })}</span>
                </p>
                <p className="text-sm text-gray-500 truncate">{t('scanDate')}: {doc.scanDate}</p>
            </div>
        </div>
        <div className="relative flex items-center gap-2 flex-shrink-0">
            {statusDisplay && (
                <div className="flex items-center gap-1.5">
                    {statusDisplay.icon}
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusDisplay.bgColor}`}>
                        {statusDisplay.text}
                    </span>
                </div>
            )}
            <button onClick={handleMenuToggle} className="p-2 text-gray-500 rounded-full hover:bg-gray-200">
                <MoreVerticalIcon />
            </button>
             {isMenuOpen && (
                <div ref={menuRef} 
                    className="absolute top-full right-0 mt-2 w-56 overflow-hidden" 
                    style={{ 
                        zIndex: 999999,
                        opacity: 1,
                        backgroundColor: '#ffffff',
                        borderRadius: '0.5rem',
                        border: 'none',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4), 0 10px 10px -5px rgba(0, 0, 0, 0.1)',
                        transform: 'translateZ(0)',
                        backfaceVisibility: 'hidden',
                        isolation: 'isolate'
                    }}>
                    <ul className="py-2" style={{ backgroundColor: '#ffffff' }}>
                        {(!doc.ocrStatus || doc.ocrStatus === 'succeeded') && (
                            <li>
                                <button onClick={handleDownload} 
                                    className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors"
                                    style={{ color: '#374151', backgroundColor: 'transparent' }}
                                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                                    <DownloadIcon className="w-4 h-4" />
                                    <span>ดาวน์โหลด .CSV</span>
                                </button>
                            </li>
                        )}
                        <li>
                            <button onClick={handleDelete} 
                                className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors"
                                style={{ color: '#dc2626', backgroundColor: 'transparent' }}
                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#fef2f2'; e.currentTarget.style.color = '#b91c1c'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#dc2626'; }}>
                                <TrashIcon className="w-4 h-4" />
                                <span>ลบเอกสาร</span>
                            </button>
                        </li>
                    </ul>
                </div>
            )}
        </div>
    </div>
    );
};


const RecentDocuments: React.FC<RecentDocumentsProps> = ({ items, onViewDocument, onViewBatch, onDeleteDocument, onDeleteBatch, t, sessionNewDocs, sessionNewBatches, projectName, isPolling }) => {
    // Check if any documents are processing
    const hasProcessingDocs = items.some(item => {
        if (!isScannedBatch(item)) {
            const doc = item as EnrichedDocument;
            return doc.ocrStatus === 'queued' || doc.ocrStatus === 'running';
        }
        return false;
    });

    return (
        <section>
            <div className="flex items-center justify-between mb-2 px-1 md:mb-6">
                <h2 className="text-xl font-bold text-gray-800 md:text-3xl md:text-left">{t('homePage.aiScannedRecent')}</h2>
                {hasProcessingDocs && isPolling && (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500"></div>
                        <span>กำลังอัปเดตสถานะ...</span>
                    </div>
                )}
            </div>
            <div className="space-y-3 md:space-y-0 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6 relative">
                {items.length === 0 ? (
                    <div className="w-full text-center py-10 bg-white rounded-lg shadow-sm md:col-span-full">
                        <p className="text-base text-gray-500">{t('homePage.noRecentDocs')}</p>
                        <p className="text-sm text-gray-400">{t('homePage.uploadToStart')}</p>
                    </div>
                ) : (
                    items.map((item, index) => {
                       if (isScannedBatch(item)) {
                            const isNew = sessionNewBatches.has(item.id);
                            return <ScannedBatchCard key={item.id} batch={item} onClick={onViewBatch} onDelete={onDeleteBatch} t={t} isNew={isNew} projectName={projectName} />;
                        } else {
                            const doc = item as EnrichedDocument;
                            const isNew = sessionNewDocs.has(doc.name);
                            return <DocumentCard key={`${doc.name}-${index}`} doc={doc} onClick={onViewDocument} onDelete={onDeleteDocument} t={t} isNew={isNew} />;
                        }
                    })
                )}
            </div>
        </section>
    );
};

export default RecentDocuments;