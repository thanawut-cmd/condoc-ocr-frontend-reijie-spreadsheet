



import React, { useState, useEffect, useMemo } from 'react';
import { DownloadIcon } from '../icons/DownloadIcon';
import { TrashIcon } from '../icons/TrashIcon';
import OcrModal from '../modals/OcrModal';
import { SearchIcon } from '../icons/SearchIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { Workspace, Project, Document, Template, User, EnrichedDocument } from '../../App';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import { ChevronRightIcon } from '../icons/ChevronRightIcon';

// --- Reusable Components (defined inside for simplicity) ---

// Confirmation Modal Component
interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmButtonText = 'ยืนยัน',
  cancelButtonText = 'ยกเลิก',
}) => {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50" onClick={onClose}>
      <div className="relative bg-white p-6 rounded-2xl border border-gray-200 shadow-lg flex flex-col w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-4">
            <h2 className="text-3xl font-bold text-gray-900">{title}</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors">
                <CloseIcon />
            </button>
        </div>
        <p className="text-base text-gray-600 mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="bg-white text-gray-800 font-semibold py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-100 text-base"
          >
            {cancelButtonText}
          </button>
          <button
            onClick={onConfirm}
            className="bg-red-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-red-700 text-base"
          >
            {confirmButtonText}
          </button>
        </div>
      </div>
    </div>
  );
};

// Pagination Component
const Pagination: React.FC<{
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    totalItems: number;
    itemsPerPage: number;
    t: (key: string, vars?: Record<string, string | number>) => string;
}> = ({ currentPage, totalPages, onPageChange, totalItems, itemsPerPage, t }) => {
    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);
    const itemsOnThisPage = endItem - startItem + 1;

    return (
        <div className="flex items-center justify-between p-4 bg-white border-t border-gray-200">
            <div className="text-base text-gray-600">
                {t('projectsPage.showing', { start: startItem, end: endItem, count: itemsOnThisPage, total: totalItems })}
            </div>
            <div className="flex items-center gap-2">
                <button 
                    onClick={() => onPageChange(Math.max(1, currentPage - 1))} 
                    disabled={currentPage === 1} 
                    className="p-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    aria-label={t('projectsPage.prevPage')}
                >
                    <ChevronLeftIcon className="h-5 w-5" />
                </button>
                <span className="text-base font-semibold text-gray-800 tabular-nums px-2">
                    {t('projectsPage.page')} {currentPage} {t('of')} {totalPages}
                </span>
                <button 
                    onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))} 
                    disabled={currentPage === totalPages} 
                    className="p-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    aria-label={t('projectsPage.nextPage')}
                >
                    <ChevronRightIcon className="h-5 w-5" />
                </button>
            </div>
        </div>
    );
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

