
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import ReactDOM from 'react-dom';
import JSZip from 'jszip';
import { FileIcon } from '../icons/FileIcon';
import { Document as AppDocument, ScannedBatch } from '../../App';
import { MoreVerticalIcon } from '../icons/MoreVerticalIcon';
import { DownloadIcon } from '../icons/DownloadIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { apiService } from '../../lib/api';
import Toast from '../Toast';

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
    onDeleteDocumentDirect?: (doc: EnrichedDocument) => Promise<void>; // Direct delete for bulk ops
    onDeleteBatchDirect?: (batch: ScannedBatch) => Promise<void>; // Direct delete for bulk ops
    onRefreshDocuments?: () => Promise<void>; // Refresh documents after bulk delete
    t: (key: string, vars?: Record<string, string | number>) => string;
    sessionNewDocs: Set<string>;
    sessionNewBatches: Set<string>;
    projectName: string;
    isPolling?: boolean;
    isLoading?: boolean;
    hideHeader?: boolean;
    isFromCache?: boolean;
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
    isSelectionMode?: boolean;
    isSelected?: boolean;
    onToggleSelect?: () => void;
}> = ({ batch, onClick, onDelete, t, isNew, projectName, isSelectionMode = false, isSelected = false, onToggleSelect }) => {
    const isProcessing = batch.status === 'processing';
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    const statusText = isProcessing ? t('homePage.processing') : t('homePage.processed');
    const statusBgColor = isProcessing ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800';
    const cursorClass = isProcessing ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-gray-50';
    const disabledClass = isProcessing ? 'opacity-70' : '';
    const highlightClass = isNew ? 'highlight-new-batch' : '';

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node) &&
                buttonRef.current && !buttonRef.current.contains(event.target as Node)) {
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

    const handleClick = (e: React.MouseEvent) => {
        if (isSelectionMode && onToggleSelect) {
            onToggleSelect();
        } else if (!isProcessing) {
            onClick(batch);
        }
    };

    const borderClass = isSelected ? 'border-blue-500 border-2 bg-blue-50' : (isNew && !isProcessing ? 'border-blue-400 border-2' : 'border-gray-100');

    return (
        <div
            onClick={handleClick}
            className={`bg-white rounded-xl p-3 md:p-3 shadow-sm border flex items-center justify-between transition-colors ${borderClass} ${cursorClass} ${disabledClass}`}
        >
            <div className="flex items-center gap-3 overflow-hidden flex-1">
                {isSelectionMode ? (
                    <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 flex-shrink-0 pointer-events-none"
                    />
                ) : (
                    <FileIcon className="h-6 w-6 text-gray-400 flex-shrink-0" />
                )}
                <div className="overflow-hidden flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-sm md:text-base text-gray-900 truncate max-w-[150px] md:max-w-[200px]">{t('homePage.scannedDocuments')}</h3>
                        {isNew && (
                            <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-1 rounded-full flex-shrink-0">{t('new')}</span>
                        )}
                    </div>
                    <p className="text-xs md:text-sm text-gray-500 truncate">
                        <span>{projectName}</span>
                        <span className="mx-1.5">·</span>
                        <span>{t('homePage.fileCount', { count: batch.documents.length })}</span>
                    </p>
                    <p className="text-xs md:text-sm text-gray-500 truncate">{t('scanDate')}: {batch.createdAt}</p>
                </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
                 {isProcessing && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900"></div>}
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusBgColor}`}>{statusText}</span>
                {!isProcessing && (
                    <div className="relative">
                        <button ref={buttonRef} onClick={handleMenuToggle} className="text-gray-500 rounded-full hover:bg-gray-200">
                            <MoreVerticalIcon />
                        </button>
                        {isMenuOpen && buttonRef.current && ReactDOM.createPortal(
                            <div ref={menuRef}
                                className="fixed w-56 overflow-hidden"
                                style={{
                                    top: `${buttonRef.current.getBoundingClientRect().bottom + 8}px`,
                                    left: `${buttonRef.current.getBoundingClientRect().right - 224}px`,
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
                                <ul style={{ backgroundColor: '#ffffff' }}>
                                    {batch.status === 'processed' && !localStorage.getItem('externalToken') && (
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
                            </div>,
                            document.body
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

// Temporarily disable memoization for debugging
const MemoizedScannedBatchCard = ScannedBatchCard;

const downloadCSV = async (docName: string, documentId: string) => {
  try {
    console.log('Downloading CSV for document:', docName, 'ID:', documentId);
    
    // Try to get OCR data from API
    let csvContent = "";
    
    try {
      const ocrResults = await apiService.getDocumentOcrResults(documentId);
      console.log('OCR Results:', ocrResults);
      
      if (ocrResults && ocrResults.success && ocrResults.data) {
        // Process OCR data
        const data = Array.isArray(ocrResults.data) ? ocrResults.data : [ocrResults.data];
        const allData: any[] = [];
        
        // Helper function to flatten objects and arrays
        const flattenValue = (value: any, prefix: string = ''): any => {
          if (value === null || value === undefined) return '';
          
          if (Array.isArray(value)) {
            if (value.length === 0) return '';
            
            // If it's an array of objects with Name/Item field, join the names
            if (value[0] && typeof value[0] === 'object') {
              if (value[0].Name || value[0].name || value[0].Item || value[0].item) {
                return value.map(item => 
                  item.Name || item.name || item.Item || item.item || 'ไม่มีชื่อ'
                ).join(', ');
              }
              // For other object arrays, create separate fields
              const result = {};
              value.forEach((item, idx) => {
                if (typeof item === 'object') {
                  Object.keys(item).forEach(key => {
                    if (key !== 'id') {
                      result[`${prefix}${key}_${idx + 1}`] = item[key];
                    }
                  });
                }
              });
              return result;
            }
            
            // For simple arrays, join with comma
            return value.join(', ');
          }
          
          if (typeof value === 'object') {
            const result = {};
            Object.keys(value).forEach(key => {
              if (key !== 'id') {
                result[`${prefix}${key}`] = flattenValue(value[key], `${key}_`);
              }
            });
            return result;
          }
          
          return value.toString();
        };

        data.forEach((item, itemIndex) => {
          const { id, lineItems, Items, sum_total, Total, ...mainData } = item;
          
          // Process main header data (non-Items fields)
          const processedMainData = {};
          
          // Add sum_total or Total as the grand total
          if (sum_total !== undefined) {
            processedMainData['Sum Total'] = sum_total;
          } else if (Total !== undefined && Items && Items.length > 0) {
            // If we have old format with Total and Items, use Total as Sum Total
            processedMainData['Sum Total'] = Total;
          }
          
          Object.keys(mainData).forEach(key => {
            if (key !== 'Items' && key !== 'Total' && key !== 'sum_total') {
              const flattened = flattenValue(mainData[key], `${key}_`);
              if (typeof flattened === 'object' && flattened !== null) {
                Object.assign(processedMainData, flattened);
              } else {
                processedMainData[key] = flattened;
              }
            }
          });
          
          // Check for Items array and create separate rows for each item
          if (Items && Array.isArray(Items) && Items.length > 0) {
            Items.forEach((productItem, productIndex) => {
              // Remove the fields we're explicitly defining from productItem to avoid duplication
              const { 
                InventoryID, 'Inventory ID': invId,
                InHouseID, 'In-House ID': inhId,
                OrderNumber, 'Order Number': ordNum,
                Name, Item,
                QTY, Qty,
                Unit,
                Price,
                Total,
                ...restProductItem 
              } = productItem;
              
              const productRow = {
                'เอกสาร': docName,
                'รายการที่': `${itemIndex + 1}.${productIndex + 1}`,
                'ประเภท': 'Product Item',
                'Inventory ID': InventoryID || invId || '',
                'In-House ID': InHouseID || inhId || '',
                'Order Number': OrderNumber || ordNum || '',
                'Name': Name || Item || '',
                'QTY': QTY || Qty || '',
                'Unit': Unit || '',
                'Price': Price || '',
                'Total': Total || '',
                'Sum Total': processedMainData['Sum Total'] || '',
                ...Object.entries(processedMainData).reduce((acc, [key, val]) => {
                  if (key !== 'Sum Total') acc[key] = val;
                  return acc;
                }, {}),
                ...restProductItem // Include remaining fields from product item
              };
              allData.push(productRow);
            });
          } else {
            // If no Items array, add main data as single row
            const row = {
              'เอกสาร': docName,
              'รายการที่': itemIndex + 1,
              'ประเภท': 'Header Data',
              ...processedMainData
            };
            allData.push(row);
          }
          
          // Add line items if they exist (legacy support)
          if (lineItems && lineItems.length > 0) {
            lineItems.forEach((lineItem, lineIndex) => {
              const { id: lineId, ...lineData } = lineItem;
              
              // Process line data
              const processedLineData = {};
              Object.keys(lineData).forEach(key => {
                const flattened = flattenValue(lineData[key], `${key}_`);
                if (typeof flattened === 'object' && flattened !== null) {
                  Object.assign(processedLineData, flattened);
                } else {
                  processedLineData[key] = flattened;
                }
              });
              
              const lineRow = {
                'เอกสาร': docName,
                'รายการที่': `${itemIndex + 1}.L${lineIndex + 1}`,
                'ประเภท': 'Line Item',
                ...processedLineData
              };
              allData.push(lineRow);
            });
          }
        });
        
        if (allData.length > 0) {
          // Create CSV from OCR data
          const headers = Object.keys(allData[0]);
          csvContent = headers.join(',') + '\n';
          
          allData.forEach(row => {
            const values = headers.map(header => {
              const value = row[header] || '';
              // Escape values that contain commas or quotes
              if (value.toString().includes(',') || value.toString().includes('"')) {
                return `"${value.toString().replace(/"/g, '""')}"`;
              }
              return value;
            });
            csvContent += values.join(',') + '\n';
          });
        } else {
          csvContent = "Document Name,Status\n";
          csvContent += `${docName},No data extracted from OCR\n`;
        }
      } else {
        throw new Error('No OCR data available');
      }
    } catch (apiError) {
      console.log('API error, creating basic CSV:', apiError);
      // If API fails, create basic CSV with document info
      csvContent = "Document Name,Document ID,Status\n";
      csvContent += `${docName},${documentId},OCR processing not completed or failed\n`;
    }
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      const filename = docName.includes('.') ? docName.split('.').slice(0, -1).join('.') : docName;
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}_data.csv`);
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
    isSelectionMode?: boolean;
    isSelected?: boolean;
    onToggleSelect?: () => void;
}> = ({ doc, onClick, onDelete, t, isNew, isSelectionMode = false, isSelected = false, onToggleSelect }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node) &&
                buttonRef.current && !buttonRef.current.contains(event.target as Node)) {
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
    
    const handleClick = (e: React.MouseEvent) => {
        if (isSelectionMode && onToggleSelect) {
            onToggleSelect();
        } else if (!doc.ocrStatus || doc.ocrStatus === 'succeeded') {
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
                    icon: <div className="animate-pulse rounded-full h-3 w-3 bg-gray-400" />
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
                    text: t('status.failed') || 'ไม่สำเร็จ',
                    bgColor: 'bg-red-100 text-red-800',
                    icon: null
                };
        }
    };

    const statusDisplay = getStatusDisplay();
    const isClickable = !doc.ocrStatus || doc.ocrStatus === 'succeeded';
    const cursorClass = isClickable ? 'cursor-pointer hover:bg-gray-50' : 'cursor-not-allowed';
    const opacityClass = isClickable ? '' : 'opacity-70';
    const isProcessing = doc.ocrStatus === 'queued' || doc.ocrStatus === 'running';
    const borderClass = isSelected ? 'border-blue-500 border-2 bg-blue-50' : (isNew && !isProcessing ? 'border-blue-400 border-2' : 'border-gray-100');

    return (
    <div
        onClick={handleClick}
        className={`bg-white rounded-xl p-3 md:p-3 shadow-sm border flex items-center justify-between transition-colors ${borderClass} ${cursorClass} ${opacityClass} relative`}
    >
        {isNew && !isSelectionMode && (
            <span className="absolute top-1 left-1 bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-1 rounded-full z-10">{t('new')}</span>
        )}
        <div className="flex items-center gap-3 overflow-hidden flex-1">
            {isSelectionMode ? (
                <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 flex-shrink-0 pointer-events-none"
                />
            ) : (
                <FileIcon className="h-6 w-6 text-gray-400 flex-shrink-0" />
            )}
            <div className="overflow-hidden flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <h3 className="font-semibold text-sm md:text-base text-gray-900 truncate max-w-[120px] sm:max-w-[200px] md:max-w-[336px] lg:max-w-[440px]" title={doc.name}>{doc.name}</h3>
                    </div>
                    {statusDisplay && (
                        <div className="flex items-center gap-1 flex-shrink-0">
                            {statusDisplay.icon}
                            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusDisplay.bgColor}`}>
                                {statusDisplay.text}
                            </span>
                        </div>
                    )}
                </div>
                <p className="text-xs md:text-sm text-gray-500 truncate">
                    <span>{doc.scanDate}</span>
                </p>
            </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative">
                <button ref={buttonRef} onClick={handleMenuToggle} className="text-gray-500 rounded-full hover:bg-gray-200">
                    <MoreVerticalIcon />
                </button>
                {isMenuOpen && buttonRef.current && ReactDOM.createPortal(
                    <div ref={menuRef}
                        className="fixed w-56 overflow-hidden"
                        style={{
                            top: `${buttonRef.current.getBoundingClientRect().bottom + 8}px`,
                            left: `${buttonRef.current.getBoundingClientRect().right - 224}px`,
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
                        <ul style={{ backgroundColor: '#ffffff' }}>
                            {(!doc.ocrStatus || doc.ocrStatus === 'succeeded') && !localStorage.getItem('externalToken') && (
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
                    </div>,
                    document.body
                )}
            </div>
        </div>
    </div>
    );
};

// Temporarily disable memoization for debugging
const MemoizedDocumentCard = DocumentCard;

// Use module-level storage to persist across component mounts/unmounts
const justCompletedDocsGlobal = new Set<string>();

// Store per-project animation state to prevent re-animation on remount
interface ProjectAnimationState {
    prevItemIds: Set<string>;
    prevItems: DisplayItem[];
    hasInitialized: boolean;
}
const projectAnimationStates = new Map<string, ProjectAnimationState>();

const RecentDocuments: React.FC<RecentDocumentsProps> = ({ items, onViewDocument, onViewBatch, onDeleteDocument, onDeleteBatch, onDeleteDocumentDirect, onDeleteBatchDirect, onRefreshDocuments, t, sessionNewDocs, sessionNewBatches, projectName, isPolling, isLoading = false, hideHeader = false, isFromCache = false }) => {
    console.log('[RecentDocuments] Render - items:', items.length, 'isFromCache:', isFromCache, 'isLoading:', isLoading);

    // Track which items are currently animating (new items that just got added)
    const [animatingNewItems, setAnimatingNewItems] = React.useState<Set<string>>(new Set());
    // Track which items should slide down (existing items being pushed down)
    const [slidingExistingItems, setSlidingExistingItems] = React.useState<Set<string>>(new Set());

    // Get or create project-specific animation state from module-level storage
    const getProjectState = (): ProjectAnimationState => {
        if (!projectAnimationStates.has(projectName)) {
            projectAnimationStates.set(projectName, {
                prevItemIds: new Set<string>(),
                prevItems: [],
                hasInitialized: false
            });
        }
        return projectAnimationStates.get(projectName)!;
    };

    const projectState = getProjectState();

    // Track documents that just finished processing - use state to trigger re-renders
    const [justCompletedDocs, setJustCompletedDocs] = React.useState<Set<string>>(justCompletedDocsGlobal);
    const prevIsLoadingRef = React.useRef(isLoading);
    // Toast notification state
    const [showToast, setShowToast] = React.useState(false);
    const [toastMessage, setToastMessage] = React.useState('');

    // Selection mode state
    const [isSelectionMode, setIsSelectionMode] = React.useState(false);
    const [selectedItems, setSelectedItems] = React.useState<Set<string>>(new Set());
    const [isAnimating, setIsAnimating] = React.useState(false);

    // Export state
    const [isExporting, setIsExporting] = React.useState(false);

    // Delete confirmation modal state
    const [isDeleteModalOpen, setIsDeleteModalOpen] = React.useState(false);
    const [isDeleting, setIsDeleting] = React.useState(false);

    // Selection mode handlers
    const handleEnterSelectionMode = () => {
        setIsAnimating(true);
        setIsSelectionMode(true);
        setSelectedItems(new Set());
        // Reset animation state after transition
        setTimeout(() => setIsAnimating(false), 300);
    };

    const handleExitSelectionMode = () => {
        setIsAnimating(true);
        setIsSelectionMode(false);
        setSelectedItems(new Set());
        // Reset animation state after transition
        setTimeout(() => setIsAnimating(false), 300);
    };

    const handleToggleItem = useCallback((itemId: string) => {
        setSelectedItems(prev => {
            const newSelection = new Set(prev);
            if (newSelection.has(itemId)) {
                newSelection.delete(itemId);
            } else {
                newSelection.add(itemId);
            }
            return newSelection;
        });
    }, []);

    const handleSelectAll = () => {
        const allIds = new Set(items.map(item =>
            isScannedBatch(item) ? item.id : (item.documentId || item.name)
        ));
        setSelectedItems(allIds);
    };

    // Multi-file CSV export function
    const handleBulkDownload = async () => {
        if (selectedItems.size === 0) return;

        setIsExporting(true);
        setToastMessage(`กำลังดาวน์โหลด ${selectedItems.size} ไฟล์ CSV...`);
        setShowToast(true);

        try {
            // Get selected documents (only EnrichedDocument items have OCR data)
            const selectedDocs = items.filter(item => {
                if ('status' in item && (item.status === 'processing' || item.status === 'processed')) {
                    // It's a ScannedBatch, use id
                    return selectedItems.has(item.id);
                } else {
                    // It's an EnrichedDocument, use documentId
                    const doc = item as EnrichedDocument;
                    return selectedItems.has(doc.documentId);
                }
            });

            // Create ZIP file
            const zip = new JSZip();
            const csvFiles: string[] = [];

            // Process each document
            for (const item of selectedDocs) {
                try {
                    // Skip if it's a ScannedBatch (no OCR data to export)
                    if ('status' in item && (item.status === 'processing' || item.status === 'processed')) {
                        continue;
                    }

                    // Now we know it's an EnrichedDocument
                    const doc = item as EnrichedDocument;

                    // Get OCR data for each document
                    const docId = doc.documentId;
                    const ocrData = await apiService.getDocumentOcrResults(docId);

                    if (ocrData && (ocrData.data || ocrData.ocrData)) {
                        // Generate CSV content
                        const dataToUse = ocrData.data || ocrData.ocrData;
                        const csvContent = generateCSVContent(dataToUse, doc.name);

                        // Add to ZIP
                        const fileName = `${doc.name.replace(/\.[^/.]+$/, '')}_data.csv`;
                        zip.file(fileName, csvContent);
                        csvFiles.push(fileName);
                    } else {
                        // Create empty CSV for documents without OCR data
                        const emptyCSV = `ชื่อเอกสาร,สถานะ,ข้อความ\n${doc.name},ไม่มีข้อมูล OCR,กรุณาสแกนหน้านะเพื่อดูข้อมูล\n`;
                        const fileName = `${doc.name.replace(/\.[^/.]+$/, '')}_data.csv`;
                        zip.file(fileName, emptyCSV);
                        csvFiles.push(fileName);
                    }
                } catch (error) {
                    // For error handling, we need to determine the item type
                    const itemName = ('status' in item && (item.status === 'processing' || item.status === 'processed'))
                        ? `Batch ${item.id}`
                        : (item as EnrichedDocument).name;

                    console.error(`Error processing document ${itemName}:`, error);

                    // สร้าง CSV ว่างสำหรับเอกสารที่เกิดข้อผิดพลาด
                    const errorCSV = `ชื่อเอกสาร,สถานะ,ข้อความ\n${itemName},เกิดข้อผิดพลาด,ไม่สามารถดึงข้อมูล OCR ได้\n`;
                    const fileName = `${itemName.replace(/\.[^/.]+$/, '')}_data.csv`;
                    zip.file(fileName, errorCSV);
                    csvFiles.push(fileName);

                    setToastMessage(`เกิดข้อผิดพลาดในการประมวลผลเอกสาร ${itemName} - สร้างไฟล์ว่างแทน`);
                    setShowToast(true);
                }
            }

            if (csvFiles.length > 0) {
                // Generate ZIP file
                const zipBlob = await zip.generateAsync({ type: 'blob' });

                // Download ZIP file
                const url = URL.createObjectURL(zipBlob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `${projectName}_documents_${new Date().toISOString().split('T')[0]}.zip`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);

                setToastMessage(`ดาวน์โหลดสำเร็จ ${csvFiles.length} ไฟล์ CSV`);
                setShowToast(true);
            } else {
                setToastMessage('ไม่พบข้อมูล OCR สำหรับส่งออก');
                setShowToast(true);
            }

        } catch (error) {
            console.error('Export failed:', error);
            setToastMessage('เกิดข้อผิดพลาดในการส่งออกไฟล์ CSV');
            setShowToast(true);
        } finally {
            setIsExporting(false);
            handleExitSelectionMode();
        }
    };

    // Helper function to generate CSV content
    const generateCSVContent = (data: any, docName: string): string => {
        if (!data || typeof data !== 'object') {
            return `ชื่อเอกสาร,สถานะ,ข้อความ\n${docName || 'Unknown'},ไม่มีข้อมูล OCR,ไม่มีข้อมูล\n`;
        }

        const headers = new Set<string>();

        // Extract headers from data
        const extractHeaders = (obj: any, prefix = '') => {
            for (const [key, value] of Object.entries(obj)) {
                if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                    extractHeaders(value, `${prefix}${key}.`);
                } else {
                    headers.add(`${prefix}${key}`);
                }
            }
        };

        extractHeaders(data);

        // Generate header row
        const headerRow = Array.from(headers).join(',');

        // Generate data row
        const extractValue = (obj: any, key: string): string => {
            const keys = key.split('.');
            let value = obj;

            for (const k of keys) {
                if (value && typeof value === 'object' && k in value) {
                    value = value[k];
                } else {
                    value = '';
                    break;
                }
            }

            // Handle values that contain commas or quotes
            if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
                return `"${value.replace(/"/g, '""')}"`;
            }

            return String(value);
        };

        // Generate data rows (flatten to single row for simplicity)
        const dataRow = Array.from(headers).map(header => extractValue(data, header)).join(',');

        return `${headerRow}\n${dataRow}`;
    };

    const handleBulkDelete = () => {
        if (selectedItems.size === 0) return;
        setIsDeleteModalOpen(true);
    };

    const handleConfirmDelete = async () => {
        setIsDeleting(true);
        setToastMessage(`กำลังลบ ${selectedItems.size} รายการ...`);
        setShowToast(true);

        try {
            // Separate documents and batches
            const documentIds: string[] = [];
            const batchesToDelete: ScannedBatch[] = [];

            for (const itemId of selectedItems) {
                const item = items.find(i =>
                    isScannedBatch(i) ? i.id === itemId : ((i as EnrichedDocument).documentId || (i as EnrichedDocument).name) === itemId
                );

                if (item) {
                    if (isScannedBatch(item)) {
                        batchesToDelete.push(item);
                    } else {
                        const doc = item as EnrichedDocument;
                        if (doc.documentId) {
                            documentIds.push(doc.documentId);
                        }
                    }
                }
            }

            // Delete documents in bulk if we have any
            if (documentIds.length > 0) {
                // Get projectId from any document in the list
                const firstDoc = items.find(i => !isScannedBatch(i)) as EnrichedDocument | undefined;
                if (firstDoc && firstDoc.projectId) {
                    await apiService.bulkDeleteDocuments(firstDoc.projectId, documentIds);
                }
            }

            // Delete batches one by one (no bulk API for batches yet)
            for (const batch of batchesToDelete) {
                if (onDeleteBatchDirect) {
                    await onDeleteBatchDirect(batch);
                } else {
                    await onDeleteBatch(batch);
                }
            }

            setToastMessage(`ลบเรียบร้อย ${selectedItems.size} รายการ`);
            setShowToast(true);
            setIsDeleteModalOpen(false);
            handleExitSelectionMode();

            // Refresh data after successful delete
            if (onRefreshDocuments) {
                await onRefreshDocuments();
            }
        } catch (error) {
            console.error('Bulk delete failed:', error);
            setToastMessage('เกิดข้อผิดพลาดในการลบเอกสาร');
            setShowToast(true);
        } finally {
            setIsDeleting(false);
        }
    };

    // When items change, mark new items for animation and track completed documents
    React.useEffect(() => {
        // Don't run any animation logic when loading from cache
        if (isFromCache && !projectState.hasInitialized) {
            console.log('[RecentDocuments] Skipping animation - loading from cache');
            // Just initialize without any animation
            const currentIds = new Set<string>();
            items.forEach(item => {
                const id = isScannedBatch(item) ? item.id : (item as EnrichedDocument).documentId || (item as EnrichedDocument).name;
                currentIds.add(id);
            });
            projectState.prevItemIds = currentIds;
            projectState.prevItems = items;
            projectState.hasInitialized = true;
            prevIsLoadingRef.current = isLoading;
            return;
        }

        // Don't animate while loading
        if (isLoading) {
            prevIsLoadingRef.current = isLoading;
            projectState.prevItems = items;
            return;
        }

        // Check if we just finished loading
        const justFinishedLoading = prevIsLoadingRef.current && !isLoading;
        prevIsLoadingRef.current = isLoading;

        // On first load OR when loading from cache, just initialize without animating
        // If isFromCache is true, this means the component was just mounted with cached data
        if ((isFromCache || !projectState.hasInitialized || projectState.prevItemIds.size === 0) && items.length > 0) {
            const currentIds = new Set<string>();
            items.forEach(item => {
                const id = isScannedBatch(item) ? item.id : (item as EnrichedDocument).documentId || (item as EnrichedDocument).name;
                currentIds.add(id);
            });
            projectState.prevItemIds = currentIds;
            projectState.prevItems = items;
            projectState.hasInitialized = true;
            return;
        }

        // Check for documents that just finished processing
        const newlyCompleted = new Set<string>();
        items.forEach(item => {
            if (!isScannedBatch(item)) {
                const doc = item as EnrichedDocument;
                const key = doc.documentId || doc.name;

                // Find the same document in previous items
                const prevItem = projectState.prevItems.find(prevItem => {
                    if (!isScannedBatch(prevItem)) {
                        const prevDoc = prevItem as EnrichedDocument;
                        return (prevDoc.documentId || prevDoc.name) === key;
                    }
                    return false;
                });

                // If document exists in previous items, was processing, and is now succeeded
                if (prevItem && !isScannedBatch(prevItem)) {
                    const prevDoc = prevItem as EnrichedDocument;
                    const wasProcessing = prevDoc.ocrStatus === 'queued' || prevDoc.ocrStatus === 'running';
                    const isNowSucceeded = doc.ocrStatus === 'succeeded';

                    if (wasProcessing && isNowSucceeded) {
                        newlyCompleted.add(key);
                    }
                }
            }
        });

        // Add newly completed docs to the global set and show toast
        if (newlyCompleted.size > 0) {
            newlyCompleted.forEach(key => justCompletedDocsGlobal.add(key));
            setJustCompletedDocs(new Set(justCompletedDocsGlobal));

            // Show toast notification
            const count = newlyCompleted.size;
            setToastMessage(count === 1 ? t('documentProcessed') : t('documentsProcessed', { count }));
            setShowToast(true);
        }

        // Detect new items for animation
        const newAnimatingItems = new Set<string>();
        const existingItemsToSlide = new Set<string>();
        const currentIds = new Set<string>();

        items.forEach(item => {
            const id = isScannedBatch(item) ? item.id : (item as EnrichedDocument).documentId || (item as EnrichedDocument).name;
            currentIds.add(id);

            // If this item wasn't in the previous list, it's new (should expand)
            if (!projectState.prevItemIds.has(id)) {
                newAnimatingItems.add(id);
            } else if (newAnimatingItems.size > 0) {
                // If there are new items being added, existing items should slide down
                existingItemsToSlide.add(id);
            }
        });

        // Only apply animation if there are actually new items
        if (newAnimatingItems.size > 0) {
            // Force reset animation states first
            setAnimatingNewItems(new Set());
            setSlidingExistingItems(new Set());

            // Use RAF to ensure DOM update before animation
            let rafId: number;
            let animationTimer: NodeJS.Timeout;
            let clearTimer: NodeJS.Timeout;

            rafId = requestAnimationFrame(() => {
                // If just finished loading, wait a bit before animating
                const delay = justFinishedLoading ? 100 : 50;

                animationTimer = setTimeout(() => {
                    setAnimatingNewItems(newAnimatingItems);
                    setSlidingExistingItems(existingItemsToSlide);

                    // Remove animation classes after animation completes (400ms)
                    clearTimer = setTimeout(() => {
                        setAnimatingNewItems(new Set());
                        setSlidingExistingItems(new Set());
                    }, 400);
                }, delay);
            });

            // Cleanup function will be returned by useEffect
            return () => {
                if (rafId) cancelAnimationFrame(rafId);
                if (animationTimer) clearTimeout(animationTimer);
                if (clearTimer) clearTimeout(clearTimer);
            };
        }

        projectState.prevItemIds = currentIds;
        projectState.prevItems = items;
    }, [items, isLoading]);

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
            {!hideHeader && (
                <>
                    {/* Header Section - Morphing Container */}
                    <div className="relative" style={{ minHeight: '44px' }}>
                        {/* Normal Mode - Title Row with Select Button */}
                        <div
                            className="flex items-center justify-between px-1 absolute w-full"
                            style={{
                                opacity: isSelectionMode ? 0 : 1,
                                transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                pointerEvents: isSelectionMode ? 'none' : 'auto',
                            }}
                        >
                            <h2 className="text-xl font-bold text-gray-800 md:text-3xl md:text-left">{t('homePage.aiScannedRecent')}</h2>
                            <button
                                onClick={handleEnterSelectionMode}
                                className="px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95"
                            >
                                เลือก
                            </button>
                        </div>

                        {/* Selection Mode - Action Bar */}
                        <div
                            className="flex items-center justify-between px-1 py-3 bg-blue-50 rounded-lg shadow-sm absolute w-full"
                            style={{
                                opacity: isSelectionMode ? 1 : 0,
                                transition: 'opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                pointerEvents: isSelectionMode ? 'auto' : 'none',
                            }}
                        >
                            <div className="flex items-center gap-3 pl-3">
                                <input
                                    type="checkbox"
                                    checked={selectedItems.size === items.length && items.length > 0}
                                    onChange={() => selectedItems.size === items.length ? setSelectedItems(new Set()) : handleSelectAll()}
                                    className="w-5 h-5 text-blue-600 rounded border-gray-300 focus:ring-blue-500 flex-shrink-0"
                                />
                                <span className="text-sm font-medium text-gray-700">
                                    {selectedItems.size > 0 ? `เลือก ${selectedItems.size}` : 'ทั้งหมด'}
                                </span>
                            </div>
                            <div className="flex items-center gap-2">
                                {!localStorage.getItem('externalToken') && (
                                    <button
                                        onClick={handleBulkDownload}
                                        disabled={selectedItems.size === 0 || isExporting}
                                        className="px-1.5 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center hover:scale-105 active:scale-95"
                                    aria-label={isExporting ? 'กำลังดาวน์โหลด' : 'ดาวน์โหลด'}
                                    title={isExporting ? 'กำลังดาวน์โหลด' : 'ดาวน์โหลด'}
                                    aria-busy={isExporting}
                                >
                                    <DownloadIcon className={`h-5 w-5 ${isExporting ? 'animate-pulse' : ''}`} />
                                    <span className="ml-2 text-sm font-semibold tracking-wide uppercase">.CSV</span>
                                </button>
                            )}
                                <button
                                    onClick={() => {
                                        /* TODO: implement E-Tax bulk action */
                                    }}
                                    disabled={selectedItems.size === 0}
                                    className="px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center hover:scale-105 active:scale-95"
                                    aria-label="E-Tax"
                                    title="E-Tax"
                                >
                                    E-Tax
                                </button>
                                <button
                                    onClick={handleBulkDelete}
                                    disabled={selectedItems.size === 0}
                                    className="px-3 py-1.5 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center hover:scale-105 active:scale-95"
                                    aria-label="ลบ"
                                    title="ลบ"
                                >
                                    <TrashIcon />
                                    <span className="sr-only">ลบ</span>
                                </button>
                                <button
                                    onClick={handleExitSelectionMode}
                                    className="p-1.5 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 hover:border-gray-400 transition-all duration-200 hover:scale-110 active:scale-90"
                                    title="ยกเลิก"
                                >
                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
            <div
                className="space-y-2 md:space-y-0 md:grid md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2 md:gap-4 relative"
                style={{
                    transform: isSelectionMode ? 'translateY(24px)' : 'translateY(0)',
                    transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                }}
            >
                {(isLoading || (isPolling && items.length === 0)) ? (
                    <>
                        {/* Skeleton Loading Cards */}
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="bg-white rounded-xl shadow-sm p-4 md:p-5 animate-pulse">
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 bg-gray-200 rounded-lg flex-shrink-0"></div>
                                    <div className="flex-1 min-w-0">
                                        <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
                                        <div className="h-4 bg-gray-200 rounded w-1/2 mb-3"></div>
                                        <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                                    </div>
                                    <div className="w-6 h-6 bg-gray-200 rounded"></div>
                                </div>
                            </div>
                        ))}
                    </>
                ) : items.length === 0 ? (
                    <div className="w-full text-center py-10 bg-white rounded-lg shadow-sm md:col-span-full">
                        <svg className="mx-auto h-16 w-16 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-base text-gray-500">{t('homePage.noRecentDocs')}</p>
                        <p className="text-sm text-gray-400">{t('homePage.uploadToStart')}</p>
                    </div>
                ) : (
                    items.map((item, index) => {
                       if (isScannedBatch(item)) {
                            const itemId = item.id;
                            const isNew = sessionNewBatches.has(itemId);
                            const isNewItem = animatingNewItems.has(itemId);
                            const shouldSlide = slidingExistingItems.has(itemId);
                            const animationClass = isNewItem ? 'new-document-enter' : (shouldSlide ? 'existing-document-slide' : '');
                            const isSelected = selectedItems.has(itemId);

                            return (
                                <div key={itemId} className={animationClass}>
                                    <MemoizedScannedBatchCard
                                        batch={item}
                                        onClick={onViewBatch}
                                        onDelete={onDeleteBatch}
                                        t={t}
                                        isNew={isNew}
                                        projectName={projectName}
                                        isSelectionMode={isSelectionMode}
                                        isSelected={isSelected}
                                        onToggleSelect={() => handleToggleItem(itemId)}
                                    />
                                </div>
                            );
                        } else {
                            const doc = item as EnrichedDocument;
                            const key = doc.documentId || doc.name;
                            // Show "New" tag ONLY if it just finished processing (not for newly uploaded)
                            const isNew = justCompletedDocs.has(key);
                            const isNewItem = animatingNewItems.has(key);
                            const shouldSlide = slidingExistingItems.has(key);
                            const animationClass = isNewItem ? 'new-document-enter' : (shouldSlide ? 'existing-document-slide' : '');
                            const isSelected = selectedItems.has(key);

                            // Wrap onViewDocument to remove from justCompletedDocs when clicked
                            const handleViewDocument = (doc: EnrichedDocument) => {
                                const key = doc.documentId || doc.name;
                                if (justCompletedDocsGlobal.has(key)) {
                                    justCompletedDocsGlobal.delete(key);
                                    setJustCompletedDocs(new Set(justCompletedDocsGlobal));
                                }
                                onViewDocument(doc);
                            };

                            return (
                                <div key={`${doc.name}-${index}`} className={animationClass}>
                                    <MemoizedDocumentCard
                                        doc={doc}
                                        onClick={handleViewDocument}
                                        onDelete={onDeleteDocument}
                                        t={t}
                                        isNew={isNew}
                                        isSelectionMode={isSelectionMode}
                                        isSelected={isSelected}
                                        onToggleSelect={() => handleToggleItem(key)}
                                    />
                                </div>
                            );
                        }
                    })
                )}
            </div>

            {/* Toast Notification */}
            <Toast
                message={toastMessage}
                isVisible={showToast}
                onClose={() => setShowToast(false)}
            />

            {/* Delete Confirmation Modal */}
            {isDeleteModalOpen && ReactDOM.createPortal(
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[100000] p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 transform transition-all">
                        <div className="flex items-start gap-4 mb-4">
                            <div className="flex-shrink-0 w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                                <TrashIcon className="w-6 h-6 text-red-600" />
                            </div>
                            <div className="flex-1">
                                <h3 className="text-xl font-bold text-gray-900 mb-2">ยืนยันการลบ</h3>
                                <p className="text-base text-gray-600">
                                    คุณต้องการลบ <span className="font-semibold text-red-600">{selectedItems.size} รายการ</span> ใช่หรือไม่?
                                    การกระทำนี้ไม่สามารถยกเลิกได้
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setIsDeleteModalOpen(false)}
                                disabled={isDeleting}
                                className="px-4 py-2.5 text-base font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                ยกเลิก
                            </button>
                            <button
                                onClick={handleConfirmDelete}
                                disabled={isDeleting}
                                className="px-4 py-2.5 text-base font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                            >
                                {isDeleting ? (
                                    <>
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                        <span>กำลังลบ...</span>
                                    </>
                                ) : (
                                    <>
                                        <TrashIcon className="w-4 h-4" />
                                        <span>ลบ</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </section>
    );
};

export default RecentDocuments;
