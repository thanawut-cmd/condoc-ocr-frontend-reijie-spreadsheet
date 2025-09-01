
import React, { useState, useEffect, useRef } from 'react';
import { FileIcon } from '../icons/FileIcon';
import { Document as AppDocument, ScannedBatch } from '../../App';
import { MoreVerticalIcon } from '../icons/MoreVerticalIcon';
import { DownloadIcon } from '../icons/DownloadIcon';
import { TrashIcon } from '../icons/TrashIcon';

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
    
    const handleDownload = (e: React.MouseEvent) => {
        e.stopPropagation();
        downloadCSV(`batch_${batch.id}`);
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
                            <div ref={menuRef} className="absolute top-full right-0 mt-1 w-48 bg-white rounded-lg shadow-xl border border-gray-200 z-10 animate-slide-in-up" style={{ animationDuration: '0.2s' }}>
                                <ul className="py-1">
                                    <li>
                                        <button onClick={handleDownload} className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                            <DownloadIcon className="w-4 h-4" />
                                            <span>ดาวน์โหลด .CSV</span>
                                        </button>
                                    </li>
                                    <li>
                                        <button onClick={handleDelete} className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700">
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

const downloadCSV = (docName: string) => {
  const csvContent = ""; // Blank as requested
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
    
    const handleDownload = (e: React.MouseEvent) => {
        e.stopPropagation();
        downloadCSV(doc.name);
        setIsMenuOpen(false);
    }

    return (
    <div 
        onClick={() => onClick(doc)}
        className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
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
        <div className="relative flex-shrink-0">
            <button onClick={handleMenuToggle} className="p-2 text-gray-500 rounded-full hover:bg-gray-200">
                <MoreVerticalIcon />
            </button>
             {isMenuOpen && (
                <div ref={menuRef} className="absolute top-full right-0 mt-1 w-48 bg-white rounded-lg shadow-xl border border-gray-200 z-10 animate-slide-in-up" style={{ animationDuration: '0.2s' }}>
                    <ul className="py-1">
                        <li>
                            <button onClick={handleDownload} className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                <DownloadIcon className="w-4 h-4" />
                                <span>ดาวน์โหลด .CSV</span>
                            </button>
                        </li>
                        <li>
                            <button onClick={handleDelete} className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 hover:text-red-700">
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


const RecentDocuments: React.FC<RecentDocumentsProps> = ({ items, onViewDocument, onViewBatch, onDeleteDocument, onDeleteBatch, t, sessionNewDocs, sessionNewBatches, projectName }) => {
    return (
        <section>
            <h2 className="text-xl font-bold text-gray-800 mb-2 px-1 md:text-3xl md:text-left md:mb-6">{t('homePage.aiScannedRecent')}</h2>
            <div className="space-y-3 md:space-y-0 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-6">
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