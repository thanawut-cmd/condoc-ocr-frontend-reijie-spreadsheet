







import React, { useState, useEffect, useMemo, useRef } from 'react';
import { EditIcon } from '../icons/EditIcon';
import { DownloadIcon } from '../icons/DownloadIcon';
import { TrashIcon } from '../icons/TrashIcon';
import EditDocumentPage from './EditDocumentPage';
import { SearchIcon } from '../icons/SearchIcon';
import { FolderIcon } from '../icons/FolderIcon';
import { DocumentIcon } from '../icons/DocumentIcon';
import { ChevronDownIcon } from '../icons/ChevronDownIcon';
import { ChevronUpIcon } from '../icons/ChevronUpIcon';
import OcrModal from '../modals/OcrModal';
import { CloseIcon } from '../icons/CloseIcon';
import { ProjectIcon } from '../icons/ProjectIcon';
import { GridViewIcon } from '../icons/GridViewIcon';
import { ListViewIcon } from '../icons/ListViewIcon';
import { FileIcon } from '../icons/FileIcon';
import { PlusIcon } from '../icons/PlusIcon';
// FIX: Import EnrichedDocument to resolve type mismatch when navigating to the edit page.
// FIX: Import User to provide the user prop to EditDocumentPage.
import { EnrichedDocument, User } from '../../App';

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
  confirmButtonText = 'ลบ',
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

