import React, { useState, useEffect, useRef, useMemo } from 'react';
import { PlusIcon } from '../icons/PlusIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { User } from '../../App'; // Import User to get Uploader definition if needed, though it's simple
import { GridViewIcon } from '../icons/GridViewIcon';
import { ListViewIcon } from '../icons/ListViewIcon';
import { FileIcon } from '../icons/FileIcon';
import { ChevronRightIcon } from '../icons/ChevronRightIcon';
import { EnrichedDocument as AppEnrichedDocument } from '../../App';
import Header from '../Header';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';

// Define Uploader locally to avoid complex import paths if App is not easily accessible
interface Uploader {
    name: string;
    initials: string;
}

interface Document {
  name: string;
  scanDate: string;
  createdAt: string;
  template: string;
  type: 'document';
  uploader: Uploader;
  status: 'new' | 'saved' | 'trashed';
  pageCount: number;
  deletedAt?: string;
}

type EnrichedDocument = AppEnrichedDocument;


interface LineItem {
    id: number;
    Item: string;
    Qty: number;
    Price: string;
    Total: string;
}

interface ScannedDataItem {
  id: number;
  [key: string]: any; // Allow for dynamic properties for main fields
  lineItems?: LineItem[];
}

interface EditDocumentPageProps {
  document: EnrichedDocument;
  user: User;
  onBack: () => void;
  onSave: (document: Document) => void;
  onSetDirty: (isDirty: boolean) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
}