const downloadDocumentCSV = (doc: Document) => {
  console.log('Document for CSV export:', doc);
  console.log('Document scannedData:', doc.scannedData);
  console.log('All document properties:', Object.keys(doc));
  
  let csvContent = "";
  const allData: any[] = [];
  
  // Check if document has scanned data
  if (doc.scannedData && doc.scannedData.length > 0) {
    doc.scannedData.forEach((item, itemIndex) => {
      const { id, lineItems, ...mainData } = item;
      
      // Add main document data with all fields
      const row = {
        'เอกสาร': doc.name,
        'รายการที่': itemIndex + 1,
        ...mainData
      };
      allData.push(row);
      
      // Add line items if they exist
      if (lineItems && lineItems.length > 0) {
        lineItems.forEach((lineItem, lineIndex) => {
          const { id: lineId, ...lineData } = lineItem;
          const lineRow = {
            'เอกสาร': doc.name,
            'รายการที่': `${itemIndex + 1}.${lineIndex + 1}`,
            ...lineData
          };
          allData.push(lineRow);
        });
      }
    });
  } else {
    // If no OCR data available, show what data is actually available
    const availableData = {
      'Document Name': doc.name,
      'Upload Date': doc.createdAt || doc.scanDate || '',
      'Uploader': doc.uploader?.name || '',
      'Template': doc.template || '',
      'File Size': doc.size || '',
      'Status': 'No OCR data processed yet'
    };
    
    // Add any other document properties that might contain data
    Object.keys(doc).forEach(key => {
      if (key !== 'name' && key !== 'scannedData' && doc[key] && typeof doc[key] !== 'object') {
        availableData[key] = doc[key];
      }
    });
    
    allData.push(availableData);
  }
  
  if (allData.length > 0) {
    // Create CSV headers
    const headers = Object.keys(allData[0]);
    csvContent = headers.join(',') + '\n';
    
    // Add data rows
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
    csvContent = "ไม่มีข้อมูลสำหรับดาวน์โหลด\n";
  }
  
  // Download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  
  const cleanFilename = doc.name.includes('.') ? doc.name.split('.').slice(0, -1).join('.') : doc.name;
  link.download = `${cleanFilename}_data.csv`;
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

interface ProjectsPageProps {
    workspace: Workspace;
    project: Project;
    updateWorkspaces: (updater: (prev: Workspace[]) => Workspace[]) => void;
    user: User;
    showToast: (message: string) => void;
    newlySavedDocNames: string[] | null;
    onDocumentSaved: (doc: Document) => void;
    onNavigateToEdit: (doc: EnrichedDocument) => void;
    t: (key: string, vars?: Record<string, string | number>) => string;
}

const ActionButton: React.FC<{ icon: React.ReactNode; label: string; onClick: (e: React.MouseEvent) => void; }> = ({ icon, label, onClick }) => (
  <button onClick={onClick} title={label} className="p-2 text-gray-400 rounded-md hover:bg-gray-200 hover:text-gray-700 transition-colors">
      {icon}
  </button>
);

const ProjectsPage: React.FC<ProjectsPageProps> = ({ workspace, project, updateWorkspaces, user, showToast, newlySavedDocNames, onDocumentSaved, onNavigateToEdit, t }) => {
    const [isOcrModalOpen, setIsOcrModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    
    const [deleteDocTarget, setDeleteDocTarget] = useState<Document | null>(null);
    const [newDocNames, setNewDocNames] = useState<string[]>([]);
    const [documentsTaggedAsNew, setDocumentsTaggedAsNew] = useState<string[]>([]);
    
    // --- Pagination State ---
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;
    
     useEffect(() => {
        if (newlySavedDocNames) {
            setNewDocNames(newlySavedDocNames);
            setDocumentsTaggedAsNew(prev => {
                const newSet = new Set([...prev, ...newlySavedDocNames]);
                return Array.from(newSet);
            });
            // Scroll to the first new element after a short delay to ensure it's rendered.
            setTimeout(() => {
                if (newlySavedDocNames.length > 0) {
                    const safeId = CSS.escape(newlySavedDocNames[0]);
                    const element = document.getElementById(`doc-${safeId}`);
                    if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }
            }, 100);
        }
    }, [newlySavedDocNames]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm]);

    const filteredItems = useMemo(() => {
        if (!project) return [] as Document[];
        const lowercasedFilter = searchTerm.toLowerCase();
    
        const allDocuments: Document[] = [];
        const collectDocuments = (items: (Template | Document)[]) => {
            for (const item of items) {
                if (item.type === 'document' && item.status !== 'trashed') {
                    allDocuments.push(item);
                } else if (item.type === 'template') {
                    collectDocuments(item.documents);
                }
            }
        };
    
        collectDocuments(project.items);
    
        return allDocuments.filter(doc => doc.name.toLowerCase().includes(lowercasedFilter));
    }, [project, searchTerm]);
    
    const totalPages = Math.ceil(filteredItems.length / ITEMS_PER_PAGE);
    const paginatedItems = useMemo(() => {
        return filteredItems.slice(
            (currentPage - 1) * ITEMS_PER_PAGE,
            currentPage * ITEMS_PER_PAGE
        );
    }, [filteredItems, currentPage]);


    const updateProjectItems = (updater: (prevItems: (Template | Document)[]) => (Template | Document)[]) => {
        if (!project) return;
        const newItems = updater(project.items);
        const updatedProject = { ...project, items: newItems };
        
        updateWorkspaces(prev => prev.map(ws => {
            if (ws.id !== workspace.id) return ws;
            const newProjects = ws.projects.map(p => p.id === project.id ? updatedProject : p);
            return { ...ws, projects: newProjects };
        }));
    };

    const handleDelete = (docToDelete: Document) => setDeleteDocTarget(docToDelete);
    
    const deleteDocumentRecursive = (items: (Template | Document)[], docToDelete: Document): (Template | Document)[] => {
         return items
            .filter(item => !(item.type === 'document' && item.name === docToDelete.name))
            .map(item => {
                if (item.type === 'template') {
                    return { ...item, documents: deleteDocumentRecursive(item.documents, docToDelete) as Document[] };
                }
                return item;
            });
    };

    const confirmDeleteDoc = () => {
        if (!deleteDocTarget) return;
        updateProjectItems(prev => deleteDocumentRecursive(prev, deleteDocTarget));
        setDeleteDocTarget(null);
        showToast(t('toasts.docDeleted', { name: deleteDocTarget.name }));
    };
    
    const handleAddDocumentFromModal = (file: File) => {
        const userInitials = user.name.split(' ').map(n => n[0]).join('').toUpperCase();
        const newDocument: Document = { 
            name: file.name, 
            scanDate: formatDate(new Date()),
// FIX: Add missing createdAt property to conform to Document type.
            createdAt: formatDate(new Date()), 
            template: project.name, 
            type: 'document',
            uploader: { name: user.name, initials: userInitials },
            status: 'new',
            pageCount: Math.floor(Math.random() * 20) + 1,
        };
        
        setIsOcrModalOpen(false);
        const enrichedDoc = {
            ...newDocument,
            // FIX: Add missing 'workspaceId' to match the EnrichedDocument type.
            workspaceId: workspace.id,
            workspaceName: workspace.name,
            projectName: project.name,
            projectId: project.id
        };
        onNavigateToEdit(enrichedDoc);
    };
    
    const handleDownload = (doc: Document) => {
        alert(`Starting download for: ${doc.name}`);
        downloadDocumentCSV(doc);
    };
    
    const handleEditDocument = (doc: Document) => {
        const enrichedDoc = {
            ...doc,
            // FIX: Add missing 'workspaceId' to match the EnrichedDocument type.
            workspaceId: workspace.id,
            workspaceName: workspace.name,
            projectName: project.name,
            projectId: project.id
        };
        onNavigateToEdit(enrichedDoc);
    };


    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-4xl font-bold">{t('projectsPage.title')}</h1>
            </div>

            <div className="flex items-center gap-4 mb-6">
                <div className="relative flex-grow">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400"><SearchIcon /></span>
                    <input 
                        type="text" 
                        placeholder={t('searchDocs')}
                        value={searchTerm} 
                        onChange={(e) => setSearchTerm(e.target.value)} 
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 text-base" 
                    />
                </div>
            </div>
            
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider text-sm">
                        <tr>
                            <th className="p-4 font-semibold">{t('projectsPage.docName')}</th>
                            <th className="p-4 font-semibold">{t('uploader')}</th>
                            <th className="p-4 font-semibold">{t('projectsPage.scanDate')}</th>
                            <th className="p-4 font-semibold text-right">{t('actions')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {paginatedItems.length === 0 ? (
                            <tr><td colSpan={4} className="text-center py-12 text-gray-500"><h3 className="text-xl font-semibold">{t('projectsPage.noDocsFound')}</h3><p className="text-base">{t('projectsPage.tryDifferentSearch')}</p></td></tr>
                        ) : ( 
                            paginatedItems.map(doc => {
                                const isNew = newDocNames.includes(doc.name);
                                const hasTag = documentsTaggedAsNew.includes(doc.name);
                                return (
                                    <tr 
                                        key={doc.name} 
                                        id={`doc-${doc.name}`} 
                                        onClick={() => handleEditDocument(doc)}
                                        className={`group transition-colors hover:bg-gray-50 cursor-pointer ${isNew ? 'highlight-new' : ''}`}
                                        onAnimationEnd={() => setNewDocNames(prev => prev.filter(n => n !== doc.name))}
                                    >
                                        <td className="p-4 text-gray-800 font-medium whitespace-nowrap text-base">
                                            <div className="flex items-center gap-3">
                                                <span>{doc.name}</span>
                                                {hasTag && <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded-full">{t('new')}</span>}
                                            </div>
                                        </td>
                                        <td className="p-4 whitespace-nowrap text-base">
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-xs font-bold text-gray-600 flex-shrink-0" title={doc.uploader.name}>
                                                    {doc.uploader.initials}
                                                </div>
                                                <span className="text-base font-medium text-gray-800 truncate">{doc.uploader.name}</span>
                                            </div>
                                        </td>
                                        <td className="p-4 text-gray-600 whitespace-nowrap text-base">{doc.scanDate}</td>
                                        <td className="p-4 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                {!localStorage.getItem('externalToken') && <ActionButton icon={<DownloadIcon />} label="Download" onClick={(e) => { e.stopPropagation(); handleDownload(doc); }} />}
                                                <ActionButton icon={<TrashIcon />} label="Delete" onClick={(e) => { e.stopPropagation(); handleDelete(doc); }} />
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })
                        )}
                    </tbody>
                </table>
                {totalPages > 0 && (
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={setCurrentPage}
                        totalItems={filteredItems.length}
                        itemsPerPage={ITEMS_PER_PAGE}
                        t={t}
                    />
                )}
            </div>

            <OcrModal 
                isOpen={isOcrModalOpen} 
                onClose={() => setIsOcrModalOpen(false)} 
                onAddDocument={handleAddDocumentFromModal}
                t={t}
            />
            <ConfirmationModal 
                isOpen={!!deleteDocTarget} 
                onClose={() => setDeleteDocTarget(null)} 
                onConfirm={confirmDeleteDoc} 
                title={t('modals.deleteDoc.title')}
                message={t('modals.deleteDoc.message', { name: deleteDocTarget?.name || '' })}
                confirmButtonText={t('delete')}
                cancelButtonText={t('cancel')}
            />
        </div>
    );
};

export default ProjectsPage;