// Move to Project Modal
interface ProjectForMove {
    id: string;
    name: string;
    itemCount: number;
}
interface MoveToProjectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (projectId: string) => void;
    projects: ProjectForMove[];
}
const MoveToProjectModal: React.FC<MoveToProjectModalProps> = ({ isOpen, onClose, onConfirm, projects }) => {
    const [selectedProjectId, setSelectedProjectId] = useState<string>('');

    useEffect(() => {
        if (!isOpen) {
            setSelectedProjectId('');
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleConfirm = () => {
        if (selectedProjectId) {
            onConfirm(selectedProjectId);
        }
    };

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
            <div className="relative bg-white p-6 rounded-2xl border w-full max-w-md mx-4 flex flex-col" onClick={(e) => e.stopPropagation()}>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">ย้ายรายการไปยังโปรเจค</h2>
                <p className="text-base text-gray-600 mb-4">เลือกโปรเจคปลายทางสำหรับรายการที่เลือก</p>
                <div className="my-4 max-h-80 overflow-y-auto space-y-2 pr-2 -mr-2 no-scrollbar">
                    {projects.length > 0 ? (
                        projects.map(p => (
                            <button
                                key={p.id}
                                onClick={() => setSelectedProjectId(p.id)}
                                className={`w-full flex items-center gap-4 p-3 rounded-lg border-2 transition-colors text-left ${selectedProjectId === p.id ? 'bg-yellow-50 border-yellow-400 ring-2 ring-yellow-200' : 'bg-white border-gray-200 hover:bg-gray-50'}`}
                            >
                                <div className="p-2 bg-gray-100 rounded-lg">
                                    <ProjectIcon className="h-5 w-5 text-gray-500" />
                                </div>
                                <div>
                                    <p className="font-semibold text-base text-gray-800">{p.name}</p>
                                    <p className="text-sm text-gray-500">{p.itemCount} รายการ</p>
                                </div>
                            </button>
                        ))
                    ) : (
                        <p className="text-center text-base text-gray-500 bg-gray-100 p-4 rounded-lg">ไม่มีโปรเจคให้เลือก</p>
                    )}
                </div>
                <div className="flex justify-end gap-3 mt-auto pt-4 border-t border-gray-200 -mx-6 px-6 -mb-6 pb-6">
                    <button onClick={onClose} className="bg-white text-gray-800 font-semibold py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-100 text-base">ยกเลิก</button>
                    <button onClick={handleConfirm} disabled={!selectedProjectId} className="bg-yellow-400 text-black font-semibold py-2 px-4 rounded-lg hover:bg-yellow-500 disabled:bg-gray-300 disabled:cursor-not-allowed text-base">ย้ายรายการ</button>
                </div>
            </div>
        </div>
    );
};


// --- Data Structures ---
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
  // FIX: Added status and deletedAt to match the main Document type definition in App.tsx
  status: 'new' | 'saved' | 'trashed';
  // FIX: Added missing pageCount property to align with the main Document type definition.
  pageCount: number;
  deletedAt?: string;
}

interface DocumentSet {
  id: string;
  name: string;
  type: 'set';
  documents: Document[];
}

type DocumentOrSet = Document | DocumentSet;

interface Project { // For reading project data
    id: string;
    name: string;
    items: DocumentOrSet[];
}

const mockUploader: Uploader = { name: 'Bam Nattira', initials: 'BN' };

// FIX: Add mockUser to pass to EditDocumentPage, which requires a user prop.
const mockUser: User = { name: 'Nattira Bam', avatarUrl: '' };

// Helper to format date and time as DD/MM/YYYY - HH:mm
const formatDate = (date: Date): string => {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} - ${hours}:${minutes}`;
};


const initialDocuments: DocumentOrSet[] = [
    { id: 'set_1', name: 'ชุดเอกสาร 01', type: 'set', documents: [
        // FIX: Added missing 'createdAt' property to match the Document interface.
        { name: 'ใบกำกับภาษี_ค่าเช่าสำนักงาน.pdf', scanDate: '01/08/2024 - 10:30', createdAt: '01/08/2024 - 10:30', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 2 },
        // FIX: Added missing 'createdAt' property to match the Document interface.
        { name: 'ใบเสนอราคา_ติดตั้งแอร์.pdf', scanDate: '31/07/2024 - 15:00', createdAt: '31/07/2024 - 15:00', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 1 },
    ]},
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'ใบกำกับภาษี_ร้านวัสดุ.pdf', scanDate: '05/08/2024 - 09:15', createdAt: '05/08/2024 - 09:15', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 1 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'ใบเสนอราคา_ออกแบบโลโก้.docx', scanDate: '04/08/2024 - 11:45', createdAt: '04/08/2024 - 11:45', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 3 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'งบดุล_ไตรมาส2-2024.xlsx', scanDate: '02/08/2024 - 16:20', createdAt: '02/08/2024 - 16:20', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 5 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'ใบกำกับภาษี_ABC.pdf', scanDate: '30/07/2024 - 14:05', createdAt: '30/07/2024 - 14:05', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 1 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'งบดุลบริษัท_2023.xlsx', scanDate: '29/07/2024 - 10:00', createdAt: '29/07/2024 - 10:00', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 12 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'ใบเสนอราคา_XYZ.docx', scanDate: '28/07/2024 - 13:30', createdAt: '28/07/2024 - 13:30', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 2 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'ใบกำกับภาษี_TIV-2024-105.pdf', scanDate: '27/07/2024 - 17:00', createdAt: '27/07/2024 - 17:00', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 1 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'ใบเสนอราคา_จัดซื้ออุปกรณ์.pdf', scanDate: '26/07/2024 - 09:50', createdAt: '26/07/2024 - 09:50', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 4 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'งบดุล_สิ้นปี2023_ฉบับแก้ไข.xlsx', scanDate: '25/07/2024 - 11:10', createdAt: '25/07/2024 - 11:10', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 15 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'ใบกำกับภาษี_ค่าบริการอินเทอร์เน็ต.pdf', scanDate: '24/07/2024 - 18:00', createdAt: '24/07/2024 - 18:00', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 1 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'ใบเสนอราคา_ทำความสะอาด.docx', scanDate: '23/07/2024 - 12:25', createdAt: '23/07/2024 - 12:25', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 1 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'ใบกำกับภาษี_ค่าซอฟต์แวร์.pdf', scanDate: '22/07/2024 - 10:45', createdAt: '22/07/2024 - 10:45', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 1 },
    // FIX: Added missing 'createdAt' property to match the Document interface.
    { name: 'งบดุล_ครึ่งปี2024.xlsx', scanDate: '20/07/2024 - 14:55', createdAt: '20/07/2024 - 14:55', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 8 },
];

const LOCAL_STORAGE_KEY = 'allDocumentsItems';

// --- Mock Project Data (as fallback) ---
const mockProjectDocumentsForMoveModal: Document[] = [
  { name: 'ใบเสนอราคา_โครงการอัลฟ่า_Rev1.pdf', scanDate: '30/07/2024 - 11:00', createdAt: '30/07/2024 - 11:00', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 3 },
  { name: 'ใบกำกับภาษี_INV-2024-07-001.pdf', scanDate: '29/07/2024 - 14:20', createdAt: '29/07/2024 - 14:20', template: 'ใบเสนอราคา', type: 'document', uploader: mockUploader, status: 'saved', pageCount: 1 },
];
const mockProjectsForMoveModal: Project[] = [
    { id: 'proj_1', name: 'โครงการปรับปรุงสำนักงานใหญ่', items: mockProjectDocumentsForMoveModal },
    { id: 'proj_2', name: 'จัดซื้อคอมพิวเตอร์ Q3 2024', items: []},
    { id: 'proj_3', name: 'เอกสารการเงินสิ้นปี', items: [] },
];

interface DocumentsPageProps {
  onNavigate: (page: 'home' | 'documents' | 'template' | 'projects') => void;
  setIsProcessingOCR: (isProcessing: boolean) => void;
  // FIX: Add 't' prop for translations, required by child components.
  t: (key: string, vars?: Record<string, string | number>) => string;
  // FIX: Add onLogout prop to pass down to child components.
  onLogout: () => void;
}

const downloadBlankCSV = (filename: string) => {
  const csvContent = ""; // A blank CSV is just an empty file.
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  
  const cleanFilename = filename.includes('.') ? filename.split('.').slice(0, -1).join('.') : filename;
  link.download = `${cleanFilename}.csv`;
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const getNextSetName = (items: DocumentOrSet[], baseName: string): string => {
    const existingSets = items.filter(
        item => item.type === 'set' && item.name.startsWith(baseName)
    );
    
    let maxNum = 0;
    existingSets.forEach(item => {
        if(item.type === 'set') {
            const match = item.name.match(/\s(\d+)$/);
            if (match) {
                const num = parseInt(match[1], 10);
                if (num > maxNum) {
                    maxNum = num;
                }
            }
        }
    });

    const nextNum = maxNum + 1;
    return `${baseName} ${nextNum.toString().padStart(2, '0')}`;
};

const TemplateBadge: React.FC<{ template: string }> = ({ template }) => {
    const colorMap: Record<string, string> = {
        'ใบเสนอราคา': 'bg-sky-100 text-sky-700',
        'ใบกำกับภาษี': 'bg-emerald-100 text-emerald-700',
        'เอกสารงบดุล': 'bg-indigo-100 text-indigo-700',
    };
    const className = colorMap[template] || 'bg-gray-100 text-gray-700';
    return <span className={`inline-block px-2.5 py-0.5 rounded-full text-sm font-medium ${className}`}>{template}</span>;
};

const ActionButton: React.FC<{ icon: React.ReactNode; label: string; onClick: (e: React.MouseEvent) => void; }> = ({ icon, label, onClick }) => (
  <button onClick={onClick} title={label} className="p-2 text-gray-400 rounded-md hover:bg-gray-200 hover:text-gray-700 transition-colors">
      {icon}
  </button>
);

const DocumentsPage: React.FC<DocumentsPageProps> = ({ onNavigate, setIsProcessingOCR, t, onLogout }) => {
    const [items, setItems] = useState<DocumentOrSet[]>([]);
    // FIX: Change state to hold EnrichedDocument to satisfy EditDocumentPage's prop requirements.
    const [editingDocument, setEditingDocument] = useState<EnrichedDocument | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedSets, setExpandedSets] = useState<string[]>([]);
    const [inlineEditingSet, setInlineEditingSet] = useState<{ id: string, tempName: string } | null>(null);
    const draggedItem = useRef<{ doc: Document; sourceSetId: string | null } | null>(null);
    const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const [isOcrModalOpen, setIsOcrModalOpen] = useState(false);
    const [deleteSetTarget, setDeleteSetTarget] = useState<DocumentSet | null>(null);
    const [deleteDocTarget, setDeleteDocTarget] = useState<Document | null>(null);

    // New states for type filter and batch selection
    const [filterType, setFilterType] = useState<'all' | 'set' | 'document'>('all');
    const [isTypeFilterOpen, setIsTypeFilterOpen] = useState(false);
    const typeFilterRef = useRef<HTMLDivElement>(null);
    const [isBatchSelectMode, setIsBatchSelectMode] = useState(false);
    const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
    const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
    const [projectsForMoving, setProjectsForMoving] = useState<ProjectForMove[]>([]);
    const [isDeleteSelectedModalOpen, setIsDeleteSelectedModalOpen] = useState(false);
    const [view, setView] = useState<'list' | 'grid'>('list');


    useEffect(() => {
        try {
            const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (saved) {
                setItems(JSON.parse(saved));
            } else {
                setItems(initialDocuments); // Initialize with flat list
            }
        } catch (e) {
            console.error("Error loading data from localStorage", e);
            setItems(initialDocuments);
        }
    }, []);

    useEffect(() => {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
    }, [items]);
    
    useEffect(() => {
        if (inlineEditingSet && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [inlineEditingSet?.id]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
          if (typeFilterRef.current && !typeFilterRef.current.contains(event.target as Node)) {
            setIsTypeFilterOpen(false);
          }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
          document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const filteredItems = useMemo(() => {
        const lowercasedFilter = searchTerm.toLowerCase();

        const filterRecursively = (currentItems: DocumentOrSet[]): DocumentOrSet[] => {
            if (!searchTerm) return currentItems;

            return currentItems.map(item => {
                if (item.type === 'document') {
                    const nameMatch = item.name.toLowerCase().includes(lowercasedFilter);
                    return nameMatch ? item : null;
                }
                if (item.type === 'set') {
                    const matchingDocs = filterRecursively(item.documents);
                    const setNameMatches = item.name.toLowerCase().includes(lowercasedFilter);
                    if (matchingDocs.length > 0 || setNameMatches) {
                        return { ...item, documents: matchingDocs as Document[] };
                    }
                    return null;
                }
                return null;
            }).filter((i): i is DocumentOrSet => i !== null);
        };

        let results = filterRecursively(items);

        if (filterType === 'set') {
            results = results.filter(item => item.type === 'set');
        } else if (filterType === 'document') {
            const documents: Document[] = [];
            const collectDocuments = (list: DocumentOrSet[]) => {
                for (const item of list) {
                    if (item.type === 'document') {
                        documents.push(item);
                    } else if (item.type === 'set') {
                        collectDocuments(item.documents);
                    }
                }
            };
            collectDocuments(results);
            return documents;
        }

        return results;
    }, [items, searchTerm, filterType]);

// FIX: Enrich the document with placeholder data to satisfy the EnrichedDocument type required by EditDocumentPage.
    const handleEdit = (doc: Document) => {
        const enrichedDoc: EnrichedDocument = {
            ...doc,
            workspaceId: "N/A", // This page has no workspace context
            workspaceName: "N/A",
            projectId: "N/A", // This page has no project context
            projectName: doc.template, // Use template as a fallback for project name
        };
        setEditingDocument(enrichedDoc);
    };
    const handleDownload = (doc: Document) => {
        downloadBlankCSV(doc.name);
    };

    const deleteDocumentRecursive = (docToDelete: Document, currentItems: DocumentOrSet[]): DocumentOrSet[] => {
        return currentItems
            .filter(item => !(item.type === 'document' && item.name === docToDelete.name))
            .map(item => {
                if (item.type === 'set') {
                    return { ...item, documents: deleteDocumentRecursive(docToDelete, item.documents) as Document[] };
                }
                return item;
            });
    };

    const handleDelete = (docToDelete: Document) => {
        setDeleteDocTarget(docToDelete);
    };

    const confirmDeleteDoc = () => {
        if (!deleteDocTarget) return;
        setItems(prev => deleteDocumentRecursive(deleteDocTarget, prev));
        setDeleteDocTarget(null);
    };
    
    const handleDeleteSet = (set: DocumentSet) => setDeleteSetTarget(set);

    const confirmDeleteSet = () => {
        if (!deleteSetTarget) return;
        setItems(prev => prev.filter(item => !(item.type === 'set' && item.id === deleteSetTarget.id)));
        setDeleteSetTarget(null);
    };
    
    const handleAddSet = () => {
        const newSetName = getNextSetName(items, 'ชุดเอกสาร');
        const newSet: DocumentSet = {
            id: `set_${Date.now()}`,
            name: newSetName,
            type: 'set',
            documents: []
        };
        setItems(prev => [newSet, ...prev]);
    };
    
    const handleToggleSet = (setId: string) => {
        setExpandedSets(prev => prev.includes(setId) ? prev.filter(id => id !== setId) : [...prev, setId]);
    };

    const handleStartEditSet = (set: DocumentSet) => {
        setInlineEditingSet({ id: set.id, tempName: set.name });
    };

    const handleSaveSetName = () => {
        if (!inlineEditingSet) return;
        const { id, tempName } = inlineEditingSet;
        const trimmedName = tempName.trim();

        if (trimmedName) {
            setItems(prevItems => prevItems.map(item =>
                (item.type === 'set' && item.id === id) ? { ...item, name: trimmedName } : item
            ));
        }
        setInlineEditingSet(null);
    };

    const handleSetNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleSaveSetName();
        else if (e.key === 'Escape') setInlineEditingSet(null);
    };
    
    const handleDragStart = (e: React.DragEvent, doc: Document) => {
        if (isBatchSelectMode) {
            e.preventDefault();
            return;
        }
        // Find the sourceSetId of the dragged document
        let sourceId: string | null = null;
        const findParent = (list: DocumentOrSet[], parentId: string | null): boolean => {
            for (const item of list) {
                if (item.type === 'document' && item.name === doc.name) {
                    sourceId = parentId;
                    return true;
                }
                if (item.type === 'set' && findParent(item.documents, item.id)) {
                    return true;
                }
            }
            return false;
        };
        findParent(items, null);
        
        setIsDragging(true);
        draggedItem.current = { doc, sourceSetId: sourceId };
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', doc.name); // Necessary for Firefox to enable drag
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    const handleDrop = (targetSetId: string | null) => {
        if (!draggedItem.current) return;
        
        const { doc, sourceSetId } = draggedItem.current;
        
        if (sourceSetId === targetSetId) {
            setDragOverTarget(null);
            return;
        }

        setItems(prevItems => {
            let newItems = [...prevItems];
            // Remove from source
            if (sourceSetId === null) {
                newItems = newItems.filter(item => !(item.type === 'document' && item.name === doc.name));
            } else {
                newItems = newItems.map(item => {
                    if (item.type === 'set' && item.id === sourceSetId) {
                        return { ...item, documents: item.documents.filter(d => d.name !== doc.name) };
                    }
                    return item;
                });
            }
            
            // Add to target
            if (targetSetId === null) {
                // Dropping on the main area (only for list view)
                newItems.unshift(doc);
            } else {
                // Dropping on a set
                newItems = newItems.map(item => {
                    if (item.type === 'set' && item.id === targetSetId) {
                        return { ...item, documents: [doc, ...item.documents] };
                    }
                    return item;
                });
            }
            return newItems;
        });

        draggedItem.current = null;
        setDragOverTarget(null);
        setIsDragging(false);
    };

    // Fix: OcrModal's onAddDocument prop expects a function that takes only one argument (file).
    // The original `handleAddDocumentFromModal` expected a `documentType` as well, causing a type mismatch.
    // Since there is no project context on this page to determine the template, we use a default value.
    const handleAddDocumentFromModal = (file: File) => {
        const newDocument: Document = {
            name: file.name,
            scanDate: formatDate(new Date()),
// FIX: Add createdAt to Document to match type definition.
            createdAt: formatDate(new Date()),
            template: 'ใบเสนอราคา',
            type: 'document',
            uploader: mockUploader,
            status: 'new',
            pageCount: Math.floor(Math.random() * 20) + 1,
        };
        setItems(prevItems => [newDocument, ...prevItems]);
        setIsOcrModalOpen(false);
    };
    
    // --- Batch Selection Handlers ---
    const toggleBatchSelect = () => {
        setIsBatchSelectMode(!isBatchSelectMode);
        setSelectedItems(new Set());
    };
    
    const handleItemSelect = (itemId: string) => {
        setSelectedItems(prev => {
            const newSet = new Set(prev);
            if (newSet.has(itemId)) newSet.delete(itemId);
            else newSet.add(itemId);
            return newSet;
        });
    };

    const handleOpenMoveModal = () => {
        try {
            const savedProjects = localStorage.getItem('documentProjectsState');
            let projectsToDisplay: Project[];
            if (savedProjects) {
                projectsToDisplay = JSON.parse(savedProjects);
            } else {
                projectsToDisplay = mockProjectsForMoveModal;
                localStorage.setItem('documentProjectsState', JSON.stringify(mockProjectsForMoveModal));
            }
            setProjectsForMoving(projectsToDisplay.map(p => ({
                id: p.id,
                name: p.name,
                itemCount: p.items.length
            })));
        } catch (e) { console.error("Failed to load projects for moving", e); }
        setIsMoveModalOpen(true);
    };

    const handleConfirmMove = (targetProjectId: string) => {
        let currentAllDocs: DocumentOrSet[] = JSON.parse(JSON.stringify(items));
        const itemsToMove: DocumentOrSet[] = [];

        function extractItems(list: DocumentOrSet[]): DocumentOrSet[] {
            return list.filter(item => {
                const itemId = item.type === 'set' ? item.id : item.name;
                if (selectedItems.has(itemId)) {
                    itemsToMove.push(item);
                    return false; // Remove from list
                }
                if (item.type === 'set') {
                    item.documents = extractItems(item.documents) as Document[];
                }
                return true; // Keep in list
            });
        }
        const remainingAllDocs = extractItems(currentAllDocs);
        
        try {
            const savedProjects = localStorage.getItem('documentProjectsState');
            if (savedProjects) {
                let parsedProjects: Project[] = JSON.parse(savedProjects);
                parsedProjects = parsedProjects.map(p => {
                    if (p.id === targetProjectId) {
                        return { ...p, items: [...itemsToMove, ...p.items] };
                    }
                    return p;
                });
                localStorage.setItem('documentProjectsState', JSON.stringify(parsedProjects));
            }
        } catch(e) { console.error("Failed to update projects", e); }

        setItems(remainingAllDocs);
        setIsMoveModalOpen(false);
        setIsBatchSelectMode(false);
        setSelectedItems(new Set());
    };

    const handleConfirmDeleteSelected = () => {
        let currentAllDocs: DocumentOrSet[] = JSON.parse(JSON.stringify(items));
        function removeSelected(list: DocumentOrSet[]): DocumentOrSet[] {
            return list.filter(item => {
                const itemId = item.type === 'set' ? item.id : item.name;
                if (selectedItems.has(itemId)) return false;
                if (item.type === 'set') item.documents = removeSelected(item.documents) as Document[];
                return true;
            });
        }
        const remainingItems = removeSelected(currentAllDocs);
        setItems(remainingItems);
        setIsDeleteSelectedModalOpen(false);
        setIsBatchSelectMode(false);
        setSelectedItems(new Set());
    };
    
    const handleSaveDocument = (updatedDoc: Document) => {
        if (!editingDocument) return;
        
        const recursiveUpdate = (list: DocumentOrSet[]): DocumentOrSet[] => {
            return list.map(item => {
                // The key for a document is its original name before editing
                if (item.type === 'document' && item.name === editingDocument.name) {
                    return updatedDoc;
                }
                if (item.type === 'set') {
                    return { ...item, documents: recursiveUpdate(item.documents) as Document[] };
                }
                return item;
            });
        };
        
        setItems(prev => recursiveUpdate(prev));
        setEditingDocument(null);
    };

    if (editingDocument) {
        // FIX: Added onSetDirty prop to satisfy EditDocumentPage's requirements.
        // This page doesn't need to track dirty state, so a no-op is sufficient.
        // FIX: Pass the 't' prop to EditDocumentPage to resolve the missing property error.
        // FIX: Pass the 'user' prop to EditDocumentPage to resolve the missing property error.
        // FIX: Pass the 'onLogout' prop to satisfy EditDocumentPage's requirements.
        return <EditDocumentPage document={editingDocument} user={mockUser} onBack={() => setEditingDocument(null)} onSave={handleSaveDocument} onSetDirty={() => {}} t={t} onLogout={onLogout} onForceBack={() => setEditingDocument(null)} />;
    }

    const DocumentRow: React.FC<{ doc: Document; isNested: boolean }> = ({ doc, isNested }) => {
        const itemId = doc.name;
        const isSelected = selectedItems.has(itemId);
        const isBeingDragged = isDragging && draggedItem.current?.doc.name === doc.name;

        return (
            <tr 
                className={`transition-colors group ${isNested ? 'bg-white' : 'bg-gray-50/50'} ${isSelected ? 'bg-yellow-100' : (isBeingDragged ? 'opacity-50' : 'hover:bg-gray-100')}`}
                draggable={!isBatchSelectMode}
                onDragStart={(e) => handleDragStart(e, doc)}
                onDragEnd={() => { setIsDragging(false); draggedItem.current = null; }}
            >
                {isBatchSelectMode && (
                    <td className="px-4 py-2 border-b border-gray-200 w-12"><input type="checkbox" checked={isSelected} onChange={() => handleItemSelect(itemId)} className="h-4 w-4 rounded border-gray-300 text-yellow-500 focus:ring-yellow-400" /></td>
                )}
                <td className="px-4 py-2 border-b border-gray-200">
                    <div className="flex items-center gap-3">
                        <FileIcon className="h-5 w-5 text-gray-400 flex-shrink-0" />
                        <div>
                            <p className="font-medium text-base text-gray-800">{doc.name}</p>
                        </div>
                    </div>
                </td>
                <td className="px-4 py-2 border-b border-gray-200"><TemplateBadge template={doc.template} /></td>
                <td className="px-4 py-2 border-b border-gray-200 text-base text-gray-600">{doc.scanDate}</td>
                <td className="px-4 py-2 border-b border-gray-200">
                    <div className="flex items-center gap-2">
                         <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-xs font-bold text-gray-600 flex-shrink-0" title={doc.uploader.name}>
                            {doc.uploader.initials}
                        </div>
                        <span className="text-base font-medium text-gray-800 truncate">{doc.uploader.name}</span>
                    </div>
                </td>
                <td className="px-4 py-2 border-b border-gray-200">
                    <div className={`flex items-center justify-end gap-1 ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                        <ActionButton icon={<EditIcon />} label="แก้ไข" onClick={(e) => { e.stopPropagation(); handleEdit(doc); }} />
                        {!localStorage.getItem('externalToken') && <ActionButton icon={<DownloadIcon />} label="ดาวน์โหลด" onClick={(e) => { e.stopPropagation(); handleDownload(doc); }} />}
                        <ActionButton icon={<TrashIcon />} label="ลบ" onClick={(e) => { e.stopPropagation(); handleDelete(doc); }} />
                    </div>
                </td>
            </tr>
        )
    }

    const SetRow: React.FC<{ docSet: DocumentSet }> = ({ docSet }) => {
        const isExpanded = expandedSets.includes(docSet.id);
        const itemId = docSet.id;
        const isSelected = selectedItems.has(itemId);
        const isDropTarget = dragOverTarget === docSet.id;
        const isInlineEditing = inlineEditingSet?.id === docSet.id;

        return (
             <>
                <tr 
                    className={`transition-colors group ${isSelected ? 'bg-yellow-100' : 'hover:bg-gray-100'} ${isDropTarget ? 'bg-orange-100' : 'bg-gray-50'}`}
                    onDragOver={(e) => { e.preventDefault(); setDragOverTarget(docSet.id); }}
                    onDragLeave={() => setDragOverTarget(null)}
                    onDrop={() => handleDrop(docSet.id)}
                >
                    {isBatchSelectMode && (
                        <td className="px-4 py-2 border-b border-gray-200 w-12"><input type="checkbox" checked={isSelected} onChange={() => handleItemSelect(itemId)} className="h-4 w-4 rounded border-gray-300 text-yellow-500 focus:ring-yellow-400" /></td>
                    )}
                    <td className="px-4 py-2 border-b border-gray-200" colSpan={isBatchSelectMode ? 4 : 5}>
                        <div className="flex items-center gap-3">
                            <button onClick={() => handleToggleSet(docSet.id)} className="p-1 rounded-md hover:bg-gray-200">{isExpanded ? <ChevronUpIcon className="h-4 w-4"/> : <ChevronDownIcon className="h-4 w-4"/>}</button>
                            <FolderIcon />
                             {isInlineEditing ? (
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={inlineEditingSet.tempName}
                                    onChange={(e) => setInlineEditingSet({ ...inlineEditingSet, tempName: e.target.value })}
                                    onBlur={handleSaveSetName}
                                    onKeyDown={handleSetNameKeyDown}
                                    className="font-semibold text-base text-gray-800 p-1 border rounded-md"
                                />
                            ) : (
                                <span className="font-semibold text-base text-gray-800">{docSet.name}</span>
                            )}
                            <span className="text-sm text-gray-500">({t('itemCount', { count: docSet.documents.length })})</span>
                        </div>
                    </td>
                    <td className="px-4 py-2 border-b border-gray-200">
                        <div className={`flex items-center justify-end gap-1 ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                            <ActionButton icon={<EditIcon />} label="เปลี่ยนชื่อ" onClick={() => handleStartEditSet(docSet)} />
                            <ActionButton icon={<TrashIcon />} label="ลบชุดเอกสาร" onClick={() => handleDeleteSet(docSet)} />
                        </div>
                    </td>
                </tr>
                {isExpanded && docSet.documents.map(doc => (
                    <DocumentRow key={doc.name} doc={doc} isNested={true} />
                ))}
            </>
        )
    };

    const GridItem: React.FC<{ item: DocumentOrSet }> = ({ item }) => {
        const itemId = item.type === 'set' ? item.id : item.name;
        const isSelected = selectedItems.has(itemId);

        if (item.type === 'set') {
             return (
                 <div className={`relative group rounded-xl border-2 transition-all duration-200 ${isSelected ? 'bg-yellow-100 border-yellow-300' : 'bg-white border-gray-200 hover:shadow-md hover:-translate-y-1'}`}>
                     <div className="flex flex-col h-full">
                         <div className="p-4 flex-grow">
                             <div className="flex items-center gap-3 mb-2">
                                <FolderIcon />
                                <h3 className="font-bold text-lg text-gray-800 truncate">{item.name}</h3>
                             </div>
                             <p className="text-sm text-gray-500">{t('itemCount', { count: item.documents.length })}</p>
                         </div>
                         <div className="border-t p-2 flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <ActionButton icon={<EditIcon />} label="เปลี่ยนชื่อ" onClick={() => handleStartEditSet(item)} />
                            <ActionButton icon={<TrashIcon />} label="ลบชุดเอกสาร" onClick={() => handleDeleteSet(item)} />
                         </div>
                     </div>
                     {isBatchSelectMode && (
                         <input type="checkbox" checked={isSelected} onChange={() => handleItemSelect(itemId)} className="absolute top-3 right-3 h-5 w-5 rounded border-gray-300 text-yellow-500 focus:ring-yellow-400" />
                     )}
                 </div>
             )
        }
        
        const doc = item;
        return (
            <div className={`relative group rounded-xl border-2 transition-all duration-200 ${isSelected ? 'bg-yellow-100 border-yellow-300' : 'bg-white border-gray-200 hover:shadow-md hover:-translate-y-1'}`}>
                <div className="flex flex-col h-full">
                    <div className="h-24 flex items-center justify-center p-4 bg-gray-50 border-b rounded-t-lg">
                        <FileIcon className="h-10 w-10 text-gray-300" />
                    </div>
                    <div className="p-4 flex-grow flex flex-col">
                        <h3 className="font-bold text-base text-gray-800 truncate" title={doc.name}>{doc.name}</h3>
                        <p className="text-sm text-gray-500 mt-1 flex-grow">{doc.scanDate}</p>
                    </div>
                    <div className="border-t p-2 flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ActionButton icon={<EditIcon />} label="แก้ไข" onClick={(e) => { e.stopPropagation(); handleEdit(doc); }} />
                        {!localStorage.getItem('externalToken') && <ActionButton icon={<DownloadIcon />} label="ดาวน์โหลด" onClick={(e) => { e.stopPropagation(); handleDownload(doc); }} />}
                        <ActionButton icon={<TrashIcon />} label="ลบ" onClick={(e) => { e.stopPropagation(); handleDelete(doc); }} />
                    </div>
                </div>
                {isBatchSelectMode && (
                    <input type="checkbox" checked={isSelected} onChange={() => handleItemSelect(itemId)} className="absolute top-3 right-3 h-5 w-5 rounded border-gray-300 text-yellow-500 focus:ring-yellow-400" />
                )}
            </div>
        );
    }

    // Main component render
    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-4xl font-bold">เอกสารทั้งหมด</h1>
            </div>

            {/* Toolbar */}
            <div className="flex items-center justify-between gap-4 mb-4 bg-white p-3 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-2">
                    { isBatchSelectMode ? (
                        <>
                            <p className="text-base font-semibold text-gray-700">เลือกแล้ว {selectedItems.size} รายการ</p>
                            <div className="h-6 w-px bg-gray-300"></div>
                            <button onClick={handleOpenMoveModal} disabled={selectedItems.size === 0} className="text-base font-medium text-gray-700 hover:text-black disabled:text-gray-400 disabled:cursor-not-allowed">ย้าย</button>
                            <button onClick={() => setIsDeleteSelectedModalOpen(true)} disabled={selectedItems.size === 0} className="text-base font-medium text-red-600 hover:text-red-800 disabled:text-gray-400 disabled:cursor-not-allowed">ลบ</button>
                        </>
                    ) : (
                         <div className="relative flex-grow">
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400"><SearchIcon /></span>
                            <input 
                                type="text" 
                                placeholder="ค้นหาเอกสาร..." 
                                value={searchTerm} 
                                onChange={(e) => setSearchTerm(e.target.value)} 
                                className="w-full md:w-80 pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-400 text-base" 
                            />
                        </div>
                    )}
                </div>
                 <div className="flex items-center gap-4">
                    <button onClick={toggleBatchSelect} className="text-base font-semibold text-gray-700 hover:text-black">{isBatchSelectMode ? 'ยกเลิก' : 'เลือก'}</button>
                    <div className="flex items-center p-1 bg-gray-200 rounded-lg">
                        <button onClick={() => setView('list')} className={`p-1.5 rounded-md transition-colors ${view === 'list' ? 'bg-white shadow-sm' : 'hover:bg-white/50'}`}><ListViewIcon /></button>
                        <button onClick={() => setView('grid')} className={`p-1.5 rounded-md transition-colors ${view === 'grid' ? 'bg-white shadow-sm' : 'hover:bg-white/50'}`}><GridViewIcon /></button>
                    </div>
                    <div className="h-6 w-px bg-gray-300"></div>
                     <button onClick={handleAddSet} className="bg-gray-100 text-gray-800 font-semibold py-2 px-4 rounded-lg hover:bg-gray-200 transition-colors text-base flex items-center gap-2">
                        <FolderIcon />
                        เพิ่มชุดเอกสาร
                    </button>
                    <button onClick={() => setIsOcrModalOpen(true)} className="bg-yellow-400 text-black font-semibold py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors text-base flex items-center gap-2">
                        <PlusIcon />
                        เพิ่มเอกสาร
                    </button>
                 </div>
            </div>

            {/* Content */}
            {view === 'list' ? (
                <div 
                    className={`bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden ${dragOverTarget === null && isDragging ? 'bg-orange-50' : ''}`}
                    onDragOver={handleDragOver}
                    onDragLeave={() => setDragOverTarget(null)}
                    onDrop={() => handleDrop(null)}
                >
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider text-sm">
                            <tr>
                                {isBatchSelectMode && <th className="p-4 font-semibold w-12"></th>}
                                <th className="p-4 font-semibold">ชื่อ</th>
                                <th className="p-4 font-semibold">โปรเจค</th>
                                <th className="p-4 font-semibold">วันที่สแกน</th>
                                <th className="p-4 font-semibold">ผู้อัปโหลด</th>
                                <th className="p-4 font-semibold text-right w-32">การดำเนินการ</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                             {filteredItems.length === 0 ? (
                                <tr><td colSpan={6} className="text-center py-16 text-gray-500"><h3 className="text-xl font-semibold">ไม่พบเอกสาร</h3><p>ลองปรับเกณฑ์การค้นหาของคุณ หรือเพิ่มเอกสารใหม่</p></td></tr>
                            ) : (
                                filteredItems.map(item =>
                                    item.type === 'set' 
                                    ? <SetRow key={item.id} docSet={item} />
                                    : <DocumentRow key={item.name} doc={item} isNested={false} />
                                )
                            )}
                        </tbody>
                    </table>
                </div>
            ) : (
                 <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {filteredItems.length === 0 ? (
                        <div className="col-span-full text-center py-16 bg-white rounded-xl border-2 border-dashed border-gray-300">
                            <h3 className="text-xl font-semibold text-gray-600">ไม่พบเอกสาร</h3>
                            <p className="text-gray-500">ลองปรับเกณฑ์การค้นหาของคุณ</p>
                        </div>
                    ) : (
                        filteredItems.map(item => <GridItem key={item.type === 'set' ? item.id : item.name} item={item} />)
                    )}
                 </div>
            )}


            {/* Modals */}
            <OcrModal 
                isOpen={isOcrModalOpen} 
                onClose={() => setIsOcrModalOpen(false)} 
                onAddDocument={handleAddDocumentFromModal}
                setIsProcessingOCR={setIsProcessingOCR}
                // FIX: Pass the 't' prop to OcrModal to resolve the missing property error.
                t={t}
            />
             <ConfirmationModal 
                isOpen={!!deleteDocTarget} 
                onClose={() => setDeleteDocTarget(null)} 
                onConfirm={confirmDeleteDoc} 
                title="ลบเอกสาร?" 
                message={`คุณแน่ใจหรือไม่ว่าต้องการลบ "${deleteDocTarget?.name}"? การกระทำนี้ไม่สามารถยกเลิกได้`}
            />
            <ConfirmationModal 
                isOpen={!!deleteSetTarget} 
                onClose={() => setDeleteSetTarget(null)} 
                onConfirm={confirmDeleteSet} 
                title="ลบชุดเอกสาร?" 
                message={`คุณแน่ใจหรือไม่ว่าต้องการลบชุดเอกสาร "${deleteSetTarget?.name}"? เอกสารทั้งหมดภายในชุดจะถูกลบด้วย การกระทำนี้ไม่สามารถยกเลิกได้`}
            />
            <MoveToProjectModal
                isOpen={isMoveModalOpen}
                onClose={() => setIsMoveModalOpen(false)}
                onConfirm={handleConfirmMove}
                projects={projectsForMoving}
            />
             <ConfirmationModal 
                isOpen={isDeleteSelectedModalOpen} 
                onClose={() => setIsDeleteSelectedModalOpen(false)} 
                onConfirm={handleConfirmDeleteSelected} 
                title={`ลบ ${selectedItems.size} รายการ?`} 
                message={`คุณแน่ใจหรือไม่ว่าต้องการลบรายการที่เลือกอย่างถาวร? การกระทำนี้ไม่สามารถยกเลิกได้`}
            />
        </div>
    );
};

export default DocumentsPage;