// Helper to format date and time as DD/MM/YYYY - HH:mm
const formatDate = (date: Date): string => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} - ${hours}:${minutes}`;
};

const generateMockScannedData = (template: Document['template']): ScannedDataItem[] => {
    const data: ScannedDataItem[] = [];
    data.push({
        id: 1,
        'Input Label01': 'Input Text',
        'Input Label02': 'Input Text',
        'Input Label03': 'Input Text',
        'Input Label04': 'Input Text',
        'Input Label05': 'Input Text',
        lineItems: [
            { id: 1, 'Item': 'Handbag', 'Qty': 2, 'Price': '5,000.00', 'Total': '10,000.00' },
            { id: 2, 'Item': 'Perfume', 'Qty': 3, 'Price': '1,200.00', 'Total': '3,600.00' },
            { id: 3, 'Item': 'Lipstick', 'Qty': 5, 'Price': '500.00', 'Total': '2,500.00' },
        ]
    });
    return data;
};

const EditableField: React.FC<{ value: string | number; onChange: (newValue: string | number) => void }> = ({ value, onChange }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [currentValue, setCurrentValue] = useState(String(value));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCurrentValue(String(value));
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleBlur = () => {
    setIsEditing(false);
    if (currentValue !== String(value)) {
      const isOriginalNumeric = typeof value === 'number';
      const parsedNumber = Number(currentValue);
      const finalValue = isOriginalNumeric && !isNaN(parsedNumber) ? parsedNumber : currentValue;
      onChange(finalValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') inputRef.current?.blur();
    else if (e.key === 'Escape') {
      setCurrentValue(String(value));
      setIsEditing(false);
    }
  };

  if (isEditing) {
    return (
        <input
          ref={inputRef}
          type="text"
          value={currentValue}
          onChange={(e) => setCurrentValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className="w-full p-3 bg-white border-0 focus:outline-none text-gray-900 text-base"
        />
    );
  }
  
  return (
    <div onClick={() => setIsEditing(true)} className="w-full p-3 cursor-pointer text-gray-900 text-base truncate" title={String(value)}>
      {String(value) || <span className="text-gray-400">Input Text</span>}
    </div>
  );
};


const ScannedDataForm: React.FC<{
    data: ScannedDataItem[];
    onDataChange: (itemId: number, field: string, newValue: any, lineItemId?: number) => void;
    t: (key: string) => string;
}> = ({ data, onDataChange, t }) => {
    if (!data || data.length === 0) {
        return (
            <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg bg-white">
                <h3 className="text-lg font-semibold">{t('batchEditDocPage.noScannedData')}</h3>
                <p className="text-sm">{t('batchEditDocPage.noDataForThisDoc')}</p>
            </div>
        );
    }

    const item = data[0];
    const mainFields = Object.keys(item).filter(key => key !== 'id' && key !== 'lineItems');
    const lineItems = item.lineItems || [];

    const renderField = (header: string) => (
        <div key={`${item.id}-${header}`}>
            <label className="block text-sm font-medium text-gray-500 mb-1">
                {header}
            </label>
            <div className="bg-white border border-gray-300 rounded-lg overflow-hidden focus-within:ring-1 focus-within:ring-black focus-within:border-black">
                <EditableField
                    value={item[header]}
                    onChange={(newValue) => onDataChange(item.id, header, newValue)}
                />
            </div>
        </div>
    );

    const lineItemHeaders = lineItems.length > 0 ? Object.keys(lineItems[0]).filter(key => key !== 'id') : [];
    
    return (
        <div className="space-y-4">
            {mainFields.slice(0, 3).map(renderField)}

            {lineItems.length > 0 && (
                <div className="space-y-3">
                    <h3 className="text-xl font-bold text-gray-800 px-1">{t('editDocPage.infoScannedByAI')} (Line Items)</h3>
                    <div className="bg-white border border-gray-300 rounded-lg overflow-hidden">
                        <table className="w-full text-base">
                            <thead className="bg-gray-50">
                                <tr>
                                    {lineItemHeaders.map(header => (
                                        <th key={header} className="p-3 font-semibold text-gray-500 text-left border-b border-r last:border-r-0 border-gray-300">
                                            {header}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {lineItems.map(lineItem => (
                                    <tr key={lineItem.id} className="border-t border-gray-200">
                                        {lineItemHeaders.map(header => (
                                            <td key={`${lineItem.id}-${header}`} className="p-0 border-r last:border-r-0 border-gray-200">
                                                <EditableField
                                                    value={lineItem[header]}
                                                    onChange={(newValue) => onDataChange(item.id, header, newValue, lineItem.id)}
                                                />
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {mainFields.slice(3).map(renderField)}
        </div>
    );
};


// --- Auto-save indicator component ---
const SpinnerIcon: React.FC = () => (
    <svg className="animate-spin h-5 w-5 text-gray-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

const CheckCircleIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
    </svg>
);

const AutoSaveIndicator: React.FC<{ status: 'idle' | 'saving' | 'saved'; t: (key: string) => string; }> = ({ status, t }) => {
    if (status === 'idle') return null;

    const text = status === 'saving' ? t('saving') : t('saved');

    return (
        <div className="transition-opacity duration-300">
             <div className="bg-white rounded-full shadow-md p-2 flex items-center gap-2">
                {status === 'saving' && <SpinnerIcon />}
                {status === 'saved' && <CheckCircleIcon />}
                <span className="text-sm font-medium text-gray-600 pr-2">{text}</span>
            </div>
        </div>
    );
};


const EditDocumentPage: React.FC<EditDocumentPageProps> = ({ document, user, onBack, onSave, onSetDirty, t, onLogout }) => {
  const [docState] = useState(document);
  const [scannedData, setScannedData] = useState<ScannedDataItem[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const debounceTimer = useRef<number | null>(null);
  
  useEffect(() => {
    setScannedData(generateMockScannedData(document.template));
  }, [document]);

  useEffect(() => {
    onSetDirty(isDirty);
  }, [isDirty, onSetDirty]);
  
  useEffect(() => {
    // Cleanup timer on component unmount
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  const handleDataChange = (itemId: number, field: string, newValue: any, lineItemId?: number) => {
    if (!isDirty) {
      setIsDirty(true);
    }
    setSaveStatus('idle'); // Hide "Saved" message on new change
    
    // Update local state immediately for responsiveness
    setScannedData(prevData =>
      prevData.map(item => {
        if (item.id === itemId) {
            if (lineItemId !== undefined) {
                const newLineItems = (item.lineItems || []).map(line =>
                    line.id === lineItemId ? { ...line, [field]: newValue } : line
                );
                return { ...item, lineItems: newLineItems };
            } else {
                return { ...item, [field]: newValue };
            }
        }
        return item;
      })
    );

    // Debounce the save operation
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    
    debounceTimer.current = window.setTimeout(() => {
        setSaveStatus('saving');
        const updatedDocument: Document = { ...docState }; // In a real app, map scannedData to the doc model
        onSave(updatedDocument);

        // Simulate save completion for UI feedback
        setTimeout(() => {
            setSaveStatus('saved');
            setIsDirty(false); // Page is no longer dirty after a successful save
            
            // Hide the "Saved" message after a couple of seconds
            setTimeout(() => setSaveStatus('idle'), 2000);
        }, 1000);

    }, 1500); // 1.5-second debounce delay
  };

  return (
    <div className="w-full h-full bg-[#F2F2F7] flex flex-col font-sans">
      <Header
        title={t('editDocPage.title')}
        onBack={onBack}
        user={user}
        onLogout={onLogout}
        t={t}
      />
        
    <main className="p-4 flex-1 overflow-y-auto space-y-4 no-scrollbar relative">
        <div className="absolute top-4 right-4 z-10">
            <AutoSaveIndicator status={saveStatus} t={t} />
        </div>
        
        <div className="bg-white p-4 rounded-xl shadow-sm">
            <h2 className="text-xl font-bold text-gray-800 mb-3">{t('fileName')}</h2>
            <div className="space-y-2 text-sm">
                <p><span className="font-medium text-gray-500">{t('fileName')}: </span><span className="font-semibold text-gray-800">{docState.name}</span></p>
                <p><span className="font-medium text-gray-500">{t('project')}: </span><span className="font-semibold text-gray-800">{docState.projectName}</span></p>
                <p><span className="font-medium text-gray-500">{t('scanDate')}: </span><span className="font-semibold text-gray-800">{docState.scanDate}</span></p>
                <p><span className="font-medium text-gray-500">{t('uploader')}: </span><span className="font-semibold text-gray-800">{docState.uploader.name}</span></p>
            </div>
        </div>

        <div>
            <h2 className="text-xl font-bold text-gray-800 mb-3 px-1">{t('editDocPage.infoScannedByAI')}</h2>
            <ScannedDataForm data={scannedData} onDataChange={handleDataChange} t={t} />
        </div>
    </main>
    </div>
  );
};

// --- Batch Edit Page ---

interface BatchEditDocumentPageProps {
  documents: Document[];
  user: User;
  onBack: () => void;
  onSave: (documents: Document[]) => void;
  onSetDirty: (isDirty: boolean) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
}

export const BatchEditDocumentPage: React.FC<BatchEditDocumentPageProps> = ({ documents, user, onBack, onSave, onSetDirty, t, onLogout }) => {
  const [isDirty, setIsDirty] = useState(documents.length === 1);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [selectedFileIndexes, setSelectedFileIndexes] = useState<Set<number>>(() => {
    if (documents.length === 1) {
        return new Set([0]);
    }
    return new Set();
  });
  
  const documentsWithData = useMemo(() => {
    return documents.map(doc => ({
      document: doc,
      scannedData: generateMockScannedData(doc.template)
    }));
  }, [documents]);

  const [editableData, setEditableData] = useState(documentsWithData);
  
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  
  useEffect(() => {
    onSetDirty(isDirty);
  }, [isDirty, onSetDirty]);

  useEffect(() => {
    setEditableData(documentsWithData);
    if (documentsWithData.length > 0) {
      setCurrentFileIndex(0);
    }
  }, [documentsWithData]);
  
  const activeDocumentData = editableData[currentFileIndex];
  
  // Reusable Confirmation Modal
  interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: React.ReactNode;
    confirmButtonText?: string;
    confirmButtonClass?: string;
    t: (key: string) => string;
  }
  const ConfirmationModal: React.FC<ConfirmationModalProps> = ({ isOpen, onClose, onConfirm, title, message, confirmButtonText, confirmButtonClass = 'bg-black text-white hover:bg-gray-800', t }) => {
    if (!isOpen) return null;
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
        <div className="relative bg-white p-6 rounded-2xl shadow-lg w-full max-w-sm mx-4" onClick={e => e.stopPropagation()}>
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100"><CloseIcon /></button>
          </div>
          <div className="text-base text-gray-600 mb-6">{message}</div>
          <div className="flex justify-end gap-3">
            <button onClick={onClose} className="bg-white text-gray-800 font-semibold py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-100 text-base">{t('cancel')}</button>
            <button onClick={onConfirm} className={`font-semibold py-2 px-4 rounded-lg text-base ${confirmButtonClass}`}>{confirmButtonText || t('confirm')}</button>
          </div>
        </div>
      </div>
    );
  };

  const handleSave = () => {
    const docsToSave: Document[] = editableData
          .filter((_, index) => selectedFileIndexes.has(index))
          .map(data => ({ ...data.document, scanDate: formatDate(new Date()) }));

    if (docsToSave.length > 0) {
        onSave(docsToSave);
    }
    setIsSaveModalOpen(false);
  };
  
  const handleToggleSelection = (index: number) => {
    if (!isDirty) setIsDirty(true);
    setSelectedFileIndexes(prev => {
        const newSet = new Set(prev);
        if (newSet.has(index)) {
            newSet.delete(index);
        } else {
            newSet.add(index);
        }
        return newSet;
    });
  };

  const handleDataChange = (docName: string, itemId: number, field: string, newValue: any, lineItemId?: number) => {
    if (!isDirty) setIsDirty(true);
    setEditableData(prevData =>
      prevData.map(docData => {
        if (docData.document.name === docName) {
          const newScannedData = docData.scannedData.map(scannedItem => {
            if (scannedItem.id === itemId) {
                if (lineItemId !== undefined) {
                    // It's a line item change
                    const newLineItems = (scannedItem.lineItems || []).map(line => 
                        line.id === lineItemId ? { ...line, [field]: newValue } : line
                    );
                    return { ...scannedItem, lineItems: newLineItems };
                } else {
                    // It's a main field change
                    return { ...scannedItem, [field]: newValue };
                }
            }
            return scannedItem;
          });
          return { ...docData, scannedData: newScannedData };
        }
        return docData;
      })
    );
  };

  const getPageTitle = () => {
    if (!documents || documents.length === 0) {
      return t('batchEditDocPage.title');
    }
    const dateStr = documents[0].scanDate.split(' - ')[0]; // "DD/MM/YYYY"
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      const year = parts[2].slice(-2);
      return `${t('documentRound')} ${parts[0]}/${parts[1]}/${year}`;
    }
    return t('batchEditDocPage.title');
  }

  const FileNavigator: React.FC = () => {
    const handlePrevFile = () => setCurrentFileIndex(prev => Math.max(0, prev - 1));
    const handleNextFile = () => setCurrentFileIndex(prev => Math.min(editableData.length - 1, prev + 1));
    
    if (editableData.length <= 1) return null;

    return (
        <div className="flex items-center justify-between gap-4 p-4 bg-white rounded-xl shadow-sm">
          <button onClick={handlePrevFile} disabled={currentFileIndex === 0} className="p-2 disabled:opacity-50"><ChevronLeftIcon className="h-6 w-6" /></button>
          <div className="text-center min-w-0">
            <div className="flex items-center gap-3 justify-center">
                <input
                    type="checkbox"
                    id={`select-file-${currentFileIndex}`}
                    checked={selectedFileIndexes.has(currentFileIndex)}
                    onChange={() => handleToggleSelection(currentFileIndex)}
                    className="h-5 w-5 rounded border-gray-400 text-black focus:ring-black cursor-pointer flex-shrink-0"
                />
                <label htmlFor={`select-file-${currentFileIndex}`} className="font-semibold text-base text-gray-800 cursor-pointer truncate" title={activeDocumentData?.document.name}>
                    {activeDocumentData?.document.name}
                </label>
            </div>
            <p className="text-sm text-gray-500 mt-1">{t('batchEditDocPage.fileNumLabel')} {currentFileIndex + 1} / {editableData.length}</p>
          </div>
          <button onClick={handleNextFile} disabled={currentFileIndex === editableData.length - 1} className="p-2 disabled:opacity-50"><ChevronRightIcon className="h-6 w-6" /></button>
        </div>
    );
  };
  
  const FileView: React.FC = () => {
    if (!activeDocumentData) {
       return (
           <div className="bg-white p-6 rounded-xl border-2 border-dashed border-gray-200 text-center min-h-[300px] flex flex-col justify-center items-center">
               <FileIcon className="h-12 w-12 text-gray-300 mb-4" />
               <h2 className="text-xl font-semibold text-gray-700">{t('batchEditDocPage.noDocSelected')}</h2>
           </div>
       );
    }
    const { scannedData, document } = activeDocumentData;
    return (
       <ScannedDataForm
            data={scannedData}
            onDataChange={(itemId, field, newValue, lineItemId) => handleDataChange(document.name, itemId, field, newValue, lineItemId)}
            t={t}
       />
    );
  };
  
  return (
    <>
      <ConfirmationModal
        isOpen={isSaveModalOpen}
        onClose={() => setIsSaveModalOpen(false)}
        onConfirm={handleSave}
        title={t('editDocPage.saveModal.title')}
        message={
            <div>
                <p>{t('editDocPage.saveModal.message')}</p>
                <p className="mt-2 text-sm text-gray-500">{t('editDocPage.saveModal.message2')}</p>
            </div>
        }
        t={t}
      />
      <div className="w-full h-full bg-[#F2F2F7] flex flex-col font-sans">
        <Header
          title={getPageTitle()}
          onBack={onBack}
          user={user}
          onLogout={onLogout}
          t={t}
        />
        
        <main className="flex-1 flex flex-col p-4 overflow-y-auto no-scrollbar">
            <div className="space-y-4">
              <FileNavigator />
              <FileView />
            </div>
        </main>
         {/* Sticky Footer */}
        <footer className="p-4 bg-white border-t border-gray-200 flex-shrink-0">
            <button 
                onClick={() => setIsSaveModalOpen(true)} 
                className="w-full bg-black text-white font-semibold py-3 px-4 rounded-lg hover:bg-gray-800 transition-colors text-base disabled:bg-gray-400 disabled:cursor-not-allowed"
                disabled={selectedFileIndexes.size === 0}
            >
                {t('saveSelected', { count: selectedFileIndexes.size })}
            </button>
        </footer>
      </div>
    </>
  );
};

export default EditDocumentPage;
