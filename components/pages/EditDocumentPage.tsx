import React, { useState, useEffect, useRef, useMemo, useCallback, memo, useLayoutEffect } from 'react';
import ReactDOM from 'react-dom';
import { MaterialReactTable, type MRT_ColumnDef } from 'material-react-table';
import { PlusIcon } from '../icons/PlusIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { User, Document, EnrichedDocument as AppEnrichedDocument, ScannedDataItem, LineItem } from '../../App';
import EditableProductTable from '../EditableProductTable';
import { GridViewIcon } from '../icons/GridViewIcon';
import TableIcon from '../icons/TableIcon';
import { FileIcon } from '../icons/FileIcon';
import { ChevronRightIcon } from '../icons/ChevronRightIcon';
import MainHeader from '../Header';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import { DownloadIcon } from '../icons/DownloadIcon';
import { EditIcon } from '../icons/EditIcon';
import { apiService } from '../../lib/api';
import AppFooter from '../AppFooter';
import BackTitleSection from '../BackTitleSection';
import FloatingBackButton from '../FloatingBackButton';
import FloatingBackButtonOutside from '../FloatingBackButtonOutside';

type EnrichedDocument = AppEnrichedDocument;

// Responsive Confirmation Component
interface ConfirmAnchorProps {
  anchorEl: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

// Validation Error Modal Component
const ValidationErrorModal: React.FC<{
  open: boolean;
  onClose: () => void;
  missingFields: string[];
}> = ({ open, onClose, missingFields }) => {
  if (!open) return null;

  return ReactDOM.createPortal(
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-auto overflow-hidden transform transition-all">
          {/* Header */}
          <div className="bg-red-50 px-6 py-4 border-b border-red-100">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-red-900">กรุณากรอกข้อมูลให้ครบถ้วน</h3>
            </div>
          </div>

          {/* Content */}
          <div className="px-6 py-5">
            <p className="text-gray-700 mb-4">
              พบฟิลด์ที่จำเป็นต้องกรอกยังไม่ครบ กรุณากรอกข้อมูลในฟิลด์ต่อไปนี้:
            </p>

            {/* Missing Fields List */}
            <div className="bg-gray-50 rounded-lg p-4 mb-5 max-h-64 overflow-y-auto">
              <ul className="space-y-2">
                {missingFields.map((field, index) => (
                  <li key={index} className="flex items-start gap-2 text-gray-800">
                    <span className="text-red-500 font-bold mt-0.5">•</span>
                    <span className="flex-1">{field}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-blue-800">
                <span className="font-semibold">💡 คำแนะนำ:</span> ฟิลด์ที่มีข้อผิดพลาดจะถูกไฮไลต์ด้วยกรอบสีแดง
              </p>
            </div>

            {/* Button */}
            <button
              onClick={onClose}
              className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium text-base flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              เข้าใจแล้ว กลับไปกรอกข้อมูล
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};

const ConfirmAnchor: React.FC<ConfirmAnchorProps> = ({ anchorEl, open, onClose, onConfirm }) => {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Lock scroll when modal is open (including parent window if in iframe)
  useEffect(() => {
    if (open) {
      // Prevent body scroll in current window
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      // If inside iframe, notify parent window to lock scroll
      if (window.self !== window.top) {
        try {
          window.parent.postMessage({ type: 'LOCK_SCROLL' }, '*');
        } catch (e) {
          console.warn('Could not send scroll lock message to parent:', e);
        }
      }

      return () => {
        // Restore scroll when modal closes
        document.body.style.overflow = originalOverflow;

        // If inside iframe, notify parent window to unlock scroll
        if (window.self !== window.top) {
          try {
            window.parent.postMessage({ type: 'UNLOCK_SCROLL' }, '*');
          } catch (e) {
            console.warn('Could not send scroll unlock message to parent:', e);
          }
        }
      };
    }
  }, [open]);

  useEffect(() => {
    if (!open || !anchorEl || isMobile) return;

    const updatePosition = () => {
      const rect = anchorEl.getBoundingClientRect();
      const modalW = 360;
      const modalH = 220; // Approximate height
      const gap = 8;
      const pad = 12;

      // Try to place below the button
      let top = rect.bottom + gap;
      let left = rect.left + rect.width / 2 - modalW / 2;

      // Flip to above if not enough space below
      if (top + modalH > window.innerHeight - pad) {
        top = rect.top - gap - modalH;
        // If still not enough space above, clamp to top
        if (top < pad) {
          top = pad;
        }
      }

      // Clamp horizontal position
      left = Math.max(pad, Math.min(window.innerWidth - modalW - pad, left));

      setPosition({ top, left });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, anchorEl, isMobile]);

  if (!open) return null;

  // Mobile: Bottom Sheet
  if (isMobile) {
    return ReactDOM.createPortal(
      <>
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-50 transition-opacity"
          onClick={onClose}
        />

        {/* Bottom Sheet */}
        <div
          className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl z-50 transform transition-transform duration-300 ease-out"
          style={{ maxHeight: '90vh' }}
        >
          {/* Handle bar */}
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-12 h-1 bg-gray-300 rounded-full" />
          </div>

          {/* Content */}
          <div className="px-6 pb-6">
            {/* Header */}
            <div className="flex items-center gap-3 mb-4 mt-2">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900">ยืนยันการส่งข้อมูล</h3>
            </div>

            {/* Message */}
            <p className="text-gray-700 text-base leading-relaxed mb-3">
              คุณต้องการบันทึกและส่งข้อมูลไปยัง ABB ใช่หรือไม่?
            </p>

            {/* Warning */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-6">
              <p className="text-sm text-yellow-800">
                <span className="font-semibold">⚠️ คำเตือน:</span> เมื่อส่งข้อมูลแล้ว เอกสารจะถูกล็อคและไม่สามารถแก้ไขได้อีก
              </p>
            </div>

            {/* Buttons */}
            <div className="flex flex-col gap-3">
              <button
                onClick={onConfirm}
                className="w-full px-4 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium text-base flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                ยืนยันการส่ง
              </button>
              <button
                onClick={onClose}
                className="w-full px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium text-base"
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      </>,
      document.body
    );
  }

  // Desktop: Anchored Popover
  return ReactDOM.createPortal(
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-30 z-50"
        onClick={onClose}
      />

      {/* Popover */}
      <div
        className="fixed z-50 bg-white rounded-xl shadow-2xl"
        style={{
          top: position?.top ?? 0,
          left: position?.left ?? 0,
          width: 360,
          maxWidth: 'calc(100vw - 24px)',
        }}
      >
        <div className="p-5">
          {/* Header */}
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900">ยืนยันการส่งข้อมูล</h3>
          </div>

          {/* Message */}
          <p className="text-gray-700 text-sm leading-relaxed mb-3">
            คุณต้องการบันทึกและส่งข้อมูลไปยัง ABB ใช่หรือไม่?
          </p>

          {/* Warning */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-2.5 mb-4">
            <p className="text-xs text-yellow-800">
              <span className="font-semibold">⚠️ คำเตือน:</span> เมื่อส่งข้อมูลแล้ว เอกสารจะถูกล็อคและไม่สามารถแก้ไขได้อีก
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium text-sm"
            >
              ยกเลิก
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 px-3 py-2 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium text-sm flex items-center justify-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              ยืนยันการส่ง
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};

interface EditDocumentPageProps {
  document: EnrichedDocument;
  user: User;
  workspace?: { id: string; name: string };
  workspaceId?: string;
  onBack: () => void;
  onForceBack: () => void;
  onSave: (document: Document) => void;
  onUpdateDocumentMetadata?: (documentId: string, updates: Partial<EnrichedDocument>) => void;
  onUpdateAllDocuments?: (documents: EnrichedDocument[]) => void;
  onSetDirty: (isDirty: boolean) => void;
  onShowToast?: (message: string, type?: 'success' | 'processing' | 'deleted' | 'error', actionLabel?: string, onAction?: () => void, secondaryActionLabel?: string, onSecondaryAction?: () => void, autoClose?: boolean) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
  credits?: number;
  allDocuments?: EnrichedDocument[];  // Full list for prev/next navigation
  currentIndex?: number;              // Current position in list
  onNavigate?: (index: number) => void; // Navigate to document by index
  sessionNewDocs?: Set<string>;
  sessionProcessedDocs?: Set<string>;
  viewedDocs?: Set<string>;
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

// Transform real OCR data to UI format - Dynamic version
const normalizeArrayField = (arr: any[]): any[] => {
    return arr.map((entry, index) => {
        if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
            if (entry.id === undefined) {
                return { id: index + 1, ...entry };
            }
            return entry;
        }

        // Primitive values - wrap into object for table display
        return {
            id: index + 1,
            value: entry
        };
    });
};

// Extract field list from JSON Schema
const extractFieldsFromSchema = (schema: any): string[] => {
    if (!schema) {
        console.log('⚠️ extractFieldsFromSchema: No schema provided');
        return [];
    }

    let fields: any[] = [];

    // Handle JSON Schema array format: [{ items: { properties: {...} } }]
    if (Array.isArray(schema) && schema[0]?.items?.properties) {
        fields = Object.keys(schema[0].items.properties);
        console.log('📋 Extracted fields from schema[0].items.properties:', fields.length, 'fields');
    }
    // Handle JSON Schema format with items: { items: { properties: {...}, required: [...] } }
    else if (schema.items && schema.items.properties) {
        fields = Object.keys(schema.items.properties);
        console.log('📋 Extracted fields from schema.items.properties:', fields.length, 'fields');
    }
    // Handle JSON Schema array format: [{ properties: {...}, required: [...] }]
    else if (Array.isArray(schema) && schema[0]?.properties) {
        fields = Object.keys(schema[0].properties);
        console.log('📋 Extracted fields from schema[0].properties:', fields.length, 'fields');
    }
    // Handle direct properties format: { properties: { fieldName: {...} }, required: [...] }
    else if (schema.properties && typeof schema.properties === 'object') {
        fields = Object.keys(schema.properties);
        console.log('📋 Extracted fields from schema.properties:', fields.length, 'fields');
    }
    // Handle array of field definitions: [{ name: "field1" }, { name: "field2" }]
    else if (Array.isArray(schema)) {
        fields = schema
            .map((f: any) => {
                if (typeof f === 'string') return f;
                if (f && typeof f === 'object' && f.name) return f.name;
                return null;
            })
            .filter((f: any) => f !== null);
        console.log('📋 Extracted fields from schema array:', fields.length, 'fields');
    }
    // Handle { fields: [...] } structure
    else if (schema.fields && Array.isArray(schema.fields)) {
        fields = schema.fields
            .map((f: any) => {
                if (typeof f === 'string') return f;
                if (f && typeof f === 'object' && f.name) return f.name;
                return null;
            })
            .filter((f: any) => f !== null);
        console.log('📋 Extracted fields from schema.fields:', fields.length, 'fields');
    } else {
        console.warn('⚠️ Unknown schema format:', Object.keys(schema));
    }

    // Ensure all fields are strings (safety check)
    const stringFields = fields.filter(f => typeof f === 'string') as string[];
    console.log('✅ Total fields extracted:', stringFields.length);
    console.log('📝 Field names:', stringFields);
    return stringFields;
};

// Check if a field is an array type in schema
const isArrayFieldInSchema = (fieldName: string, schema: any): boolean => {
    if (!schema) return false;

    let properties: any = null;

    // Get properties from various schema formats
    if (Array.isArray(schema) && schema[0]?.items?.properties) {
        properties = schema[0].items.properties;
    } else if (schema.items && schema.items.properties) {
        properties = schema.items.properties;
    } else if (Array.isArray(schema) && schema[0]?.properties) {
        properties = schema[0].properties;
    } else if (schema.properties && typeof schema.properties === 'object') {
        properties = schema.properties;
    }

    if (properties && properties[fieldName]) {
        const fieldDef = properties[fieldName];
        return fieldDef.type === 'array' || (fieldDef.items && typeof fieldDef.items === 'object');
    }

    return false;
};

// Check if a field is an object type in schema
const isObjectFieldInSchema = (fieldName: string, schema: any): boolean => {
    if (!schema) return false;

    let properties: any = null;

    // Get properties from various schema formats (for lineItems array)
    if (Array.isArray(schema) && schema[0]?.items?.properties) {
        properties = schema[0].items.properties;
    } else if (schema.items && schema.items.properties) {
        properties = schema.items.properties;
    } else if (Array.isArray(schema) && schema[0]?.properties) {
        properties = schema[0].properties;
    } else if (schema.properties && typeof schema.properties === 'object') {
        properties = schema.properties;
    }

    if (properties && properties[fieldName]) {
        const fieldDef = properties[fieldName];
        return fieldDef.type === 'object' && fieldDef.properties && typeof fieldDef.properties === 'object';
    }

    return false;
};

// Get object field properties from schema
const getObjectFieldProperties = (fieldName: string, schema: any): string[] => {
    if (!schema) return [];

    let properties: any = null;

    // Get properties from various schema formats (for lineItems array)
    if (Array.isArray(schema) && schema[0]?.items?.properties) {
        properties = schema[0].items.properties;
    } else if (schema.items && schema.items.properties) {
        properties = schema.items.properties;
    } else if (Array.isArray(schema) && schema[0]?.properties) {
        properties = schema[0].properties;
    } else if (schema.properties && typeof schema.properties === 'object') {
        properties = schema.properties;
    }

    if (properties && properties[fieldName]) {
        const fieldDef = properties[fieldName];
        if (fieldDef.type === 'object' && fieldDef.properties && typeof fieldDef.properties === 'object') {
            return Object.keys(fieldDef.properties);
        }
    }

    return [];
};

// Field categories for ABB documents
interface FieldCategories {
    documentInfo: string[];
    buyerInfo: string[];
    sellerInfo: string[];
    amountInfo: string[];
    additionalInfo: string[];
    uncategorized: string[];
}

// Categorize fields for better organization
const categorizeFields = (fields: string[]): FieldCategories => {
    const categories: FieldCategories = {
        documentInfo: [],
        buyerInfo: [],
        sellerInfo: [],
        amountInfo: [],
        additionalInfo: [],
        uncategorized: []
    };

    // Define field patterns for each category
    const documentFields = [
        'docType', 'docTypeCode', 'docName', 'docID', 'token',
        'issuedDateTime', 'createDateTime', 'deliveryDateTime', 'dueDateTime',
        'purposeCode', 'purpose',
        'refDocID', 'refDocIssuedDate', 'refDocTypeCode'
    ];

    const buyerFields = [
        'buyerType', 'buyerTaxID', 'buyerCode', 'buyerName', 'buyerBranch',
        'buyerAddress', 'buyerAddress2', 'buyerPostcode',
        'buyerEmail', 'buyerTelephone', 'buyerCountryID'
    ];

    const sellerFields = [
        'sellerType', 'sellerTaxID', 'sellerName', 'sellerBranch',
        'sellerAddress', 'sellerAddress2', 'sellerPostcode',
        'buildNumber', 'buildName', 'soiName', 'village', 'mooNumber', 'streetName',
        'citySubDivisionID', 'cityID', 'countrySubDivisionID', 'sellerCountryID',
        'sellerTelephone',
        'saleCode', 'saleName', 'posID'
    ];

    const amountFields = [
        'lineTotalAmount', 'originalSalesInfoAmount', 'differenceSalesInfoAmount',
        'taxBasisFRE', 'taxBasisVAT0', 'taxBasisVAT7', 'taxCalculateRate7',
        'topUpDiscount', 'totalBillDiscount', 'totalBillCharge',
        'totalTaxBasisAmount', 'netTaxTotalAmount', 'grandTotalAmount',
        'currencyCode'
    ];

    const additionalFields = [
        'paymentCondition',
        'additional1', 'additional2', 'additional3', 'additional4', 'additional5',
        // 'additionalDataForPDF', // Moved to HIDDEN_FIXED_FIELDS to hide from external users
        'noteSubject', 'noteContent'
    ];

    // Categorize each field
    fields.forEach(field => {
        if (documentFields.includes(field)) {
            categories.documentInfo.push(field);
        } else if (buyerFields.includes(field)) {
            categories.buyerInfo.push(field);
        } else if (sellerFields.includes(field)) {
            categories.sellerInfo.push(field);
        } else if (amountFields.includes(field)) {
            categories.amountInfo.push(field);
        } else if (additionalFields.includes(field)) {
            categories.additionalInfo.push(field);
        } else {
            categories.uncategorized.push(field);
        }
    });

    return categories;
};

// Exact field order for ABB documents (as specified by user)
const ABB_FIELD_ORDER = [
    // Document Info
    'docType',
    'docTypeCode',
    'docName',
    'docID',
    'issuedDateTime',
    'purposeCode',
    'purpose',
    'refDocID',
    'refDocIssuedDate',
    'refDocTypeCode',

    // Amount Info
    'differenceSalesInfoAmount',
    'originalSalesInfoAmount',
    'taxBasisFRE',
    'taxBasisVAT0',
    'taxBasisVAT7',
    'taxCalculateRate7',
    'totalBillDiscount',
    'topUpDiscount',
    'totalBillCharge',
    'totalTaxBasisAmount',
    'netTaxTotalAmount',
    'lineTotalAmount',
    'grandTotalAmount',
    'currencyCode',
    'paymentCondition',
    'createDateTime',

    // Buyer Info
    'buyerType',
    'buyerTaxID',
    'buyerCode',
    'buyerName',
    'buyerBranch',
    'buyerAddress',
    'buyerAddress2',
    'buyerPostcode',
    'buyerTelephone',
    'buyerEmail',
    'buyerCountryID',

    // Seller Info
    'sellerType',
    'sellerTaxID',
    'sellerName',
    'sellerBranch',
    'sellerAddress',
    'sellerAddress2',
    'sellerPostcode',
    'buildName',
    'buildNumber',
    'village',
    'soiName',
    'mooNumber',
    'streetName',
    'citySubDivisionID',
    'cityID',
    'countrySubDivisionID',
    'sellerCountryID',
    'sellerTelephone',
    'saleCode',
    'saleName',
    'posID',
    'deliveryDateTime',
    'dueDateTime',
    'token',

    // Additional Info
    'additional1',
    'additional2',
    'additional3',
    'additional4',
    'additional5',
    // 'additionalDataForPDF', // Moved to HIDDEN_FIXED_FIELDS to hide from external users
    'noteSubject',
    'noteContent'
];

// Fields that should be hidden from UI but included with fixed values in API calls
// - documentType, documentTypeCode: Fixed values (INV, 380) added in handleSendToABB
// - token: Auto-loaded from /auth/abb-token in handleSendToABB, hidden from UI
// - additionalDataForPDF: Internal PDF generation data, hidden from external users
const HIDDEN_FIXED_FIELDS = [
  'documentType',
  'documentTypeCode',
  'additionalDataForPDF',
  'Document type',      // With space
  'Document type code', // With space
  'document type',      // lowercase with space
  'document type code', // lowercase with space
  'document_type',      // snake_case
  'document_type_code', // snake_case
  'DocumentType',       // PascalCase
  'DocumentTypeCode',   // PascalCase
  'DOCUMENT_TYPE',      // UPPERCASE
  'DOCUMENT_TYPE_CODE', // UPPERCASE
  'Doc Type',           // Shortened versions
  'Doc Type Code',
  'docType',
  'docTypeCode',

  // Token variations
  'token',
  'Token',
  'TOKEN',
  'tokenForReferenceDocument',
  'Token for reference document',
  'token for reference document',
  'token_for_reference_document',

  // Seller location codes (fixed values for Bangkok)
  // Field names from schema:
  'citySubDivisionID',      // Seller subdistrict code (6 digits)
  'cityID',                 // Seller district code (4 digits)
  'countrySubDivisionID',   // Seller province code (2 digits)
  'sellerCountryID',        // Seller country code (2 chars)
  // Alternative naming conventions:
  'Seller subdistrict code (6 digits)',
  'Seller district code (4 digits)',
  'Seller province code (2 digits)',
  'Seller country code (2 chars)',
  'seller subdistrict code',
  'seller district code',
  'seller province code',
  'seller country code',
  'seller_subdistrict_code',
  'seller_district_code',
  'seller_province_code',
  'seller_country_code',
  'city_sub_division_id',
  'city_id',
  'country_sub_division_id',
  'seller_country_id'
];

// Default values for ABB fields when OCR doesn't provide them
// Support multiple naming conventions: camelCase, Title Case with spaces, snake_case
const ABB_DEFAULT_VALUES: Record<string, any> = {
  // Currency
  currencyCode: "THB",
  "Currency code": "THB",
  "currency code": "THB",
  currency_code: "THB",

  // Buyer fields
  buyerType: "OTHR",
  "Buyer type": "OTHR",
  "buyer type": "OTHR",
  buyer_type: "OTHR",

  buyerTaxID: "N/A",
  "Buyer Tax ID": "N/A",
  "buyer tax id": "N/A",
  buyer_tax_id: "N/A",

  buyerName: "Temp Buyer Name",
  "Buyer name": "Temp Buyer Name",
  "buyer name": "Temp Buyer Name",
  buyer_name: "Temp Buyer Name",

  buyerAddress: "Temp Buyer Address",
  "Buyer address": "Temp Buyer Address",
  "buyer address": "Temp Buyer Address",
  buyer_address: "Temp Buyer Address",

  buyerPostcode: "11111",
  "Buyer postcode": "11111",
  "buyer postcode": "11111",
  buyer_postcode: "11111",

  buyerCountryID: "TH",
  "Buyer country code": "TH",
  "buyer country code": "TH",
  buyer_country_code: "TH",

  // Seller location codes (Bangkok - Pathum Wan)
  // Field names from schema (camelCase):
  citySubDivisionID: "100701",      // Seller subdistrict code (6 digits)
  cityID: "1007",                    // Seller district code (4 digits)
  countrySubDivisionID: "10",        // Seller province code (2 digits)
  sellerCountryID: "TH",             // Seller country code (2 chars)
  // Alternative naming conventions:
  "Seller subdistrict code (6 digits)": "100701",
  "Seller district code (4 digits)": "1007",
  "Seller province code (2 digits)": "10",
  "Seller country code (2 chars)": "TH",
  "seller subdistrict code": "100701",
  "seller district code": "1007",
  "seller province code": "10",
  "seller country code": "TH",
  seller_subdistrict_code: "100701",
  seller_district_code: "1007",
  seller_province_code: "10",
  seller_country_code: "TH",
  city_sub_division_id: "100701",
  city_id: "1007",
  country_sub_division_id: "10",
  seller_country_id: "TH",

  // Seller fields
  sellerType: "TXID",
  "Seller type": "TXID",
  "seller type": "TXID",
  seller_type: "TXID",

  sellerTaxID: "N/A",
  "Seller Tax ID": "N/A",
  "seller tax id": "N/A",
  seller_tax_id: "N/A",

  sellerName: "Temp Seller Name",
  "Seller name": "Temp Seller Name",
  "seller name": "Temp Seller Name",
  seller_name: "Temp Seller Name",

  // Seller address variations
  sellerAddress: "คลิกเพื่อเพิ่มข้อมูล",
  "Seller Address": "คลิกเพื่อเพิ่มข้อมูล",
  "Seller address": "คลิกเพื่อเพิ่มข้อมูล",
  "seller address": "คลิกเพื่อเพิ่มข้อมูล",
  seller_address: "คลิกเพื่อเพิ่มข้อมูล",

  // Seller postcode variations
  sellerPostcode: "คลิกเพื่อเพิ่มข้อมูล",
  "Seller Postcode": "คลิกเพื่อเพิ่มข้อมูล",
  "Seller postcode": "คลิกเพื่อเพิ่มข้อมูล",
  "seller postcode": "คลิกเพื่อเพิ่มข้อมูล",
  seller_postcode: "คลิกเพื่อเพิ่มข้อมูล",

  // Build number variations (Seller building/house number)
  buildNumber: "คลิกเพื่อเพิ่มข้อมูล",
  "Build Number": "คลิกเพื่อเพิ่มข้อมูล",
  "Seller building/house number": "คลิกเพื่อเพิ่มข้อมูล",
  "seller building/house number": "คลิกเพื่อเพิ่มข้อมูล",
  seller_building_number: "คลิกเพื่อเพิ่มข้อมูล",

  // Street name variations
  streetName: "คลิกเพื่อเพิ่มข้อมูล",
  "Street Name": "คลิกเพื่อเพิ่มข้อมูล",
  "Seller street name": "คลิกเพื่อเพิ่มข้อมูล",
  "Seller Street Name": "คลิกเพื่อเพิ่มข้อมูล",
  "seller street name": "คลิกเพื่อเพิ่มข้อมูล",
  seller_street_name: "คลิกเพื่อเพิ่มข้อมูล",

  // NOTE: Seller location codes (subdistrict, district, province, country) are now HIDDEN and FIXED
  // Fixed values defined above at lines 685-696. DO NOT add placeholder values here as they will override the fixed values.

  sellerBranch: "00000",
  "Seller branch": "00000",
  "seller branch": "00000",
  seller_branch: "00000",

  sellerBranchCode: "00000",
  "Seller branch code": "00000",
  "seller branch code": "00000",
  seller_branch_code: "00000",

  // Document type (hidden)
  documentType: "INV",
  documentTypeCode: "380"
};

// Helper function to check if field should be hidden (case-insensitive and various formats)
const shouldHideField = (fieldName: string): boolean => {
    // Normalize: lowercase, remove spaces, underscores, and dashes
    const normalizedField = fieldName.toLowerCase().replace(/[\s_-]/g, '');
    const shouldHide = HIDDEN_FIXED_FIELDS.some(hiddenField => {
        const normalizedHidden = hiddenField.toLowerCase().replace(/[\s_-]/g, '');
        const matches = normalizedField === normalizedHidden;
        if (matches) {
            console.log(`🔍 shouldHideField: "${fieldName}" matches hidden field "${hiddenField}"`);
        }
        return matches;
    });
    return shouldHide;
};

// Helper function to apply default values to data (for ABB project)
// Uses fallback approach: if field is empty/null/undefined, use default value
const applyDefaultValues = (data: any, isABBProject: boolean): any => {
    if (!isABBProject || !data) {
        return data;
    }

    console.log('🔧 Applying ABB default values to data...');
    const result = { ...data };
    let appliedCount = 0;

    // Apply default values for fields that are missing or empty
    Object.keys(ABB_DEFAULT_VALUES).forEach(key => {
        const currentValue = result[key];
        const isEmpty = currentValue === null || currentValue === undefined || currentValue === '';

        if (isEmpty) {
            result[key] = ABB_DEFAULT_VALUES[key];
            console.log(`  ✅ Applied default: ${key} = "${ABB_DEFAULT_VALUES[key]}"`);
            appliedCount++;
        } else {
            console.log(`  ⏭️  Skipped (has value): ${key} = "${currentValue}"`);
        }
    });

    console.log(`📊 Applied ${appliedCount} default values out of ${Object.keys(ABB_DEFAULT_VALUES).length} possible fields`);
    return result;
};

// Sort fields by exact order specified above, filter for required fields only
const sortFieldsByCategory = (fields: string[], schema?: any, filterRequired: boolean = false): string[] => {
    // Create a map for quick lookup
    const orderMap = new Map<string, number>();
    ABB_FIELD_ORDER.forEach((field, index) => {
        orderMap.set(field, index);
    });

    // Helper to check if field is required (duplicated from component for use here)
    const isRequired = (fieldName: string): boolean => {
        if (!schema) return false;
        let requiredFields: string[] = [];
        if (Array.isArray(schema) && schema[0]?.items && Array.isArray(schema[0].items.required)) {
            requiredFields = schema[0].items.required;
        } else if (schema.items && Array.isArray(schema.items.required)) {
            requiredFields = schema.items.required;
        } else if (Array.isArray(schema) && schema[0] && Array.isArray(schema[0].required)) {
            requiredFields = schema[0].required;
        } else if (Array.isArray(schema.required)) {
            requiredFields = schema.required;
        }
        return requiredFields.includes(fieldName);
    };

    console.log('🔍 sortFieldsByCategory Debug:');
    console.log('  - Input fields:', fields);
    console.log('  - HIDDEN_FIXED_FIELDS:', HIDDEN_FIXED_FIELDS);
    console.log('  - filterRequired:', filterRequired);

    // Separate fields into ordered and unordered
    const orderedFields: string[] = [];
    const unorderedFields: string[] = [];

    fields.forEach(field => {
        // Skip hidden fields
        if (shouldHideField(field)) {
            console.log(`  ✂️ Filtering out hidden field: ${field}`);
            return;
        }

        // If filterRequired is true, only include required fields
        if (filterRequired && !isRequired(field)) {
            console.log(`  ✂️ Filtering out non-required field: ${field}`);
            return;
        }

        if (orderMap.has(field)) {
            orderedFields.push(field);
        } else {
            unorderedFields.push(field);
        }
    });

    // Sort ordered fields by their position in ABB_FIELD_ORDER
    orderedFields.sort((a, b) => {
        const orderA = orderMap.get(a) ?? Infinity;
        const orderB = orderMap.get(b) ?? Infinity;
        return orderA - orderB;
    });

    const result = [...orderedFields, ...unorderedFields];
    console.log('  - Result fields:', result);

    // Return ordered fields first, then unordered fields
    return result;
};

// Map data to schema structure
const mapDataToSchema = (data: any, schema: any): ScannedDataItem[] => {
    if (!schema || !data) {
        return [];
    }

    // Initialize mapped data object
    const mappedData: any = { id: 1 };

    // Extract field names from schema
    const schemaFieldNames = extractFieldsFromSchema(schema);

    if (schemaFieldNames.length === 0) {
        // No fields found in schema, fall back to using all data fields
        Object.keys(data).forEach(key => {
            mappedData[key] = data[key];
        });
        return [mappedData];
    }

    // Map only fields that are defined in the schema
    schemaFieldNames.forEach((fieldName: string) => {
        // Get value from data, use empty string if not found
        const value = data[fieldName] !== undefined && data[fieldName] !== null
            ? data[fieldName]
            : '';

        mappedData[fieldName] = value;
    });

    // Handle lineItems separately (always include if exists in data)
    const possibleLineItemKeys = ['lineItems', 'LineItems', 'Items', 'items', 'Lineitems'];
    for (const key of possibleLineItemKeys) {
        if (data[key] && Array.isArray(data[key])) {
            mappedData.lineItems = normalizeArrayField(data[key]);
            break;
        }
    }

    return [mappedData];
};

const transformOcrDataToUiFormat = (ocrData: any): ScannedDataItem[] => {
    if (!ocrData) {
        return [];
    }

    // If the payload contains a nested data array, merge the first entry into the root object
    if (ocrData && Array.isArray(ocrData.data) && ocrData.data.length > 0) {
        const [primaryEntry, ...additionalEntries] = ocrData.data;
        ocrData = {
            ...primaryEntry,
            ...ocrData,
        };
        delete ocrData.data;

        // Preserve additional entries (if any) under a special key
        if (additionalEntries.length > 0) {
            ocrData.additionalDataEntries = normalizeArrayField(additionalEntries);
        }
    }

    // When OCR data is already an array, wrap it as a primary data set
    if (Array.isArray(ocrData)) {
        const normalizedArray = normalizeArrayField(ocrData);
        return [
            {
                id: 1,
                data: normalizedArray
            }
        ];
    }
    
    // Create a new object with all fields from ocrData, normalizing array fields
    const normalizedData: Record<string, any> = {};
    let lineItems: any[] | null = null;
    let lineItemsKey: 'lineItems' | 'LineItems' | 'Items' | 'items' | 'Lineitems' | null = null;

    const possibleLineItemKeys: Array<'lineItems' | 'LineItems' | 'Items' | 'items' | 'Lineitems'> = [
        'lineItems',
        'LineItems',
        'Lineitems',
        'Items',
        'items',
    ];

    for (const key of possibleLineItemKeys) {
        if (Array.isArray(ocrData[key])) {
            lineItems = ocrData[key];
            lineItemsKey = key;
            break;
        }
    }

    Object.keys(ocrData).forEach(key => {
        if (key === lineItemsKey) {
            return; // We'll handle lineItems separately
        }

        const value = ocrData[key];
        if (Array.isArray(value)) {
            normalizedData[key] = normalizeArrayField(value);
        } else {
            normalizedData[key] = value;
        }
    });

    const transformedData: ScannedDataItem = {
        id: 1,
        ...normalizedData,  // Include ALL fields from the original data
    };

    if (lineItems && lineItems.length > 0) {
        transformedData.lineItems = normalizeArrayField(lineItems);
    }

    return [transformedData];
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

// Helper function to get field label from schema or format field name
const getFieldLabel = (fieldName: string, schema: any): string => {
  // Try to get label from schema first
  if (schema) {
    let properties = null;

    // Get properties from different schema structures
    if (Array.isArray(schema) && schema[0]?.items?.properties) {
      properties = schema[0].items.properties;
    } else if (schema.items?.properties) {
      properties = schema.items.properties;
    } else if (Array.isArray(schema) && schema[0]?.properties) {
      properties = schema[0].properties;
    } else if (schema.properties) {
      properties = schema.properties;
    }

    // If we have properties and this field exists, try to get title or description
    if (properties && properties[fieldName]) {
      const fieldSchema = properties[fieldName];
      if (fieldSchema.title) return fieldSchema.title;
      if (fieldSchema.description) return fieldSchema.description;
    }
  }

  // Fallback: Format the field name
  return fieldName
    .replace(/_/g, ' ')           // Replace underscores with spaces
    .replace(/([A-Z])/g, ' $1')   // Add space before capital letters
    .replace(/^./, str => str.toUpperCase()) // Capitalize first letter
    .trim();
};

// Keep old function for backward compatibility (just calls new function)
const formatFieldLabel = (key: string): string => {
  return getFieldLabel(key, null);
};

// Helper function to format values for display
const formatDisplayValue = (value: any): string => {
  if (value === null || value === undefined) return '';

  // Handle primitive types first
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return value.toString();
  if (typeof value === 'boolean') return value ? 'ใช่' : 'ไม่ใช่';
  
  // Handle objects
  if (typeof value === 'object') {
    // Handle arrays
    if (Array.isArray(value)) {
      if (value.length === 0) return '';
      
      // Special handling for complex data structures
      // Check if it's an array of simple values
      if (value.length > 0 && typeof value[0] !== 'object') {
        return value.join(', ');
      }
      
      // For arrays of objects (like Items from API)
      if (value.length > 0 && typeof value[0] === 'object') {
        
        // Try to extract meaningful information from each object
        const itemDescriptions = value.map((item, index) => {
          // Check for API structure fields first (ItemCode, ItemName, Quantity, Unit, Amount)
          const itemCode = item.ItemCode || item.itemCode;
          const itemName = item.ItemName || item.itemName;
          const name = itemName || itemCode || item.Name || item.name || 
                      item.ProductName || item.productName || item.ชื่อสินค้า || 
                      item.รายการ || item.Item || item.item || item.Description || 
                      item.description || item.title || item.label;
          
          const qty = item.Quantity || item.quantity || item.จำนวน || item.Qty || item.qty;
          const price = item.UnitPrice || item.unitPrice || item.Price || item.price || item.ราคา;
          const amount = item.Amount || item.amount || item.Total || item.total;
          const unit = item.Unit || item.unit || item.หน่วย;
          
          if (name) {
            let desc = String(name);
            if (qty) desc += ` (จำนวน ${qty}${unit ? ' ' + unit : ''})`;
            if (amount) {
              desc += ` - รวม ${typeof amount === 'number' ? amount.toLocaleString() : amount} บาท`;
            } else if (price) {
              desc += ` - ราคา ${typeof price === 'number' ? price.toLocaleString() : price} บาท`;
            }
            return desc;
          }
          
          // If no recognizable fields, try to create a meaningful summary
          const keys = Object.keys(item).filter(k => k !== 'id' && k !== '_id');
          if (keys.length > 0) {
            const summaryParts = [];
            for (const key of keys.slice(0, 2)) {
              const val = item[key];
              if (val !== null && val !== undefined && typeof val !== 'object') {
                summaryParts.push(`${String(val)}`);
              }
            }
            return summaryParts.length > 0 ? summaryParts.join(' - ') : `รายการ ${index + 1}`;
          }
          
          return `รายการ ${index + 1}`;
        });
        
        // Join all item descriptions
        if (itemDescriptions.length <= 3) {
          return itemDescriptions.join(', ');
        } else {
          return `${itemDescriptions.slice(0, 2).join(', ')} และอีก ${itemDescriptions.length - 2} รายการ`;
        }
      }
      
      // For complex arrays with no recognizable structure
      return `[${value.length} รายการ]`;
    }
    
    // Handle objects
    try {
      // For objects, try to extract meaningful fields
      const keys = Object.keys(value);
      if (keys.length === 0) return '[ว่าง]';
      
      // Look for common display fields (including capital Name from API)
      if (value.Name) return String(value.Name);
      if (value.name) return String(value.name);
      if (value.title) return String(value.title);
      if (value.label) return String(value.label);
      if (value.description) return String(value.description);
      if (value.text) return String(value.text);
      if (value.value) return String(value.value);
      
      // If no common fields, try to create meaningful summary
      const summaryParts = [];
      // Filter out null/undefined values and system fields
      const displayKeys = keys.filter(k =>
        k !== 'id' &&
        k !== '_id' &&
        k !== 'createdAt' &&
        k !== 'updatedAt' &&
        value[k] !== null &&
        value[k] !== undefined &&
        value[k] !== ''
      );

      for (const key of displayKeys.slice(0, 3)) {
        const val = value[key];
        if (typeof val === 'number') {
          summaryParts.push(`${key}: ${val.toLocaleString()}`);
        } else if (typeof val === 'string' && val.trim()) {
          summaryParts.push(`${key}: ${val.substring(0, 30)}`);
        } else if (typeof val === 'boolean') {
          summaryParts.push(`${key}: ${val ? 'ใช่' : 'ไม่ใช่'}`);
        }
        // Skip nested objects/arrays in summary
      }

      if (summaryParts.length > 0) {
        return summaryParts.join(', ');
      }

      // As a last resort, return empty string for objects with no displayable data
      return '';
    } catch (error) {
      console.error('Error formatting display value:', error, value);
      return '[ข้อมูลซับซ้อน]';
    }
  }
  
  // Fallback - should never reach here
  return String(value);
};

// Helper function to extract meaningful text from object
const extractMeaningfulText = (obj: any): string => {
  if (!obj || typeof obj !== 'object') return String(obj || '');
  
  // Priority fields to look for in Thai documents
  const priorityFields = [
    'ชื่อสินค้า', 'สินค้า', 'รายการ', 'Item', 'ProductName', 'Name', 'name',
    'จำนวน', 'ปริมาณ', 'Quantity', 'Qty', 'qty', 'amount',
    'ราคา', 'ราคาต่อหน่วย', 'Price', 'price', 'UnitPrice',
    'รวม', 'ยอดรวม', 'Total', 'total', 'Amount',
    'รายละเอียด', 'Description', 'description', 'detail'
  ];
  
  // Try to find meaningful content
  for (const field of priorityFields) {
    if (obj[field]) {
      const value = obj[field];
      // If it's quantity or price, format it nicely
      if (['จำนวน', 'ปริมาณ', 'Quantity', 'Qty', 'qty', 'amount'].includes(field)) {
        return `${field}: ${value}`;
      }
      if (['ราคา', 'Price', 'price', 'ราคาต่อหน่วย', 'UnitPrice'].includes(field)) {
        return `${field}: ${typeof value === 'number' ? value.toLocaleString() : value}`;
      }
      return String(value);
    }
  }
  
  // If no priority field found, create a summary
  const keys = Object.keys(obj).filter(k => k !== 'id' && k !== '_id');
  if (keys.length > 0) {
    const summaryParts = [];
    for (let i = 0; i < Math.min(2, keys.length); i++) {
      const key = keys[i];
      const value = obj[key];
      if (value) {
        summaryParts.push(`${key}: ${String(value).substring(0, 20)}`);
      }
    }
    return summaryParts.join(', ');
  }
  
  return '[ข้อมูล]';
};

// Component to render complex data in a user-friendly way
// Component to render complex data in a user-friendly way with edit capability
const ComplexDataDisplay: React.FC<{ value: any; onChange: (newValue: any) => void }> = ({ value, onChange }) => {
  if (!value || typeof value !== 'object') return null;
  
  // For arrays (like product items)
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-gray-400">ไม่มีข้อมูล</span>;
    
    // Check if it's an array of objects
    if (value.length > 0 && typeof value[0] === 'object') {
      // Extract field labels from first item
      const firstItem = value[0];
      const hasProductInfo = firstItem.hasOwnProperty('Name') || // Capital N from API
                           firstItem.hasOwnProperty('name') ||
                           firstItem.hasOwnProperty('ItemName') || // API structure
                           firstItem.hasOwnProperty('ItemCode') || // API structure
                           firstItem.hasOwnProperty('ชื่อสินค้า') || 
                           firstItem.hasOwnProperty('SAMPLE') ||
                           firstItem.hasOwnProperty('รายการ') ||
                           firstItem.hasOwnProperty('item') ||
                           firstItem.hasOwnProperty('Item');
      
      if (hasProductInfo) {
        // This is a product list - show editable dropdown table
        console.log('Rendering EditableProductTable with value:', value);
        return <EditableProductTable value={value} onChange={onChange} />;
      }
    }
    
    // Simple array values
    return (
      <div className="flex flex-wrap gap-1">
        {value.slice(0, 5).map((item, idx) => (
          <span key={idx} className="text-sm bg-gray-100 px-2 py-1 rounded">
            {String(item)}
          </span>
        ))}
        {value.length > 5 && (
          <span className="text-sm text-gray-500">+{value.length - 5}</span>
        )}
      </div>
    );
  }
  
  // For objects
  const entries = Object.entries(value).filter(([key]) => 
    key !== 'id' && key !== '_id' && value[key] !== null && value[key] !== undefined
  );
  
  if (entries.length === 0) return <span className="text-gray-400">ไม่มีข้อมูล</span>;
  
  // Format as readable text
  const summary = entries.slice(0, 2).map(([key, val]) => {
    if (typeof val === 'number') {
      return `${key}: ${val.toLocaleString()}`;
    }
    return `${key}: ${String(val).substring(0, 30)}`;
  }).join(', ');
  
  return (
    <span className="text-gray-700 text-base">
      {summary}{entries.length > 2 && <span className="text-gray-400"> ...</span>}
    </span>
  );
};

export const EditableField: React.FC<{ value: any; onChange: (newValue: any) => void; fieldId?: string; inTable?: boolean; hasError?: boolean; fieldName?: string }> = ({ value, onChange, fieldId, inTable = false, hasError = false, fieldName }) => {
  const [isEditing, setIsEditing] = useState(false);

  // Helper to convert value to editable string
  const getEditableValue = (val: any): string => {
    if (typeof val === 'object' && val !== null) {
      // For objects/arrays, clean null/undefined values before converting to JSON
      const cleanValue = (obj: any): any => {
        if (Array.isArray(obj)) {
          return obj.map(cleanValue).filter(item => item !== null && item !== undefined);
        }
        if (typeof obj === 'object' && obj !== null) {
          const cleaned: any = {};
          for (const key in obj) {
            const value = obj[key];
            if (value !== null && value !== undefined && value !== '') {
              cleaned[key] = typeof value === 'object' ? cleanValue(value) : value;
            }
          }
          return cleaned;
        }
        return obj;
      };

      const cleanedVal = cleanValue(val);

      // Avoid showing JSON brackets when nothing meaningful remains
      if (Array.isArray(cleanedVal) && cleanedVal.length === 0) {
        return '';
      }
      if (
        cleanedVal &&
        typeof cleanedVal === 'object' &&
        Object.keys(cleanedVal).length === 0
      ) {
        return '';
      }

      return JSON.stringify(cleanedVal, null, 2);
    }
    // For primitives, use formatted display value
    const formatted = formatDisplayValue(val);
    return formatted || (typeof val === 'string' ? val : String(val || ''));
  };

  const [currentValue, setCurrentValue] = useState(() => getEditableValue(value));
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Determine if value is complex (object/array) - but not product arrays
  const isComplexValue = typeof value === 'object' && value !== null;
  const isProductArray = Array.isArray(value) && value.length > 0 &&
    typeof value[0] === 'object' &&
    (value[0].hasOwnProperty('Name') || value[0].hasOwnProperty('name') ||
     value[0].hasOwnProperty('ItemName') || value[0].hasOwnProperty('ItemCode') ||
     value[0].hasOwnProperty('ชื่อสินค้า') || value[0].hasOwnProperty('SAMPLE') ||
     value[0].hasOwnProperty('รายการ') || value[0].hasOwnProperty('Item') ||
     value[0].hasOwnProperty('item'));

  const formattedValue = (() => {
    const formatted = formatDisplayValue(value);
    if (formatted) return formatted;

    // If formatDisplayValue returned empty string, check value type
    if (typeof value === 'string') return value;
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') {
      // For objects that couldn't be formatted, show JSON representation
      try {
        return JSON.stringify(value, null, 2);
      } catch {
        return '[ข้อมูลซับซ้อน]';
      }
    }
    return String(value);
  })();

  useEffect(() => {
    // Only update currentValue when value changes AND user is not editing
    if (!isEditing) {
      setCurrentValue(getEditableValue(value));
    }
  }, [value, isEditing]);

  useEffect(() => {
    if (isEditing) {
      if (isComplexValue && !isProductArray && textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.select();
      } else if (!isComplexValue && inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }
  }, [isEditing, isComplexValue, isProductArray]);

  const handleBlur = () => {
    setIsEditing(false);
    const originalEditableValue = getEditableValue(value);
    if (currentValue === originalEditableValue) {
      return;
    }

    if (currentValue !== formattedValue) {
      // Try to parse JSON if it looks like JSON
      if (currentValue.trim().startsWith('{') || currentValue.trim().startsWith('[')) {
        try {
          const parsedValue = JSON.parse(currentValue);
          onChange(parsedValue);
          return;
        } catch {
          // If parsing fails, just use the string value
        }
      }
      // Handle numeric values
      const isOriginalNumeric = typeof value === 'number';
      const parsedNumber = Number(currentValue);
      const finalValue = isOriginalNumeric && !isNaN(parsedNumber) ? parsedNumber : currentValue;
      onChange(finalValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && (!isComplexValue || isProductArray)) {
      e.preventDefault();
      handleBlur();
    }
    else if (e.key === 'Escape') {
      setCurrentValue(formattedValue);
      setIsEditing(false);
    }
  };

  // For product arrays, show the special component and don't allow direct editing
  if (isProductArray) {
    return <ComplexDataDisplay value={value} onChange={onChange} />;
  }

  if (isEditing) {
    if (isComplexValue) {
      return (
        <textarea
          ref={textareaRef}
          value={currentValue}
          onChange={(e) => setCurrentValue(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          className={`w-full ${inTable ? 'p-1 text-[14px] font-[Arial]' : 'p-2 text-base'} bg-white border-0 focus:outline-none text-gray-900 resize-vertical min-h-[60px]`}
          rows={3}
          placeholder="พิมพ์ข้อความ..."
        />
      );
    }
    return (
      <input
        ref={inputRef}
        type="text"
        value={currentValue}
        onChange={(e) => setCurrentValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={`w-full ${inTable ? 'py-0.5 px-1 text-[14px] font-[Arial]' : 'p-2 text-base'} bg-white border-0 focus:outline-none text-gray-900`}
        placeholder="พิมพ์ข้อความ..."
      />
    );
  }
  
  const displayValue = isComplexValue && !isProductArray
    ? <ComplexDataDisplay value={value} onChange={onChange} />
    : formattedValue;

  return (
    <div
      onClick={() => !isProductArray && setIsEditing(true)}
      className={`w-full ${inTable ? 'p-0 text-[14px] font-[Arial]' : 'p-1 text-base'} ${!isProductArray ? 'cursor-pointer hover:bg-gray-50' : ''} text-gray-900 overflow-hidden transition-colors ${hasError ? 'border-2 border-red-500 bg-red-50 rounded' : ''}`}
      title={!isProductArray ? "คลิกเพื่อแก้ไข" : ""}
      data-field-name={fieldName}
    >
      {displayValue || <span className={hasError ? "text-red-500" : "text-gray-400"}>{hasError ? "⚠️ กรุณากรอกข้อมูล" : "คลิกเพื่อเพิ่มข้อมูล"}</span>}
    </div>
  );
};


const ScannedDataForm: React.FC<{
    data: ScannedDataItem[];
    onDataChange: (itemId: number, field: string, newValue: any, lineItemId?: number) => void;
    t: (key: string) => string;
    isLoading?: boolean;
    isLocked?: boolean;
    schema?: any;
    validationErrors?: Set<string>;
    isExternalUser?: boolean;
}> = ({ data, onDataChange, t, isLoading, isLocked, schema, validationErrors = new Set(), isExternalUser = false }) => {
    const [arrayFieldColumnInputs, setArrayFieldColumnInputs] = useState<Record<string, string>>({});
    const [arrayFieldErrors, setArrayFieldErrors] = useState<Record<string, string>>({});
    const [deletingRowIndex, setDeletingRowIndex] = useState<{
        fieldName: string;
        index: number;
        onDelete: () => void;
    } | null>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);

    const handleRemoveRow = () => {
        if (deletingRowIndex) {
            deletingRowIndex.onDelete();
            setShowDeleteModal(false);
            setDeletingRowIndex(null);
        }
    };

    // Helper to check if field is required
    const isFieldRequired = (fieldName: string): boolean => {
        if (!schema) return false;

        // Get required array from different schema structures
        let requiredFields: string[] = [];

        // JSON Schema array with nested items: [{ items: { required: [...] } }]
        if (Array.isArray(schema) && schema[0]?.items && Array.isArray(schema[0].items.required)) {
            requiredFields = schema[0].items.required;
        }
        // JSON Schema with items: { items: { required: [...] } }
        else if (schema.items && Array.isArray(schema.items.required)) {
            requiredFields = schema.items.required;
        }
        // JSON Schema array format: [{ required: [...] }]
        else if (Array.isArray(schema) && schema[0] && Array.isArray(schema[0].required)) {
            requiredFields = schema[0].required;
        }
        // Direct format: { required: [...] }
        else if (Array.isArray(schema.required)) {
            requiredFields = schema.required;
        }

        return requiredFields.includes(fieldName);
    };
    const canEditArrays = !isLocked;
    if (isLoading) {
        return (
            <div className="space-y-4 animate-pulse">
                {/* AI Result Skeleton */}
                <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-200">
                    <div className="h-6 bg-gray-200 rounded w-32 mb-4"></div>
                    <div className="space-y-4">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i}>
                                <div className="h-4 bg-gray-200 rounded w-24 mb-1.5"></div>
                                <div className="h-10 bg-gray-100 rounded"></div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }
    
    if (!data || data.length === 0) {
        return (
            <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg bg-white">
                <h3 className="text-lg font-semibold">{t('batchEditDocPage.noScannedData')}</h3>
                <p className="text-sm">{t('batchEditDocPage.noDataForThisDoc')}</p>
            </div>
        );
    }

    // Simple rendering without categorization
    if (data.length === 1) {
        const item = data[0];

        // Get fields from schema if available, otherwise fallback to data keys
        let allFields: string[] = [];
        if (schema) {
            // Use only fields from schema - strict mode
            allFields = extractFieldsFromSchema(schema);
            console.log('✅ Using fields from schema (strict mode):', allFields);
        } else {
            // Fallback to data keys only when no schema exists
            allFields = Object.keys(item).filter(key =>
                key !== 'id' &&
                !(/^\d+$/.test(key)) // Skip numeric field names like "0", "1", etc.
            );
            console.log('⚠️ No schema, using fields from data:', allFields);
        }

        // Separate array fields from regular fields
        // Use schema to determine field types if available, otherwise check data
        const mainFields = allFields.filter(key => {
            if (schema) {
                return !isArrayFieldInSchema(key, schema);
            }
            return !Array.isArray(item[key]);
        });

        // Sort main fields by category for better organization
        // Filter to show only required fields in UI
        const sortedMainFields = sortFieldsByCategory(mainFields, schema, true);

        // Get array fields from schema or data
        const arrayFields = allFields.filter(key => {
            if (schema) {
                return isArrayFieldInSchema(key, schema);
            }
            return Array.isArray(item[key]);
        });
        const lineItems = item.lineItems || [];

        // Debug log
        console.log('🔍 ScannedDataForm Debug:');
        console.log('  - Schema:', schema);
        console.log('  - All fields:', allFields);
        console.log('  - Main fields:', mainFields);
        console.log('  - Sorted main fields:', sortedMainFields);
        console.log('  - Array fields:', arrayFields);
        console.log('  - Data item:', item);

        const renderField = (fieldName: string, parentPath: string = '') => {
            // Skip hidden fields
            if (shouldHideField(fieldName)) {
                return null;
            }

            const fieldValue = item[fieldName];

            // Check if this field is an array of objects (like Items)
            if (Array.isArray(fieldValue) && fieldValue.length > 0 && typeof fieldValue[0] === 'object') {
                // Render array field as a table inline
                const headers = Object.keys(fieldValue[0]).filter(key => key !== 'id');
                const fieldKey = `${item.id}-${fieldName}`;
                const fieldError = arrayFieldErrors[fieldKey];
                const hasIdField = Object.prototype.hasOwnProperty.call(fieldValue[0], 'id');

                const handleAddRow = () => {
                    const newRow: Record<string, any> = {};
                    if (hasIdField) {
                        newRow.id = Date.now();
                    }
                    headers.forEach(header => {
                        newRow[header] = '';
                    });
                    const updatedArray = [...fieldValue, newRow];
                    onDataChange(item.id, fieldName, updatedArray);
                    setArrayFieldErrors(prev => ({ ...prev, [fieldKey]: '' }));
                };

                const handleRemoveRow = (rowIndex: number) => {
                    const updatedArray = fieldValue.filter((_, idx) => idx !== rowIndex);
                    onDataChange(item.id, fieldName, updatedArray);
                };

                return (
                    <div key={`array-field-${fieldName}`} className="mb-4">
                        <div className="flex flex-col gap-2 mb-2 md:flex-row md:items-center md:justify-between">
                            <h3 className="text-base font-semibold text-gray-800 mb-1 pb-1 border-b border-gray-200">
                                {getFieldLabel(fieldName, schema)}
                                {isFieldRequired(fieldName) && <span className="text-red-500 ml-1">*</span>}
                            </h3>
                        </div>
                        {fieldError && (
                            <p className="mb-2 text-sm text-red-600">{fieldError}</p>
                        )}
                        <div className="overflow-hidden rounded-lg border border-gray-300">
                            <div className="overflow-x-auto scrollbar-hide">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            {headers
                                                .filter(header => header.toLowerCase() !== 'confidence')
                                                .map(header => (
                                                <th key={header} className="px-1.5 py-1.5 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 whitespace-nowrap">
                                                    {header}
                                                </th>
                                            ))}
                                            {canEditArrays && (
                                                <th className="px-1.5 py-1.5 text-center text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 w-16">
                                                    จัดการ
                                                </th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {fieldValue.map((rowItem, idx) => {
                                            // Check confidence level for row highlighting
                                            const confidenceLevel = String(rowItem.confidence || '').toLowerCase();
                                            const confidenceClass = confidenceLevel === 'medium'
                                                ? 'bg-yellow-50'
                                                : confidenceLevel === 'low'
                                                    ? 'bg-red-50'
                                                    : '';

                                            return (
                                            <tr key={idx} className={`${confidenceClass} hover:bg-opacity-80 transition-colors`}>
                                                {headers
                                                    .filter(header => header.toLowerCase() !== 'confidence')
                                                    .map(header => {
                                                    // Check if this field is defined as an object in the schema
                                                    const isObjectField = isObjectFieldInSchema(header, schema);
                                                    const objectProperties = isObjectField ? getObjectFieldProperties(header, schema) : [];
                                                    const currentValue = rowItem[header];

                                                    // If schema defines it as object but data is string/primitive, initialize as object
                                                    if (isObjectField && objectProperties.length > 0) {
                                                        // Ensure value is an object
                                                        const objectValue = typeof currentValue === 'object' && currentValue !== null
                                                            ? currentValue
                                                            : objectProperties.reduce((acc, prop) => ({ ...acc, [prop]: '' }), {});

                                                        return (
                                                            <td key={`${idx}-${header}`} className="px-1.5 py-1.5 align-top">
                                                                <div className="space-y-1.5 min-w-[200px]">
                                                                    {objectProperties.map(prop => {
                                                                        const propValue = objectValue[prop] ?? '';
                                                                        return (
                                                                            <div key={`${idx}-${header}-${prop}`} className="flex flex-col gap-0.5">
                                                                                <label className="text-xs text-gray-500 font-medium">
                                                                                    {prop}
                                                                                </label>
                                                                                <div className="bg-white border border-gray-200 rounded">
                                                                                    <EditableField
                                                                                        fieldId={`array-${fieldName}-${idx}-${header}-${prop}`}
                                                                                        value={propValue}
                                                                                        onChange={(newValue) => {
                                                                                            const updatedArray = [...fieldValue];
                                                                                            const updatedObject = { ...objectValue, [prop]: newValue };
                                                                                            updatedArray[idx] = { ...updatedArray[idx], [header]: updatedObject };
                                                                                            onDataChange(item.id, fieldName, updatedArray);
                                                                                        }}
                                                                                        inTable={true}
                                                                                    />
                                                                                </div>
                                                                            </div>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </td>
                                                        );
                                                    }

                                                    // Regular field rendering (not an object)
                                                    return (
                                                        <td key={`${idx}-${header}`} className="px-1.5 py-1.5 text-xs font-normal">
                                                            <EditableField
                                                                fieldId={`array-${fieldName}-${idx}-${header}`}
                                                                value={currentValue}
                                                                onChange={(newValue) => {
                                                                    const updatedArray = [...fieldValue];
                                                                    updatedArray[idx] = { ...updatedArray[idx], [header]: newValue };
                                                                    onDataChange(item.id, fieldName, updatedArray);
                                                                }}
                                                                inTable={true}
                                                            />
                                                        </td>
                                                    );
                                                })}
                                                {canEditArrays && (
                                                    <td className="px-1.5 py-1.5 text-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setDeletingRowIndex({
                                                                    fieldName,
                                                                    index: idx,
                                                                    onDelete: () => handleRemoveRow(idx)
                                                                });
                                                                setShowDeleteModal(true);
                                                            }}
                                                            className="inline-flex items-center justify-center p-1.5 text-red-500 rounded-md hover:bg-black hover:text-white transition-colors"
                                                        >
                                                            <TrashIcon className="w-4 h-4" />
                                                            <span className="sr-only">ลบแถว</span>
                                                        </button>
                                                    </td>
                                                )}
                                            </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        {canEditArrays && (
                            <div className="mt-3 flex justify-end">
                                <button
                                    type="button"
                                    onClick={handleAddRow}
                                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-black rounded-md hover:bg-gray-800 transition-colors"
                                >
                                    <PlusIcon />
                                    <span>เพิ่มแถว</span>
                                </button>
                            </div>
                        )}
                    </div>
                );
            }

            // Skip array fields that are not objects (empty arrays, etc)
            if (Array.isArray(fieldValue)) {
                return null;
            }

            // Check if this is a nested object (like Buyer, Seller, Payment, etc.)
            if (typeof fieldValue === 'object' && fieldValue !== null && !Array.isArray(fieldValue)) {
                const nestedKeys = Object.keys(fieldValue).filter(key =>
                    fieldValue[key] !== null &&
                    fieldValue[key] !== undefined &&
                    fieldValue[key] !== ''
                );

                // Only expand if it has fields
                // Skip hidden fields
                if (shouldHideField(fieldName)) {
                    return null;
                }

                if (nestedKeys.length > 0) {
                    return (
                        <div key={`nested-${item.id}-${fieldName}`} className="mb-4">
                            <h3 className="text-base font-semibold text-gray-800 mb-2 pb-1 border-b border-gray-200">
                                {getFieldLabel(fieldName, schema)}
                                {isFieldRequired(fieldName) && <span className="text-red-500 ml-1">*</span>}
                            </h3>
                            <div className="pl-4 space-y-3">
                                {nestedKeys.map(nestedKey => {
                                    const nestedValue = fieldValue[nestedKey];
                                    const fullPath = `${fieldName}.${nestedKey}`;

                                    return (
                                        <div key={`nested-field-${item.id}-${fullPath}`}>
                                            <label className="block text-sm font-medium text-gray-600 mb-1">
                                                {getFieldLabel(nestedKey, schema)}
                                                {isFieldRequired(nestedKey) && <span className="text-red-500 ml-1">*</span>}
                                            </label>
                                            <div className="bg-gray-50 border border-gray-200 rounded-md focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-colors">
                                                <EditableField
                                                    key={`editable-${item.id}-${fullPath}`}
                                                    fieldId={`${item.id}-${fullPath}`}
                                                    value={nestedValue}
                                                    onChange={(newValue) => {
                                                        // Update the nested object
                                                        const updatedNestedObj = { ...fieldValue, [nestedKey]: newValue };
                                                        onDataChange(item.id, fieldName, updatedNestedObj);
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                }
            }

            // For primitive values or empty objects
            // Skip hidden fields
            if (shouldHideField(fieldName)) {
                console.log(`🚫 Hiding field: "${fieldName}"`);
                return null;
            }

            // Debug: Log field names that are NOT hidden
            if (fieldName.toLowerCase().includes('seller') && fieldName.toLowerCase().includes('code')) {
                console.log(`✅ Showing field: "${fieldName}" (not in hidden list)`);
            }

            // Get default value if field is empty (for ABB/external users)
            const isEmpty = fieldValue === null || fieldValue === undefined || fieldValue === '';
            const displayValue = (isEmpty && isExternalUser && ABB_DEFAULT_VALUES[fieldName])
                ? ABB_DEFAULT_VALUES[fieldName]
                : fieldValue;

            return (
                <div key={`field-${item.id}-${fieldName}`} className="mb-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        {getFieldLabel(fieldName, schema)}
                        {isFieldRequired(fieldName) && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    <div className={`bg-gray-50 border rounded-md focus-within:ring-2 transition-colors ${validationErrors.has(fieldName) ? 'border-red-500 border-2 ring-2 ring-red-200' : 'border-gray-200 focus-within:ring-blue-500 focus-within:border-blue-500'}`}>
                        <EditableField
                            key={`editable-${item.id}-${fieldName}`}
                            fieldId={`${item.id}-${fieldName}`}
                            value={displayValue}
                            onChange={(newValue) => onDataChange(item.id, fieldName, newValue)}
                            hasError={validationErrors.has(fieldName)}
                            fieldName={fieldName}
                        />
                    </div>
                </div>
            );
        };

        const hasLineItemsField = Array.isArray(item.lineItems);
        const lineItemHeaders = lineItems.length > 0 ? Object.keys(lineItems[0]).filter(key => key !== 'id') : [];
        const lineItemsFieldKey = `${item.id}-lineItems`;
        const newLineItemColumnName = arrayFieldColumnInputs[lineItemsFieldKey] ?? '';
        const lineItemError = arrayFieldErrors[lineItemsFieldKey];
        const hasLineItemId = lineItems.some(row => Object.prototype.hasOwnProperty.call(row, 'id'));

        const handleAddLineItemRow = () => {
            const newRow: Record<string, any> = {};
            if (hasLineItemId || lineItems.length === 0) {
                newRow.id = Date.now();
            }
            lineItemHeaders.forEach(header => {
                newRow[header] = '';
            });
            const updatedLineItems = [...lineItems, newRow];
            onDataChange(item.id, 'lineItems', updatedLineItems);
            setArrayFieldErrors(prev => ({ ...prev, [lineItemsFieldKey]: '' }));
        };

        const handleRemoveLineItemRow = (rowIndex: number) => {
            const updatedLineItems = lineItems.filter((_, idx) => idx !== rowIndex);
            onDataChange(item.id, 'lineItems', updatedLineItems);
        };

        const handleAddLineItemColumn = () => {
            const trimmedName = newLineItemColumnName.trim();
            if (!trimmedName) {
                setArrayFieldErrors(prev => ({ ...prev, [lineItemsFieldKey]: 'กรุณาระบุชื่อคอลัมน์' }));
                return;
            }
            if (lineItemHeaders.some(header => header.toLowerCase() === trimmedName.toLowerCase())) {
                setArrayFieldErrors(prev => ({ ...prev, [lineItemsFieldKey]: 'มีคอลัมน์ชื่อนี้อยู่แล้ว' }));
                return;
            }
            let updatedLineItems: Record<string, any>[];
            if (lineItems.length === 0) {
                const baseRow: Record<string, any> = {};
                baseRow.id = Date.now();
                baseRow[trimmedName] = '';
                updatedLineItems = [baseRow];
            } else {
                updatedLineItems = lineItems.map(row => ({
                    ...row,
                    [trimmedName]: row[trimmedName] ?? ''
                }));
            }
            onDataChange(item.id, 'lineItems', updatedLineItems);
            setArrayFieldColumnInputs(prev => ({ ...prev, [lineItemsFieldKey]: '' }));
            setArrayFieldErrors(prev => ({ ...prev, [lineItemsFieldKey]: '' }));
        };

        return (
            <>
                <div className="space-y-3">
                    {/* Main Fields Section - No wrapper card, parent already has one */}
                    <div className="grid grid-cols-1">
                        {sortedMainFields.map(field => renderField(field))}
                    </div>

                    {/* Array Fields Section (Tables like Items) */}
                    {arrayFields.map(field => renderField(field))}
                </div>

                {showDeleteModal && deletingRowIndex && (
                    <DeleteRowModal
                        open={showDeleteModal}
                        onClose={() => {
                            setShowDeleteModal(false);
                            setDeletingRowIndex(null);
                        }}
                        onConfirm={handleRemoveRow}
                    />
                )}
            </>
        );
    }

    // Multiple items - display each as separate card
    return (
        <>
            <div className="space-y-8">
                {data.map((item, index) => {
                // Get fields from schema if available, otherwise fallback to data keys
                let allFields: string[] = [];
                if (schema) {
                    // Use only fields from schema - strict mode
                    allFields = extractFieldsFromSchema(schema);
                } else {
                    // Fallback to data keys only when no schema exists
                    allFields = Object.keys(item).filter(key =>
                        key !== 'id' &&
                        !(/^\d+$/.test(key)) // Skip numeric field names like "0", "1", etc.
                    );
                }

                // Separate array fields from regular fields using schema
                const mainFields = allFields.filter(key => {
                    if (schema) {
                        return !isArrayFieldInSchema(key, schema);
                    }
                    return !Array.isArray(item[key]);
                });

                // Sort main fields by category for better organization
                // Filter to show only required fields in UI
                const sortedMainFields = sortFieldsByCategory(mainFields, schema, true);

                const arrayFields = allFields.filter(key => {
                    if (schema) {
                        return isArrayFieldInSchema(key, schema);
                    }
                    return Array.isArray(item[key]);
                });

                const lineItems = item.lineItems || [];
                const hasLineItemsField = Array.isArray(item.lineItems);
                const lineItemHeaders = lineItems.length > 0 ? Object.keys(lineItems[0]).filter(key => key !== 'id') : [];
                const lineItemsFieldKey = `${item.id}-lineItems`;
                const newLineItemColumnName = arrayFieldColumnInputs[lineItemsFieldKey] ?? '';
                const lineItemError = arrayFieldErrors[lineItemsFieldKey];
                const hasLineItemId = lineItems.some(row => Object.prototype.hasOwnProperty.call(row, 'id'));

                const handleAddLineItemRow = () => {
                    const newRow: Record<string, any> = {};
                    if (hasLineItemId || lineItems.length === 0) {
                        newRow.id = Date.now();
                    }
                    lineItemHeaders.forEach(header => {
                        newRow[header] = '';
                    });
                    const updatedLineItems = [...lineItems, newRow];
                    onDataChange(item.id, 'lineItems', updatedLineItems);
                    setArrayFieldErrors(prev => ({ ...prev, [lineItemsFieldKey]: '' }));
                };

                const handleRemoveLineItemRow = (rowIndex: number) => {
                    const updatedLineItems = lineItems.filter((_, idx) => idx !== rowIndex);
                    onDataChange(item.id, 'lineItems', updatedLineItems);
                };

                const handleAddLineItemColumn = () => {
                    const trimmedName = newLineItemColumnName.trim();
                    if (!trimmedName) {
                        setArrayFieldErrors(prev => ({ ...prev, [lineItemsFieldKey]: 'กรุณาระบุชื่อคอลัมน์' }));
                        return;
                    }
                    if (lineItemHeaders.some(header => header.toLowerCase() === trimmedName.toLowerCase())) {
                        setArrayFieldErrors(prev => ({ ...prev, [lineItemsFieldKey]: 'มีคอลัมน์ชื่อนี้อยู่แล้ว' }));
                        return;
                    }
                    let updatedLineItems: Record<string, any>[];
                    if (lineItems.length === 0) {
                        const baseRow: Record<string, any> = {};
                        baseRow.id = Date.now();
                        baseRow[trimmedName] = '';
                        updatedLineItems = [baseRow];
                    } else {
                        updatedLineItems = lineItems.map(row => ({
                            ...row,
                            [trimmedName]: row[trimmedName] ?? ''
                        }));
                    }
                    onDataChange(item.id, 'lineItems', updatedLineItems);
                    setArrayFieldColumnInputs(prev => ({ ...prev, [lineItemsFieldKey]: '' }));
                    setArrayFieldErrors(prev => ({ ...prev, [lineItemsFieldKey]: '' }));
                };

                    return (
                        <div key={item.id} className="border border-gray-200 rounded-lg overflow-hidden">
                        {/* Document Header */}
                        <div className="bg-gray-50 px-6 py-3 border-b border-gray-200">
                            <h4 className="text-lg font-semibold text-gray-800">Document {index + 1}</h4>
                        </div>
                        
                        {/* Main Fields */}
                        <div className="p-6 bg-white">
                            <div className="grid grid-cols-1 gap-y-4">
                                {sortedMainFields
                                    .filter(field => !shouldHideField(field))
                                    .map(field => (
                                    <div key={`field-${item.id}-${field}`}>
                                        <label className="block text-sm font-medium text-gray-600 mb-1.5">
                                            {field}
                                            {isFieldRequired(field) && <span className="text-red-500 ml-1">*</span>}
                                        </label>
                                        <div className={`bg-gray-50 border border-gray-200 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-colors ${validationErrors.has(field) ? 'border-red-500' : ''}`}>
                                            <EditableField
                                                key={`editable-${item.id}-${field}`}
                                                fieldId={`${item.id}-${field}`}
                                                value={item[field]}
                                                onChange={(newValue) => onDataChange(item.id, field, newValue)}
                                                hasError={validationErrors.has(field)}
                                                fieldName={field}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Array Fields Section (Tables like lineItems, Items) */}
                            {arrayFields.map(arrayFieldName => {
                                const arrayFieldValue = item[arrayFieldName];
                                if (!Array.isArray(arrayFieldValue) || arrayFieldValue.length === 0) {
                                    return null; // Skip empty arrays
                                }

                                const headers = Object.keys(arrayFieldValue[0]).filter(key => key !== 'id');
                                const fieldKey = `${item.id}-${arrayFieldName}`;
                                const hasIdField = Object.prototype.hasOwnProperty.call(arrayFieldValue[0], 'id');

                                return (
                                    <div key={fieldKey} className="mt-6">
                                        <h5 className="text-md font-semibold text-gray-700 mb-3">{arrayFieldName}</h5>
                                        <div className="border border-gray-200 rounded-lg overflow-hidden">
                                            <div className="overflow-x-auto scrollbar-hide">
                                                <table className="w-full text-sm">
                                                    <thead className="bg-gray-50">
                                                        <tr>
                                                            {headers.map(header => (
                                                                <th key={header} className="px-1.5 py-1.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                                                    {header}
                                                                </th>
                                                            ))}
                                                            <th className="px-1.5 py-2 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider w-20">ลบ</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="bg-white divide-y divide-gray-200">
                                                        {arrayFieldValue.map((row, rowIndex) => (
                                                            <tr key={rowIndex} className="hover:bg-gray-50">
                                                                {headers.map(header => (
                                                                    <td key={header} className="px-1.5 py-1.5 text-xs font-normal">
                                                                        <EditableField
                                                                            value={row[header]}
                                                                            onChange={(newValue) => {
                                                                                const updatedArray = [...arrayFieldValue];
                                                                                updatedArray[rowIndex] = { ...row, [header]: newValue };
                                                                                onDataChange(item.id, arrayFieldName, updatedArray);
                                                                            }}
                                                                            inTable={true}
                                                                        />
                                                                    </td>
                                                                ))}
                                                                <td className="px-1.5 py-1.5 text-center">
                                                                    <button
                                                                        onClick={() => {
                                                                            setDeletingRowIndex({
                                                                                fieldName: arrayFieldName,
                                                                                index: rowIndex,
                                                                                onDelete: () => {
                                                                                    const updatedArray = arrayFieldValue.filter((_, idx) => idx !== rowIndex);
                                                                                    onDataChange(item.id, arrayFieldName, updatedArray);
                                                                                }
                                                                            });
                                                                            setShowDeleteModal(true);
                                                                        }}
                                                                        className="text-red-600 hover:text-white hover:bg-black transition-colors p-1.5 rounded"
                                                                    >
                                                                        <TrashIcon className="w-4 h-4" />
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex justify-end">
                                                <button
                                                    onClick={() => {
                                                        const newRow: Record<string, any> = {};
                                                        if (hasIdField || arrayFieldValue.length === 0) {
                                                            newRow.id = Date.now();
                                                        }
                                                        headers.forEach(header => {
                                                            newRow[header] = '';
                                                        });
                                                        const updatedArray = [...arrayFieldValue, newRow];
                                                        onDataChange(item.id, arrayFieldName, updatedArray);
                                                    }}
                                                    className="flex items-center gap-2 px-4 py-2 bg-black text-white text-sm font-medium rounded-lg hover:bg-gray-800 transition-colors"
                                                >
                                                    <PlusIcon className="w-4 h-4" />
                                                    เพิ่มแถว
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    );
                })}
            </div>

            {showDeleteModal && deletingRowIndex && (
                <DeleteRowModal
                    open={showDeleteModal}
                    onClose={() => {
                        setShowDeleteModal(false);
                        setDeletingRowIndex(null);
                    }}
                    onConfirm={handleRemoveRow}
                />
            )}
        </>
    );

};


// SpinnerIcon component for save button
const SpinnerIcon: React.FC = () => (
    <svg className="animate-spin h-5 w-5 text-gray-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);

// Document Navigation Bar component
const DocumentNavigationBar: React.FC<{
  currentIndex: number;
  totalDocuments: number;
  onPrevious: () => void;
  onNext: () => void;
  hasUnsavedChanges: boolean;
}> = ({ currentIndex, totalDocuments, onPrevious, onNext, hasUnsavedChanges }) => {
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < totalDocuments - 1;

  const handleNavigation = (callback: () => void) => {
    if (hasUnsavedChanges) {
      const confirmed = window.confirm('คุณมีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก ต้องการไปต่อโดยไม่บันทึกหรือไม่?');
      if (!confirmed) return;
    }
    callback();
  };

  return (
    <div className="flex items-center justify-center gap-3 mb-3">
      <button
        onClick={() => handleNavigation(onPrevious)}
        disabled={!hasPrev}
        className="flex items-center justify-center gap-1.5 w-[40px] sm:w-[85px] px-2.5 py-1.5 sm:px-2 sm:py-1.5 bg-white rounded-lg shadow-sm border border-gray-200 text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed enabled:hover:bg-gray-50 enabled:hover:border-gray-300 enabled:text-gray-700 text-gray-500"
      >
        <ChevronLeftIcon className="w-4 h-4" />
        <span className="hidden sm:inline">ก่อนหน้า</span>
      </button>

      <div className="flex items-center gap-1.5 text-gray-700">
        <span className="text-xl font-semibold text-right min-w-[3ch] tabular-nums">{currentIndex + 1}</span>
        <span className="text-gray-400 text-xl">/</span>
        <span className="text-xl font-semibold text-gray-500 text-left min-w-[3ch] tabular-nums">{totalDocuments}</span>
      </div>

      <button
        onClick={() => handleNavigation(onNext)}
        disabled={!hasNext}
        className="flex items-center justify-center gap-1.5 w-[40px] sm:w-[85px] px-2.5 py-1.5 sm:px-2 sm:py-1.5 bg-white rounded-lg shadow-sm border border-gray-200 text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed enabled:hover:bg-gray-50 enabled:hover:border-gray-300 enabled:text-gray-700 text-gray-500"
      >
        <span className="hidden sm:inline">ถัดไป</span>
        <ChevronRightIcon className="w-4 h-4" />
      </button>
    </div>
  );
};

// Memoized component for document name field to prevent re-render on tab change
const DocumentNameField = memo<{
  documentName: string;
  onStartEdit: () => void;
}>(({ documentName, onStartEdit }) => (
  <div
    className="flex-1 font-semibold text-gray-800 cursor-text hover:bg-gray-50 border border-gray-200 hover:border-gray-300 rounded px-2 py-1.5 transition-colors relative group bg-gray-50/50 text-base truncate"
    onClick={onStartEdit}
  >
    <span className="truncate block pr-8" title={`${documentName} (คลิกเพื่อแก้ไข)`}>{documentName}</span>
    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none">
      <EditIcon />
    </span>
  </div>
));

DocumentNameField.displayName = 'DocumentNameField';

const formatDateToDDMMYYYY = (input: string): string => {
  if (!input) return '-';

  let parsedDate: Date | null = null;

  if (input.includes('-') && input.includes('/')) {
    const [datePart, timePart] = input.split(' - ');
    if (datePart) {
      const [day, month, year] = datePart.split('/').map(Number);
      const [hour = 0, minute = 0] = (timePart || '').split(':').map(Number);
      if (!Number.isNaN(day) && !Number.isNaN(month) && !Number.isNaN(year)) {
        parsedDate = new Date(year, month - 1, day, hour, minute);
      }
    }
  }

  if (!parsedDate) {
    const fallback = new Date(input);
    if (!Number.isNaN(fallback.getTime())) {
      parsedDate = fallback;
    }
  }

  if (!parsedDate) return input;

  const day = String(parsedDate.getDate()).padStart(2, '0');
  const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
  const year = parsedDate.getFullYear();

  return `${day}/${month}/${year}`;
};

const escapeCsvValue = (value: any): string => {
  if (value === null || value === undefined) return '';
  const stringValue = String(value);
  const escaped = stringValue.replace(/"/g, '""');
  return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
};

const EditDocumentPage: React.FC<EditDocumentPageProps> = ({ document: initialDocument, user, workspace, workspaceId, onBack, onForceBack, onSave, onUpdateDocumentMetadata, onUpdateAllDocuments, onSetDirty, onShowToast, t, onLogout, credits, allDocuments, currentIndex, onNavigate, sessionNewDocs, sessionProcessedDocs, viewedDocs }) => {
  type SpreadsheetRow = {
    id: string;
    fileName: string;
    lastModified: string;
    column1: string;
    column2: string;
    column3: string;
    column4: string;
    column5: string;
    column6: string;
    column7Data: string[] | null;
  };
  const [docState, setDocState] = useState(initialDocument);
  const [scannedData, setScannedData] = useState<ScannedDataItem[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving'>('idle');
  const [isLoadingOcrData, setIsLoadingOcrData] = useState(true);
  const [isEditingName, setIsEditingName] = useState(false);
  const [documentName, setDocumentName] = useState(initialDocument.name);
  const spreadsheetFontFamily = '"Arial", sans-serif';
  const spreadsheetFontSize = 12;
  const spreadsheetLineHeight = 1.2;
  const spreadsheetRowHeight = Math.round(spreadsheetFontSize * spreadsheetLineHeight * 3 + 16);
  const spreadsheetHeaderHeight = 40;
  const spreadsheetCellBorderColor = 'rgba(148, 163, 184, 0.35)';

  const [viewMode, setViewMode] = useState<'input' | 'spreadsheet'>('input');
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [editingCell, setEditingCell] = useState<{ rowId: string; columnKey: keyof SpreadsheetRow } | null>(null);
  const [tableModalState, setTableModalState] = useState<{
    isOpen: boolean;
    rowData: SpreadsheetRow | null;
    tableData: string[] | null;
  }>({
    isOpen: false,
    rowData: null,
    tableData: null
  });
  const [spreadsheetData, setSpreadsheetData] = useState<SpreadsheetRow[]>(() => {
    const pad = (value: number) => String(value).padStart(2, '0');
    return Array.from({ length: 5 }, (_, index) => {
      const rowNumber = index + 1;
      return {
        id: `mock-${rowNumber}`,
        fileName: `Mock Document ${rowNumber}.pdf`,
        lastModified: `${pad(rowNumber)}/01/2025`,
        column1: `Cell${rowNumber}-1`,
        column2: `Cell${rowNumber}-2`,
        column3: `Cell${rowNumber}-3`,
        column4: `Cell${rowNumber}-4`,
        column5: `Cell${rowNumber}-5`,
        column6: `Cell${rowNumber}-6`,
        column7Data: rowNumber % 2 === 0 ? null : [`Row ${rowNumber} - item 1`, `Row ${rowNumber} - item 2`]
      };
    });
  });

  const tableContainerHeight = useMemo(() => {
    const bodyHeight = spreadsheetData.length * spreadsheetRowHeight;
    const total = spreadsheetHeaderHeight + bodyHeight;
    return total + 2;
  }, [spreadsheetData.length, spreadsheetRowHeight]);

  const isDownloadDisabled =
    viewMode === 'spreadsheet' ? !Object.values(rowSelection).some(Boolean) : scannedData.length === 0;

  // Check if external user (only declare once)
  const isExternalUser = !!localStorage.getItem('externalToken');
  const debounceTimer = useRef<number | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const initialDocumentIdRef = useRef(initialDocument.documentId);

  const handleUpdateSpreadsheetCell = useCallback(
    (rowId: string, columnKey: keyof SpreadsheetRow, value: string) => {
      setSpreadsheetData(prev =>
        prev.map(row =>
          row.id === rowId
            ? {
                ...row,
                [columnKey]: value
              }
            : row
        )
      );
      setIsDirty(true);
    },
    [setIsDirty]
  );

  const isTextTruncated = useCallback((container: HTMLDivElement | null) => {
    if (!container) return false;
    return (
      container.scrollWidth > container.clientWidth ||
      container.scrollHeight > container.clientHeight
    );
  }, []);

  const editableColumnFactory = useCallback(
    (accessorKey: keyof SpreadsheetRow, header: string, width = 140) =>
      ({
        accessorKey,
        header,
        size: width,
        minSize: Math.min(width, 160),
        Cell: ({ row }) => {
          const value = String(row.original[accessorKey] ?? '');
          const isEditing =
            editingCell?.rowId === row.original.id && editingCell?.columnKey === accessorKey;
          const containerRef = React.useRef<HTMLDivElement | null>(null);
          const cellWrapperRef = React.useRef<HTMLDivElement | null>(null);
          const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);
          const [wasTruncated, setWasTruncated] = useState(false);
          const [overlayRect, setOverlayRect] = useState<{
            top: number;
            left: number;
            width: number;
            height: number;
          } | null>(null);
          const startEditOnEvent = (
            event: React.MouseEvent<HTMLDivElement> | React.PointerEvent<HTMLDivElement>
          ) => {
            if ('button' in event && event.button !== undefined && event.button !== 0) {
              return;
            }
            event.stopPropagation();
            if (!isEditing) {
              setEditingCell({ rowId: row.original.id, columnKey: accessorKey });
            }
          };
          const autoResizeTextarea = useCallback(() => {
            if (!textareaRef.current) return;
            const el = textareaRef.current;
            el.style.height = 'auto';
            const measuredHeight = Math.max(el.scrollHeight, spreadsheetRowHeight);
            el.style.height = `${measuredHeight}px`;
            setOverlayRect(prev => (prev ? { ...prev, height: measuredHeight } : prev));
          }, [spreadsheetRowHeight]);

          React.useEffect(() => {
            if (!isEditing) {
              setWasTruncated(isTextTruncated(containerRef.current));
            }
          }, [isEditing, value]);

          useLayoutEffect(() => {
            if (!isEditing) {
              setOverlayRect(null);
              return;
            }

            const cellElement = cellWrapperRef.current?.closest('.MuiTableCell-root') as HTMLElement | null;
            if (!cellElement) {
              setOverlayRect(null);
              return;
            }

            const updateOverlayRect = () => {
              const rect = cellElement.getBoundingClientRect();
              setOverlayRect(prev => {
                const height = prev?.height ?? rect.height;
                if (
                  prev &&
                  prev.top === rect.top &&
                  prev.left === rect.left &&
                  prev.width === rect.width &&
                  prev.height === height
                ) {
                  return prev;
                }
                return {
                  top: rect.top,
                  left: rect.left,
                  width: rect.width,
                  height
                };
              });
            };

            updateOverlayRect();

            const tableContainer = cellElement.closest('.MuiTableContainer-root') as HTMLElement | null;

            window.addEventListener('resize', updateOverlayRect);
            window.addEventListener('scroll', updateOverlayRect, true);
            tableContainer?.addEventListener('scroll', updateOverlayRect);

            return () => {
              window.removeEventListener('resize', updateOverlayRect);
              window.removeEventListener('scroll', updateOverlayRect, true);
              tableContainer?.removeEventListener('scroll', updateOverlayRect);
            };
          }, [isEditing]);

          React.useEffect(() => {
            if (isEditing && overlayRect) {
              autoResizeTextarea();
            }
          }, [autoResizeTextarea, isEditing, overlayRect]);

          React.useEffect(() => {
            if (!isEditing) return;

            const handlePointerDownOutside = (event: PointerEvent) => {
              const target = event.target as Node;
              if (textareaRef.current && textareaRef.current.contains(target)) {
                return;
              }
              if (cellWrapperRef.current && cellWrapperRef.current.contains(target)) {
                return;
              }
              setEditingCell(null);
            };

            window.addEventListener('pointerdown', handlePointerDownOutside, true);
            return () => {
              window.removeEventListener('pointerdown', handlePointerDownOutside, true);
            };
          }, [isEditing]);

          React.useEffect(() => {
            if (isEditing && textareaRef.current) {
              const el = textareaRef.current;
              el.focus({ preventScroll: true });
              el.setSelectionRange(el.value.length, el.value.length);
            }
          }, [isEditing, overlayRect, value]);

          const textareaOverlay =
            isEditing && overlayRect
              ? ReactDOM.createPortal(
                  <textarea
                    ref={textareaRef}
                    value={value}
                    onChange={(event) =>
                      handleUpdateSpreadsheetCell(row.original.id, accessorKey, event.target.value)
                    }
                    onInput={autoResizeTextarea}
                    onBlur={(event) => {
                      handleUpdateSpreadsheetCell(row.original.id, accessorKey, event.target.value);
                      setEditingCell(null);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault();
                        setEditingCell(null);
                      }
                      if (event.key === 'Tab') {
                        event.stopPropagation();
                      }
                    }}
                    wrap="soft"
                    style={{
                      position: 'fixed',
                      top: overlayRect.top,
                      left: overlayRect.left,
                      width: overlayRect.width,
                      height: overlayRect.height,
                      minHeight: `${spreadsheetRowHeight}px`,
                      boxSizing: 'border-box',
                      padding: '4px',
                      fontFamily: spreadsheetFontFamily,
                      fontSize: `${spreadsheetFontSize}px`,
                      lineHeight: spreadsheetLineHeight,
                      backgroundColor: '#ffffff',
                      border: '1px solid rgba(99, 102, 241, 0.4)',
                      borderRadius: wasTruncated ? 12 : 6,
                      resize: 'none',
                      zIndex: 2000,
                      boxShadow: wasTruncated
                        ? '0 18px 36px rgba(15, 23, 42, 0.18)'
                        : '0 8px 16px rgba(15, 23, 42, 0.12)',
                      overflow: 'hidden',
                      color: '#111827'
                    }}
                  />,
                  document.body
                )
              : null;

          return (
            <>
              <div
                role="presentation"
                ref={cellWrapperRef}
                style={{ position: 'relative', height: '100%', cursor: 'text' }}
                onPointerDown={startEditOnEvent}
                onClick={(event) => {
                  startEditOnEvent(event);
                }}
              >
                <div
                  ref={containerRef}
                  style={{
                    display: isEditing ? 'none' : '-webkit-box',
                    WebkitLineClamp: 1,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    fontFamily: spreadsheetFontFamily,
                    fontSize: `${spreadsheetFontSize}px`,
                    lineHeight: spreadsheetLineHeight,
                    padding: '4px',
                    minHeight: `${spreadsheetRowHeight}px`,
                    color: '#111827',
                    boxSizing: 'border-box'
                  }}
                >
                  {value || '\u00A0'}
                </div>
                {isEditing && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      border: '1px solid rgba(99, 102, 241, 0.3)',
                      borderRadius: wasTruncated ? 12 : 6,
                      pointerEvents: 'none'
                    }}
                  />
                )}
              </div>
              {textareaOverlay}
            </>
          );
        }
      }) satisfies MRT_ColumnDef<SpreadsheetRow>,
    [
      editingCell,
      handleUpdateSpreadsheetCell,
      isTextTruncated,
      spreadsheetFontFamily,
      spreadsheetFontSize,
      spreadsheetLineHeight,
      spreadsheetRowHeight
    ]
  );

  const spreadsheetColumns = useMemo<MRT_ColumnDef<SpreadsheetRow>[]>(() => {
    return [
      editableColumnFactory('fileName', 'ชื่อไฟล์', 220),
      editableColumnFactory('lastModified', 'แก้ไขล่าสุด', 140),
      editableColumnFactory('column1', 'COLUMN1'),
      editableColumnFactory('column2', 'COLUMN2'),
      editableColumnFactory('column3', 'COLUMN3'),
      editableColumnFactory('column4', 'COLUMN4'),
      editableColumnFactory('column5', 'COLUMN5'),
      editableColumnFactory('column6', 'COLUMN6'),
      {
        accessorKey: 'column7Data',
        header: 'COLUMN7',
        size: 120,
        enableResizing: false,
        muiTableHeadCellProps: {
          sx: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            height: `${spreadsheetHeaderHeight}px`,
            padding: '8px 4px',

            // จัดแนว nested div สำหรับ COLUMN7
            '& .Mui-TableHeadCell-Content': {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              height: '100%'
            },

            '& .Mui-TableHeadCell-Content-Labels': {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1
            },

            '& .Mui-TableHeadCell-Content-Wrapper': {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '100%'
            }
          }
        },
        Cell: ({ row }) => {
          const data = row.original.column7Data;
          const isDisabled = !data || data.length === 0;
          return (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                if (isDisabled) {
                  return;
                }
                // Open Table Details Modal
                setTableModalState({
                  isOpen: true,
                  rowData: row.original,
                  tableData: data
                });
              }}
              disabled={isDisabled}
              className={`inline-flex items-center justify-center rounded-lg border transition-all ${
                isDisabled
                  ? 'cursor-not-allowed border-slate-200 text-slate-300 bg-slate-100'
                  : 'border-slate-300 text-slate-500 hover:text-indigo-600 hover:border-indigo-400 hover:bg-indigo-50 active:bg-indigo-100'
              }`}
              style={{
                width: 32,
                height: 32,
                padding: 0
              }}
              aria-label={isDisabled ? 'ไม่มีตารางข้อมูล' : 'ดูรายละเอียดตาราง'}
            >
              <TableIcon className="w-4 h-4" />
            </button>
          );
        }
      } satisfies MRT_ColumnDef<SpreadsheetRow>
    ];
  }, [editableColumnFactory]);

  // Debug: Log document and workspace data
  useEffect(() => {
    console.log('[EditDocumentPage] Header Debug:', {
      initialDocument,
      headerTitle: initialDocument.projectName,
      documentName: initialDocument.name,
      workspaceId,
      workspace
    });
  }, [initialDocument, workspace, workspaceId]);

  // Capture viewedDocs snapshot when entering EditPage
  const initialViewedDocsRef = useRef<Set<string>>(new Set());

  // Initialize snapshot on mount
  React.useEffect(() => {
    if (initialViewedDocsRef.current.size === 0 && viewedDocs) {
      initialViewedDocsRef.current = new Set(viewedDocs);
      console.log('[EditPage] Snapshot viewedDocs:', Array.from(initialViewedDocsRef.current));
    }
  }, [viewedDocs]);

  // Check if document is new (for badge)
  const isNewDocument = React.useMemo(() => {
    if (!initialDocument.documentId) return false;
    const docId = initialDocument.documentId;
    const inSessionNew = sessionNewDocs?.has(docId) || false;
    const inProcessed = sessionProcessedDocs?.has(docId) || false;

    // Check if was already viewed BEFORE entering EditPage this session
    const wasViewedBeforeEntry = initialViewedDocsRef.current.has(docId);

    // Show badge if: (new OR processed) AND not viewed before entering EditPage
    const isNew = (inSessionNew || inProcessed) && !wasViewedBeforeEntry;

    console.log('[EditPage] isNew check:', {
      docId,
      inSessionNew,
      inProcessed,
      wasViewedBeforeEntry,
      isNew
    });
    return isNew;
  }, [initialDocument.documentId, sessionNewDocs, sessionProcessedDocs]);
  
  // State for external integration
  const [docCode, setDocCode] = useState('TIV');
  const [serverKey, setServerKey] = useState('c47eb348-441f-435f-a0e0-7a2fbd1491fb');
  const [hasSuccessfulSend, setHasSuccessfulSend] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isDocumentLocked, setIsDocumentLocked] = useState(false);
  const [projectSchema, setProjectSchema] = useState<any>(null);
  const [validationErrors, setValidationErrors] = useState<Set<string>>(new Set());
  const [abbToken, setAbbToken] = useState<string | null>(null);
  const [abbConfirmAnchor, setAbbConfirmAnchor] = useState<HTMLElement | null>(null);
  const [validationErrorModal, setValidationErrorModal] = useState<{ open: boolean; missingFields: string[] }>({
    open: false,
    missingFields: []
  });

  // Check if document was already submitted to ABB
  React.useEffect(() => {
    const abbSubmittedAt = (initialDocument as any).abbSubmittedAt;
    if (abbSubmittedAt) {
      console.log('📋 Document was already submitted to ABB at:', abbSubmittedAt);
      console.log('🔒 Locking document (read-only mode)');
      setIsDocumentLocked(true);
      setHasSuccessfulSend(true);
    }
  }, [initialDocument]);

  // Debug user object
  // Check if user logged in via external token (not just sellerId existence)
  const hasExternalToken = !!localStorage.getItem('externalToken');
  
  console.log('=== EditDocumentPage Debug ===');
  console.log('User object:', user);
  console.log('User sellerId:', user?.sellerId);
  console.log('Type of sellerId:', typeof user?.sellerId);
  console.log('Has external token in localStorage:', hasExternalToken);
  console.log('Is external user?:', hasExternalToken);
  console.log('==============================');
  
  // isExternalUser already declared above

  // Ref to track last loaded document ID to prevent duplicate fetches
  const lastLoadedDocIdRef = useRef<string | null>(null);

  useEffect(() => {
    // Prevent duplicate API calls for the same document
    if (lastLoadedDocIdRef.current === initialDocument.documentId) {
      console.log('⚠️ Skipping duplicate OCR fetch for documentId:', initialDocument.documentId);
      return;
    }

    // Load OCR results from API
    const loadOcrResults = async () => {
      console.log('🔄 Loading OCR results for documentId:', initialDocument.documentId);
      lastLoadedDocIdRef.current = initialDocument.documentId;
      setIsLoadingOcrData(true);
      try {
        const response = await apiService.getDocumentOcrResults(initialDocument.documentId);

        if (response) {
          // Check if response has success:false (error case)
          if (response.success === false) {
            setScannedData([]);
            setProjectSchema(null);
            return;
          }

          // Store schema from response
          if (response.schema) {
            setProjectSchema(response.schema);
          } else {
            setProjectSchema(null);
          }

          let rawOcrData = null;

          // Extract the actual OCR data from various response formats
          if (response.data && response.data.data !== undefined) {
            // Handle nested data.data structure while preserving metadata
            const { data: nestedData, ...meta } = response.data;
            rawOcrData = {
              ...meta,
              data: nestedData
            };
          } else if (response.data) {
            rawOcrData = response.data;
          } else if (response.extractedData) {
            rawOcrData = response.extractedData;
          } else if (typeof response === 'object' && !response.success) {
            rawOcrData = response;
          }

          if (rawOcrData) {
            let transformedData;

            // Check if we have schema with extractable fields
            const hasValidSchema = response.schema && (
              Array.isArray(response.schema) ||
              Array.isArray(response.schema?.fields) ||
              response.schema?.properties ||
              (typeof response.schema === 'object' && Object.keys(response.schema).length > 0)
            );

            // If we have schema, use it to map data
            if (hasValidSchema) {
              transformedData = mapDataToSchema(rawOcrData, response.schema);

              // If mapping resulted in only id field (failed), fallback to old method
              const mappedKeys = Object.keys(transformedData[0] || {});

              if (mappedKeys.length <= 1) {
                transformedData = transformOcrDataToUiFormat(rawOcrData);
              }
            } else {
              // Fallback to old transformation
              transformedData = transformOcrDataToUiFormat(rawOcrData);
            }

            // Apply default values for ABB project (external users)
            if (transformedData.length > 0) {
              transformedData = transformedData.map(item =>
                applyDefaultValues(item, isExternalUser)
              );
            }

            setScannedData(transformedData);

            // Store OCR data in document for consistency with spreadsheet view
            if (allDocuments && allDocuments.length > 0) {
              const currentDocIndex = allDocuments.findIndex(d => d.documentId === initialDocument.documentId);
              if (currentDocIndex !== -1 && onUpdateAllDocuments) {
                const updatedDocs = [...allDocuments];
                updatedDocs[currentDocIndex] = {
                  ...updatedDocs[currentDocIndex],
                  rawOcrData: rawOcrData,
                  ocrData: transformedData[0] || {},
                  schema: response.schema
                };
                onUpdateAllDocuments(updatedDocs);
              }
            }
          } else {
            // No OCR data available
            setScannedData([]);
          }
        } else {
          // No response data
          setScannedData([]);
          setProjectSchema(null);
        }
      } catch (error) {
        console.error('Failed to load OCR results:', error);
        // Check if it's a 404 error (no OCR results yet)
        if (error.response?.status === 404) {
          console.log('No OCR results found for this document yet');
        }
        setScannedData([]);
      } finally {
        setIsLoadingOcrData(false);
      }
    };

    loadOcrResults();
  }, [initialDocument.documentId]);

  useEffect(() => {
    // Only update document name if document actually changed (different documentId)
    // This prevents flickering when parent re-renders due to tab changes
    if (initialDocument.documentId !== initialDocumentIdRef.current) {
      initialDocumentIdRef.current = initialDocument.documentId;
      setDocumentName(initialDocument.name);
      setDocState(initialDocument);
    }
  }, [initialDocument.documentId, initialDocument.name, initialDocument]);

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

  // Track if ABB token has been loaded to prevent duplicate calls
  const abbTokenLoadedRef = useRef(false);

  // Load ABB token for external users and auto-fill token field
  useEffect(() => {
    const loadAbbToken = async () => {
      // Skip if not external user or already loaded
      if (!isExternalUser || abbTokenLoadedRef.current) return;

      // Skip if no scanned data yet
      if (scannedData.length === 0) return;

      try {
        console.log('🔐 Loading ABB token for external user...');
        abbTokenLoadedRef.current = true; // Mark as loaded to prevent duplicate calls

        const abbAuth = await apiService.getABBToken();
        const token = abbAuth.token;

        if (token) {
          console.log('✅ ABB token loaded:', token.substring(0, 50) + '...');
          setAbbToken(token);

          // Auto-fill token field in scannedData
          setScannedData(prevData => {
            if (prevData.length > 0) {
              const updatedData = [...prevData];
              if (updatedData[0]) {
                updatedData[0] = {
                  ...updatedData[0],
                  token: token
                };
              }
              return updatedData;
            }
            return prevData;
          });
        }
      } catch (error) {
        console.error('❌ Failed to load ABB token:', error);
        abbTokenLoadedRef.current = false; // Reset on error to allow retry
      }
    };

    loadAbbToken();
  }, [isExternalUser, scannedData.length]);

  // Memoize callback to prevent re-render
  const handleStartEditName = useCallback(() => {
    setIsEditingName(true);
  }, []);

  const handleNameSave = async () => {
    setIsEditingName(false);
    if (documentName !== docState.name && documentName.trim() !== '') {
      try {
        if (!initialDocument.projectId || !initialDocument.documentId) {
          throw new Error('ไม่พบข้อมูลโครงการหรือเอกสาร');
        }
        await apiService.updateDocumentName(initialDocument.projectId, initialDocument.documentId, documentName.trim());
        setDocState(prev => ({ ...prev, name: documentName.trim() }));
        // Update parent component if needed
        onSave({ ...docState, name: documentName.trim() });
      } catch (error) {
        console.error('Failed to update document name:', error);
        alert('Failed to update document name. Please try again.');
        setDocumentName(docState.name); // Revert to original name
      }
    }
  };

  const downloadCSV = () => {
    if (viewMode === 'spreadsheet') {
      const selectedRowIndices = Object.keys(rowSelection).filter(key => rowSelection[key]);
      if (selectedRowIndices.length === 0) {
        alert('กรุณาเลือกเอกสารที่ต้องการดาวน์โหลด');
        return;
      }

      const selectedRows = selectedRowIndices
        .map(index => spreadsheetData[Number(index)])
        .filter(Boolean);

      if (selectedRows.length === 0) {
        alert('ไม่มีข้อมูลสำหรับดาวน์โหลด');
        return;
      }

      const headers = [
        'ชื่อไฟล์',
        'แก้ไขล่าสุด',
        'COLUMN1',
        'COLUMN2',
        'COLUMN3',
        'COLUMN4',
        'COLUMN5',
        'COLUMN6'
      ];

      let csvContent = headers.join(',') + '\n';
      selectedRows.forEach(row => {
        const values = [
          row.fileName,
          row.lastModified,
          row.column1,
          row.column2,
          row.column3,
          row.column4,
          row.column5,
          row.column6
        ].map(escapeCsvValue);
        csvContent += values.join(',') + '\n';
      });

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = window.document.createElement('a');
      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        const filename = `spreadsheet_selection_${new Date().toISOString().split('T')[0]}.csv`;
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        window.document.body.appendChild(link);
        link.click();
        window.document.body.removeChild(link);
      }

      return;
    }

    if (scannedData.length === 0) {
      alert('ไม่มีข้อมูลสำหรับดาวน์โหลด');
      return;
    }

    let csvContent = '';
    const allData: any[] = [];

    scannedData.forEach((item, itemIndex) => {
      const { id, lineItems, ...mainData } = item;

      const row = {
        'รายการที่': itemIndex + 1,
        ...mainData
      };
      allData.push(row);

      if (lineItems && lineItems.length > 0) {
        lineItems.forEach((lineItem, lineIndex) => {
          const { id: lineId, ...lineData } = lineItem;
          const lineRow = {
            'รายการที่': `${itemIndex + 1}.${lineIndex + 1}`,
            ...lineData
          };
          allData.push(lineRow);
        });
      }
    });

    if (allData.length > 0) {
      const headers = Object.keys(allData[0]);
      csvContent = headers.join(',') + '\n';

      allData.forEach(row => {
        const values = headers.map(header => escapeCsvValue(row[header]));
        csvContent += values.join(',') + '\n';
      });
    } else {
      csvContent = 'ไม่มีข้อมูลสำหรับดาวน์โหลด\n';
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = window.document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      const filename = documentName.split('.').slice(0, -1).join('.') || 'document';
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}_scanned_data.csv`);
      link.style.visibility = 'hidden';
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
    }
  };

  // Helper function to convert JSON to CSV
  const jsonToCSV = (data: any): string => {
    // Handle different data structures
    if (Array.isArray(data)) {
      // If data is an array of objects
      if (data.length === 0) return '';
      
      const headers = Object.keys(data[0]);
      const csvHeaders = headers.join(',');
      
      const csvRows = data.map(row => {
        return headers.map(header => {
          const value = row[header];
          // Escape quotes and wrap in quotes if contains comma or quotes
          const escaped = String(value).replace(/"/g, '""');
          return escaped.includes(',') || escaped.includes('"') ? `"${escaped}"` : escaped;
        }).join(',');
      });
      
      return [csvHeaders, ...csvRows].join('\n');
    } else if (typeof data === 'object') {
      // If data is a single object, convert to key-value CSV
      const entries = Object.entries(data);
      const csvContent = entries.map(([key, value]) => {
        const escapedValue = String(value).replace(/"/g, '""');
        return `"${key}","${escapedValue}"`;
      }).join('\n');
      return 'Field,Value\n' + csvContent;
    }
    
    // If data is not an object, return as string
    return String(data);
  };

  // Helper function to convert value to match schema type
  const convertToSchemaType = (value: any, schemaDef: any, fieldName?: string): any => {
    // If value is null or undefined, keep as is
    if (value === null || value === undefined) {
      return value;
    }

    // Special cleanup for vatType field - remove % symbol
    if (fieldName === 'vatType' && typeof value === 'string') {
      value = value.replace(/%/g, '').trim();
    }

    // Get schema type (can be array like ["string", "null"] or single string)
    const schemaTypes = Array.isArray(schemaDef.type) ? schemaDef.type : [schemaDef.type];

    // If null is allowed and value is empty string, convert to null
    if (schemaTypes.includes('null') && value === '') {
      return null;
    }

    // Convert based on primary type (first non-null type)
    const primaryType = schemaTypes.find((t: string) => t !== 'null');

    switch (primaryType) {
      case 'number':
      case 'integer':
        // If already a number, return as is
        if (typeof value === 'number') return value;
        // If empty string, return null
        if (value === '' || value === null || value === undefined) return null;
        // Parse number
        const num = Number(value);
        return isNaN(num) ? null : num;

      case 'boolean':
        // If already boolean, return as is
        if (typeof value === 'boolean') return value;
        // Convert string to boolean
        if (value === 'true' || value === '1' || value === 1) return true;
        if (value === 'false' || value === '0' || value === 0) return false;
        return null;

      case 'string':
        // Convert to string
        return String(value);

      case 'array':
        // If already array, return as is
        if (Array.isArray(value)) return value;
        // If empty string, return empty array
        if (value === '') return [];
        // Otherwise wrap in array
        return [value];

      case 'object':
        // If already object, return as is
        if (typeof value === 'object' && value !== null) return value;
        // Otherwise return null
        return null;

      default:
        // Unknown type, return as is
        return value;
    }
  };

  const handleSendToABB = async (extractedData: any, jobId: string | null = null) => {
    try {

      // Clean data to match schema format exactly
      // Remove duplicate keys (Title Case, snake_case variations) and keep only camelCase schema keys
      let transformedData = JSON.parse(JSON.stringify(extractedData)); // Deep clone

      if (projectSchema) {
        console.log('\n🧹 Cleaning data to match schema...');

        // Get valid schema keys
        let schemaProperties: any = null;
        if (Array.isArray(projectSchema) && projectSchema[0]?.items?.properties) {
          schemaProperties = projectSchema[0].items.properties;
        } else if (projectSchema.items?.properties) {
          schemaProperties = projectSchema.items.properties;
        } else if (projectSchema.properties) {
          schemaProperties = projectSchema.properties;
        }

        if (schemaProperties) {
          const validKeys = Object.keys(schemaProperties);
          console.log('📋 Valid schema keys:', validKeys);

          // Filter data to keep only valid schema keys
          const cleanedData: any = {};
          for (const key of validKeys) {
            if (key in transformedData) {
              cleanedData[key] = transformedData[key];
            }
          }

          // Also check for nested lineItems cleanup
          if (cleanedData.lineItems && Array.isArray(cleanedData.lineItems)) {
            const lineItemsSchema = schemaProperties.lineItems?.items?.properties;
            if (lineItemsSchema) {
              const validLineItemKeys = Object.keys(lineItemsSchema);
              cleanedData.lineItems = cleanedData.lineItems.map((item: any) => {
                const cleanedItem: any = {};
                for (const key of validLineItemKeys) {
                  if (key in item) {
                    cleanedItem[key] = item[key];
                  }
                }
                return cleanedItem;
              });
            }
          }

          // Fix array fields that are empty strings and create default structure
          for (const [key, schemaDef] of Object.entries(schemaProperties)) {
            const fieldSchema = schemaDef as any;

            // Special handling for additionalDataForPDF - create structure with empty values
            if (key === 'additionalDataForPDF' && (cleanedData[key] === '' || !cleanedData[key])) {
              console.log(`🔧 Creating default structure for additionalDataForPDF`);

              // Get the schema structure for array items
              const itemsSchema = fieldSchema.items?.properties;
              if (itemsSchema) {
                const defaultItem: any = {};

                // Create all required keys with empty values
                for (const [itemKey, itemDef] of Object.entries(itemsSchema)) {
                  const itemSchema = itemDef as any;

                  // Determine default value based on type
                  if (itemKey === 'cardList') {
                    defaultItem[itemKey] = []; // Empty array for nested array
                  } else if (itemSchema.type === 'array' || (Array.isArray(itemSchema.type) && itemSchema.type.includes('array'))) {
                    defaultItem[itemKey] = [];
                  } else if (itemSchema.type === 'string' || (Array.isArray(itemSchema.type) && itemSchema.type.includes('string'))) {
                    defaultItem[itemKey] = '';
                  } else if (itemSchema.type === 'number' || (Array.isArray(itemSchema.type) && itemSchema.type.includes('number'))) {
                    defaultItem[itemKey] = null;
                  } else {
                    defaultItem[itemKey] = null;
                  }
                }

                // Set fixed columnFooter
                defaultItem.columnFooter = 'ABB-No|ABB-Issue-Date|DepositNote (Ex-VAT)|LessDepositNote (In-VAT)';

                // Build valueFooter from actual data
                const docID = cleanedData.docID || '';
                const issuedDateTime = cleanedData.issuedDateTime || '';
                const depositNote = '-'; // No data, set to "-"
                const lessDepositNote = '-'; // No data, set to "-"

                defaultItem.valueFooter = `${docID}|${issuedDateTime}|${depositNote}|${lessDepositNote}`;

                console.log(`📋 Generated valueFooter: ${defaultItem.valueFooter}`);

                cleanedData[key] = [defaultItem]; // Array with one default item
                console.log(`✅ Created structure:`, JSON.stringify(cleanedData[key], null, 2));
              } else {
                cleanedData[key] = [];
              }
            }
            // For other array fields, just convert empty string to empty array
            else if (fieldSchema.type === 'array' && cleanedData[key] === '') {
              console.log(`🔧 Converting empty string to array for field: ${key}`);
              cleanedData[key] = [];
            }
            // If it's a union type that includes array (e.g., ["array", "null"])
            else if (Array.isArray(fieldSchema.type) && fieldSchema.type.includes('array') && cleanedData[key] === '') {
              console.log(`🔧 Converting empty string to array for field: ${key} (union type)`);
              cleanedData[key] = [];
            }
          }

          transformedData = cleanedData;
          console.log('✅ Cleaned data:', JSON.stringify(transformedData, null, 2));
          console.log('📊 Keys count: Before =', Object.keys(extractedData).length, ', After =', Object.keys(transformedData).length);
        }
      }

      // Transform vrtSection in lineItems to object format for ABB
      if (transformedData.lineItems && Array.isArray(transformedData.lineItems)) {
        transformedData.lineItems = transformedData.lineItems.map((item: any) => {
          // If vrtSection is a string, convert to object format
          if (item.vrtSection && typeof item.vrtSection === 'string') {
            item.vrtSection = {
              unitPriceIncTax: item.netLineIncludingTax ?? null,
              unitDiscount: null,
              unitDiscountIncTax: null,
              netUnitPrice: null,
              unitTaxCal: null,
              priceAmount: null,
              priceAmountIncTax: null,
              discountAmountIncTax: null,
              brand: "CHANEL",
              category: "Cosmetic & Perfumery Articles",
              categoryCode: "C06",
              descriptionTh: "เครื่องสำอาง",
              descriptionEn: "MIROIR DOUBLE FACETTES"
            };
          }
          // If vrtSection is already an object, ensure all fixed values are set
          else if (item.vrtSection && typeof item.vrtSection === 'object') {
            // Always use netLineIncludingTax if available (including 0), fallback to existing value, then null
            item.vrtSection.unitPriceIncTax = item.netLineIncludingTax ?? item.vrtSection.unitPriceIncTax ?? null;
            // Fix all other fields
            item.vrtSection.brand = "CHANEL";
            item.vrtSection.category = "Cosmetic & Perfumery Articles";
            item.vrtSection.categoryCode = "C06";
            item.vrtSection.descriptionTh = "เครื่องสำอาง";
            item.vrtSection.descriptionEn = "MIROIR DOUBLE FACETTES";
          }

          return item;
        });
      }

      // Add fixed values for hidden fields
      transformedData.docType = 'INV';
      transformedData.docTypeCode = '380';

      // Fix sellerTaxID to hardcoded value
      transformedData.sellerTaxID = '0107557000101';

      console.log('✅ Added fixed values: docType=INV, docTypeCode=380, sellerTaxID=0107557000101');

      console.log('📄 Transformed Data (with vrtSection as object):', JSON.stringify(transformedData, null, 2));

      // Log schema for comparison
      console.log('\n=====================================');
      console.log('📋 SCHEMA COMPARISON');
      console.log('=====================================');
      if (projectSchema) {
        console.log('🔍 Project Schema:');
        console.log(JSON.stringify(projectSchema, null, 2));

        // Extract schema keys for comparison
        let schemaKeys: string[] = [];
        if (Array.isArray(projectSchema) && projectSchema[0]?.items?.properties) {
          schemaKeys = Object.keys(projectSchema[0].items.properties);
        } else if (projectSchema.items?.properties) {
          schemaKeys = Object.keys(projectSchema.items.properties);
        } else if (projectSchema.properties) {
          schemaKeys = Object.keys(projectSchema.properties);
        }

        console.log('\n🔑 Schema Keys:', schemaKeys);
        console.log('🔑 Data Keys:', Object.keys(transformedData));

        // Check missing or extra keys
        const missingKeys = schemaKeys.filter(key => !(key in transformedData));
        const extraKeys = Object.keys(transformedData).filter(key => !schemaKeys.includes(key));

        if (missingKeys.length > 0) {
          console.log('⚠️ Missing keys in data (defined in schema):', missingKeys);
        }
        if (extraKeys.length > 0) {
          console.log('ℹ️ Extra keys in data (not in schema):', extraKeys);
        }

        if (missingKeys.length === 0 && extraKeys.length === 0) {
          console.log('✅ Data structure matches schema perfectly');
        }
      } else {
        console.log('⚠️ No project schema available for comparison');
      }

      // Replace token field in transformedData with jobId (MUST be before base64 encoding)
      transformedData.token = jobId;

      // Convert types to match schema before encoding
      if (projectSchema) {
        let schemaProperties: any = null;
        if (Array.isArray(projectSchema) && projectSchema[0]?.items?.properties) {
          schemaProperties = projectSchema[0].items.properties;
        } else if (projectSchema.items?.properties) {
          schemaProperties = projectSchema.items.properties;
        } else if (projectSchema.properties) {
          schemaProperties = projectSchema.properties;
        }

        if (schemaProperties) {
          console.log('🔄 Converting types to match schema...');

          // Convert top-level fields
          for (const [key, value] of Object.entries(transformedData)) {
            if (key === 'lineItems' || key === 'additionalDataForPDF') continue; // Handle separately

            const schemaDef = schemaProperties[key] as any;
            if (schemaDef) {
              transformedData[key] = convertToSchemaType(value, schemaDef, key);
            }
          }

          // Convert lineItems array
          if (transformedData.lineItems && Array.isArray(transformedData.lineItems)) {
            const lineItemsSchema = schemaProperties.lineItems?.items?.properties;
            if (lineItemsSchema) {
              transformedData.lineItems = transformedData.lineItems.map((item: any) => {
                const convertedItem: any = {};
                for (const [key, value] of Object.entries(item)) {
                  const itemSchemaDef = lineItemsSchema[key] as any;
                  if (itemSchemaDef) {
                    // Handle nested vrtSection
                    if (key === 'vrtSection' && typeof value === 'object' && value !== null) {
                      const vrtSchema = itemSchemaDef.properties;
                      if (vrtSchema) {
                        const convertedVrt: any = {};
                        for (const [vrtKey, vrtValue] of Object.entries(value)) {
                          const vrtSchemaDef = vrtSchema[vrtKey] as any;
                          if (vrtSchemaDef) {
                            convertedVrt[vrtKey] = convertToSchemaType(vrtValue, vrtSchemaDef, vrtKey);
                          } else {
                            convertedVrt[vrtKey] = vrtValue;
                          }
                        }
                        convertedItem[key] = convertedVrt;
                      } else {
                        convertedItem[key] = value;
                      }
                    } else {
                      convertedItem[key] = convertToSchemaType(value, itemSchemaDef, key);
                    }
                  } else {
                    convertedItem[key] = value;
                  }
                }
                return convertedItem;
              });
            }
          }

          console.log('✅ Types converted to match schema');
        }
      }

      // Convert data to base64
      const dataString = JSON.stringify(transformedData);
      const base64Data = btoa(unescape(encodeURIComponent(dataString)));
      
      // Authenticate with ABB API to get fresh token
      console.log('\n=====================================');
      console.log('🔐 STEP 1: ABB Authentication');
      console.log('=====================================');
      setIsAuthenticating(true);
      
      const gwUser = localStorage.getItem('gwUser');
      const gwPass = localStorage.getItem('gwPass');
      console.log('📤 Auth Request:');
      console.log('  - URL: /auth/abb-token (via ConDoc backend)');
      console.log('  - gwUser (will be used as profile_name):', gwUser);
      console.log('  - gwPass:', gwPass ? '***' + gwPass.slice(-4) : 'NOT FOUND');
      
      // getABBToken now uses gwUser/gwPass from localStorage
      const abbAuth = await apiService.getABBToken();
      const externalToken = abbAuth.token;
      
      console.log('📥 Auth Response:');
      console.log('  - Token:', externalToken ? externalToken.substring(0, 50) + '...' : 'NO TOKEN');
      console.log('  - Tax ID:', abbAuth.taxId);
      console.log('  - Full Response:', abbAuth);
      
      setIsAuthenticating(false);
      
      console.log('\n=====================================');
      console.log('📤 STEP 2: Send to ConDoc Backend');
      console.log('=====================================');
      console.log('🔍 Initial Document Object:', initialDocument);
      console.log('📋 Payload Details:');
      console.log('  - Document ID:', initialDocument.documentId);
      console.log('  - Project ID:', initialDocument.projectId);
      console.log('  - Doc Code:', docCode);
      console.log('  - Server Key:', serverKey.substring(0, 20) + '...');
      console.log('  - Profile Name:', 'vendor-pir');
      console.log('  - Action:', 'RECEIVE');
      console.log('  - Version:', 1);
      console.log('  - Extension:', 'json-csv');
      console.log('  - Seller ID:', user.sellerId || 'NONE');
      console.log('  - Token:', externalToken ? 'YES' : 'NO');

      if (!externalToken) {
        throw new Error('Failed to get ABB authentication token');
      }

      // Validate required fields
      if (!initialDocument.projectId) {
        console.error('❌ ERROR: projectId is missing!');
        console.error('Initial Document:', initialDocument);
        throw new Error('Project ID is missing from document');
      }

      if (!initialDocument.documentId) {
        console.error('❌ ERROR: documentId is missing!');
        throw new Error('Document ID is missing');
      }

      const payload = {
        documentId: initialDocument.documentId,
        projectId: initialDocument.projectId,
        file: base64Data,
        docCode: 'TIV', // Fixed value
        serverKey: serverKey,
        profileName: gwUser || 'vendor-pir', // Use gwUser from token, fallback to vendor-pir
        action: 'RECEIVE', // Fixed value
        version: 7, // Fixed value as requested
        extension: 'json-csv', // Fixed value
        token: externalToken,
        sellerId: user.sellerId || ''
      };
      
      console.log('\n📦 Full Payload to Backend:');
      console.log(JSON.stringify(payload, null, 2));
      
      // Show what backend will send to ABB
      console.log('\n🚀 Data that Backend will send to ABB Upload Service:');
      console.log('=====================================');
      console.log('📍 ABB Upload URL: https://dev.netbay.co.th/rd-sp-server-upload/service/upload');
      console.log('\n📋 ABB Upload Payload Format:');
      console.log('{');
      console.log('  "file": "' + base64Data.substring(0, 100) + '..." (base64 data),');
      console.log('  "docCode": "TIV",');
      console.log('  "serverKey": "' + serverKey + '",');
      console.log('  "profileName": "' + (gwUser || 'vendor-pir') + '",');
      console.log('  "action": "RECEIVE",');
      console.log('  "version": 7,');
      console.log('  "extension": "json-csv"');
      console.log('}');
      console.log('\n📎 Headers for ABB Upload:');
      console.log('{');
      console.log('  "Content-Type": "application/json",');
      console.log('  "Authorization": "Bearer ' + externalToken.substring(0, 50) + '..."');
      console.log('}');
      console.log('=====================================\n');
      
      // Call backend API to send data to ABB
      console.log('📡 Calling Backend API...');
      console.log('  - URL: /documents/send-external');
      const response = await apiService.post('/documents/send-external', payload);
      console.log('📥 Backend Response:');
      console.log('  - Status:', response.status || 'SUCCESS');
      console.log('  - Data:', response);
      
      // Check if upload was successful
      if (response && response.response && response.response.status === false) {
        console.log('\n=====================================');
        console.log('⚠️ ABB Upload Failed!');
        console.log('=====================================');
        console.log('❌ ABB API returned status: false');
        console.log('📝 Error message:', response.response.message || 'Unknown error');
        console.log('🛑 Stopping further API calls');
        
        // Show error to user
        alert(`ไม่สามารถส่งข้อมูลไป ABB ได้\n\nสาเหตุ: ${response.response.message || 'Unknown error'}\n\nกรุณาตรวจสอบข้อมูลและลองใหม่อีกครั้ง`);
        
        // Don't proceed with status check and tracking
        return;
      }
      
      console.log('✅ Upload successful, proceeding to status check...');

      // Extract docID from upload response
      let uploadedDocID = '';
      if (response && response.response && response.response.data) {
        uploadedDocID = response.response.data.docID || response.response.data.documentID || '';
        console.log('📋 Extracted docID from upload response:', uploadedDocID);
      } else if (response && response.response && response.response.docID) {
        uploadedDocID = response.response.docID;
        console.log('📋 Extracted docID from upload response:', uploadedDocID);
      }

      // Wait 2 seconds before checking ABB status
      console.log('\n⏳ Waiting 2 seconds before checking ABB status...');
      await new Promise(resolve => setTimeout(resolve, 2000));
      console.log('✅ Wait complete, proceeding to check status');

      // Step 3: Check ABB Status
      console.log('\n=====================================');
      console.log('🔍 STEP 3: Check ABB Status');
      console.log('=====================================');
      
      // Use docID from upload response, fallback to OCR data if not available
      const documentNumber = uploadedDocID || extractedData.docID || extractedData.documentNumber || '';
      const documentIssueDate = extractedData.issuedDateTime || extractedData.documentDate || '';
      
      console.log('📤 Status Check Request:');
      console.log('  - URL: /abb/check-status (via ConDoc backend)');
      console.log('  - Document Number:', documentNumber);
      console.log('  - Document Issue Date:', documentIssueDate);
      console.log('  - Server Key:', serverKey.substring(0, 20) + '...');
      console.log('  - Profile Name (gwUser):', gwUser || 'vendor-pir');
      console.log('  - Token:', externalToken ? 'YES' : 'NO');
      
      const statusPayload = {
        token: externalToken,
        serverKey: serverKey,
        profileName: gwUser || 'vendor-pir', // Use gwUser from token
        documentNumber: documentNumber,
        documentIssueDate: documentIssueDate
      };
      console.log('\n📦 Status Check Payload:');
      console.log(JSON.stringify(statusPayload, null, 2));

      let statusResponse;
      const MAX_RETRIES = 3;
      const RETRY_DELAY = 3000; // 3 seconds between retries

      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
          console.log(`\n🔄 Status Check Attempt ${attempt}/${MAX_RETRIES}`);
          statusResponse = await apiService.checkABBStatus(statusPayload);

          console.log('📥 Status Check Response:');
          console.log('  - Raw Response:', JSON.stringify(statusResponse, null, 2));
          console.log('  - Has data:', !!statusResponse?.data);
          console.log('  - Has documents:', !!statusResponse?.data?.documents);
          console.log('  - Documents length:', statusResponse?.data?.documents?.length || 0);
          console.log('  - Has Tracking ID:', statusResponse && statusResponse.trackingId ? 'YES' : 'NO');

          // Success - break out of retry loop
          console.log('✅ Status check successful');
          break;

        } catch (statusError: any) {
          const is404 = statusError.response?.status === 404 || statusError.response?.data?.code === '404';

          console.log('\n=====================================');
          console.log(`⚠️ ABB Status Check Failed (Attempt ${attempt}/${MAX_RETRIES})`);
          console.log('=====================================');
          console.log('Error status:', statusError.response?.status);
          console.log('Error code:', statusError.response?.data?.code);

          if (is404 && attempt < MAX_RETRIES) {
            console.log('📝 Document not found (404) - Will retry...');
            console.log(`⏳ Waiting ${RETRY_DELAY / 1000} seconds before retry ${attempt + 1}...`);
            await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
            continue; // Try again
          } else if (is404 && attempt === MAX_RETRIES) {
            console.log('📝 Document not found after all retries');
            alert('ไม่พบเอกสารในระบบ ABB หลังจากลองหลายครั้ง\n\nกรุณาตรวจสอบเลขที่เอกสารและวันที่ให้ถูกต้อง');
            console.log('🛑 Stopping process due to status check failure');
            return;
          } else {
            console.log('📝 Status check error:', statusError.response?.data?.message || statusError.message);
            alert(`ไม่สามารถตรวจสอบสถานะเอกสารได้\n\n${statusError.response?.data?.message || statusError.message}`);
            console.log('🛑 Stopping process due to status check failure');
            return;
          }
        }
      }
      
      // Step 4: Add ABB Tracking
      console.log('\n=====================================');
      console.log('📝 STEP 4: Add ABB Tracking - Checking Response');
      console.log('=====================================');
      console.log('Full statusResponse structure:', JSON.stringify(statusResponse, null, 2));

      // Check multiple possible response structures
      const hasDocuments = (
        (statusResponse?.data?.documents && statusResponse.data.documents.length > 0) ||
        (statusResponse?.documents && statusResponse.documents.length > 0) ||
        (Array.isArray(statusResponse?.data) && statusResponse.data.length > 0) ||
        (statusResponse?.data?.trackingId) || // Sometimes response has trackingId directly
        (statusResponse?.trackingId) // Or at root level
      );

      console.log('Condition check - hasDocuments:', hasDocuments);

      if (hasDocuments) {
        console.log('✅ Condition passed - Proceeding with ABB Tracking');

        // Get the first document's trackingId from various possible structures
        let firstDocument;
        if (statusResponse?.data?.documents && statusResponse.data.documents.length > 0) {
          firstDocument = statusResponse.data.documents[0];
          console.log('📋 Found documents in: statusResponse.data.documents');
        } else if (statusResponse?.documents && statusResponse.documents.length > 0) {
          firstDocument = statusResponse.documents[0];
          console.log('📋 Found documents in: statusResponse.documents');
        } else if (Array.isArray(statusResponse?.data) && statusResponse.data.length > 0) {
          firstDocument = statusResponse.data[0];
          console.log('📋 Found documents in: statusResponse.data (array)');
        } else if (statusResponse?.data?.trackingId) {
          firstDocument = statusResponse.data;
          console.log('📋 Using statusResponse.data directly (has trackingId)');
        } else if (statusResponse?.trackingId) {
          firstDocument = statusResponse;
          console.log('📋 Using statusResponse directly (has trackingId)');
        }

        if (!firstDocument) {
          console.error('❌ Could not extract document data from response');
          console.log('Skipping ABB Tracking step');
          return;
        }

        console.log('📄 Using first document from response:');
        console.log('  - Tracking ID:', firstDocument.trackingId);
        console.log('  - Document Number:', firstDocument.documentNumber);
        console.log('  - Document Type Code:', firstDocument.documentTypeCode);
        console.log('  - Document Type Name:', firstDocument.documentTypeName);
        console.log('  - Document Issue Date:', firstDocument.documentIssueDate);
        
        // Use documentIssueDate directly without any format conversion
        const abbDate = firstDocument.documentIssueDate || new Date().toISOString().split('T')[0];

        // Get externalToken for Authorization header
        const externalToken = localStorage.getItem('externalToken');

        // Get jobId for payload token field (abbToken) - jobId only, no fallback
        const abbToken = jobId;

        console.log('🔑 Token Debug:');
        console.log('  - externalToken (for Auth header):', externalToken ? 'EXISTS' : 'NONE');
        console.log('  - jobId/abbToken (for payload token):', abbToken ? abbToken.substring(0, 20) + '...' : 'NONE');

        if (!externalToken) {
          console.error('❌ ERROR: No externalToken for Authorization header!');
          console.error('   localStorage.externalToken:', localStorage.getItem('externalToken'));
          alert('ไม่พบ External Token สำหรับติดตาม ABB\n\nกรุณาตรวจสอบและลองใหม่อีกครั้ง');
          return;
        }

        if (!abbToken) {
          console.error('❌ ERROR: No jobId for payload token!');
          console.error('   jobId:', jobId);
          alert('ไม่พบ Job ID สำหรับติดตาม ABB\n\nกรุณาตรวจสอบและลองใหม่อีกครั้ง');
          return;
        }

        const trackingPayload = {
          abbTrackingId: firstDocument.trackingId,
          abbNo: firstDocument.documentNumber,
          invoiceType: firstDocument.documentTypeCode || 'Invoice',
          abbDate: abbDate,
          abbToken: abbToken, // jobId only for payload token field
          externalToken: externalToken // For Authorization header
        };

        console.log('\n\n');
        console.log('═══════════════════════════════════════════════════════════════');
        console.log('📤 FRONTEND: CALLING /abb/add-tracking');
        console.log('═══════════════════════════════════════════════════════════════');
        console.log('\n🌐 REQUEST URL:', `${import.meta.env.VITE_API_BASE_URL}/abb/add-tracking`);
        console.log('\n📦 FULL PAYLOAD (FRONTEND):');
        console.log(JSON.stringify(trackingPayload, null, 2));
        console.log('\n🔐 AUTHORIZATION HEADER:');
        console.log('  JWT Token from localStorage:', localStorage.getItem('accessToken'));
        console.log('═══════════════════════════════════════════════════════════════\n');

        const trackingResponse = await apiService.addABBTracking(trackingPayload);

        console.log('\n\n');
        console.log('═══════════════════════════════════════════════════════════════');
        console.log('✅ FRONTEND: RECEIVED RESPONSE FROM /abb/add-tracking');
        console.log('═══════════════════════════════════════════════════════════════');
        console.log('\n📥 FULL RESPONSE DATA:');
        console.log(JSON.stringify(trackingResponse, null, 2));
        console.log('═══════════════════════════════════════════════════════════════\n\n');

        // Update document ABB status in database
        console.log('💾 Updating document ABB status in database...');
        try {
          await apiService.updateDocumentABBStatus(
            initialDocument.projectId,
            initialDocument.documentId,
            firstDocument.trackingId
          );
          console.log('✅ Document ABB status updated successfully');

          // Update local document state with abbSubmittedAt to prevent re-submission
          const abbSubmittedAt = new Date().toISOString();
          console.log('📝 Updating local document state with abbSubmittedAt:', abbSubmittedAt);

          // Update initialDocument object (passed by reference, so parent will see the change)
          (initialDocument as any).abbSubmittedAt = abbSubmittedAt;
          (initialDocument as any).abbTrackingId = firstDocument.trackingId;

          // Update docState as well
          setDocState({
            ...docState,
            abbSubmittedAt: abbSubmittedAt,
            abbTrackingId: firstDocument.trackingId
          });

          // Notify parent to update document in cache
          if (onUpdateDocumentMetadata && initialDocument.documentId) {
            onUpdateDocumentMetadata(initialDocument.documentId, {
              abbSubmittedAt: abbSubmittedAt,
              abbTrackingId: firstDocument.trackingId
            });
          }

          console.log('✅ Local document state and parent cache updated with ABB submission info');
        } catch (updateError) {
          console.error('❌ Failed to update document ABB status:', updateError);
          // Don't block the user flow, just log the error
        }

        // Lock document after successful tracking
        console.log('🔒 Locking document after successful ABB submission');
        setHasSuccessfulSend(true);
        setIsDocumentLocked(true);

        // Reset isDirty to prevent confirmation modal when navigating back
        setIsDirty(false);
        onSetDirty(false); // Also notify parent component immediately

        // Navigate back to documents list forcibly (bypass isDirty check)
        console.log('🔙 Navigating back to documents list (force navigation)');
        onForceBack();

        // Show success message via toast after navigation
        if (onShowToast) {
          onShowToast('อัพโหลดข้อมูล ABB สำเร็จ - เอกสารถูกส่งไปยังระบบ ABB เรียบร้อยแล้ว', 'success');
        }
      } else {
        console.log('\n=====================================');
        console.log('⚠️ STEP 4 SKIPPED: Condition not met');
        console.log('=====================================');
        console.log('Condition check results:');
        console.log('  - statusResponse exists:', !!statusResponse);
        console.log('  - statusResponse.data exists:', !!statusResponse?.data);
        console.log('  - statusResponse.data.documents exists:', !!statusResponse?.data?.documents);
        console.log('  - statusResponse.data.documents is array:', Array.isArray(statusResponse?.data?.documents));
        console.log('  - statusResponse.data.documents.length:', statusResponse?.data?.documents?.length || 0);
        console.log('Full statusResponse:', JSON.stringify(statusResponse, null, 2));
      }
      
      console.log('\n=====================================');
      console.log('✅ SUCCESS: All steps completed!');
      console.log('=====================================');
      
    } catch (error) {
      console.log('\n=====================================');
      console.log('❌ ERROR: Failed to send data to ABB');
      console.log('=====================================');
      console.error('🔴 Error Object:', error);
      console.error('🔴 Error Message:', error.message || 'Unknown error');
      console.error('🔴 Error Stack:', error.stack);
      
      if (error.response) {
        console.error('🔴 HTTP Error Response:');
        console.error('  - Status:', error.response.status);
        console.error('  - Status Text:', error.response.statusText);
        console.error('  - Headers:', error.response.headers);
        console.error('  - Data:', error.response.data);
      } else if (error.request) {
        console.error('🔴 Network Error - No response received');
        console.error('  - Request:', error.request);
      }
      
      console.log('=====================================');
      
      // Reset authentication state on error
      setIsAuthenticating(false);
      
      throw error;
    }
  };

  // Validate required fields and return list of missing fields
  const validateRequiredFields = (): { isValid: boolean; missingFields: string[]; missingFieldsSet: Set<string> } => {
    console.log('🔍 Starting required fields validation...');

    // Get required fields from schema
    let requiredFields: string[] = [];
    console.log('📋 Project Schema:', projectSchema);

    if (projectSchema) {
      // Try different schema structures
      if (Array.isArray(projectSchema) && projectSchema[0]?.items && Array.isArray(projectSchema[0].items.required)) {
        requiredFields = projectSchema[0].items.required;
        console.log('✓ Found required fields in projectSchema[0].items.required');
      } else if (projectSchema.items && Array.isArray(projectSchema.items.required)) {
        requiredFields = projectSchema.items.required;
        console.log('✓ Found required fields in projectSchema.items.required');
      } else if (Array.isArray(projectSchema) && projectSchema[0] && Array.isArray(projectSchema[0].required)) {
        requiredFields = projectSchema[0].required;
        console.log('✓ Found required fields in projectSchema[0].required');
      } else if (Array.isArray(projectSchema.required)) {
        requiredFields = projectSchema.required;
        console.log('✓ Found required fields in projectSchema.required');
      } else if (projectSchema.type === 'object' && Array.isArray(projectSchema.required)) {
        requiredFields = projectSchema.required;
        console.log('✓ Found required fields in projectSchema.required (object type)');
      } else {
        console.log('⚠️ Could not find required fields in schema structure');
        console.log('Schema keys:', Object.keys(projectSchema));
      }
    } else {
      console.log('⚠️ No project schema available');
    }

    console.log('📝 Required Fields:', requiredFields);

    if (requiredFields.length === 0) {
      console.log('ℹ️ No required fields to validate');
      return { isValid: true, missingFields: [], missingFieldsSet: new Set() };
    }

    const missingFields: string[] = [];
    const missingFieldsSet = new Set<string>();
    const dataToCheck = scannedData[0] || {};

    console.log('🔍 Checking required fields...');
    console.log('Data to check:', dataToCheck);

    // Filter out hidden fields (token, documentType, etc.) from validation
    const fieldsToValidate = requiredFields.filter(field => {
      const shouldHide = shouldHideField(field);
      if (shouldHide) {
        console.log(`  - Field "${field}": SKIPPED (hidden field, auto-filled)`);
      }
      return !shouldHide;
    });

    console.log('📋 Fields to validate (after filtering hidden fields):', fieldsToValidate);

    for (const requiredField of fieldsToValidate) {
      const value = dataToCheck[requiredField];
      console.log(`  - Field "${requiredField}":`, value, `(type: ${typeof value})`);

      // Check if field is missing or empty
      if (value === undefined || value === null || value === '') {
        console.log(`    ❌ Missing or empty`);
        missingFields.push(requiredField);
        missingFieldsSet.add(requiredField);
      } else {
        console.log(`    ✓ Has value`);
      }
    }

    console.log('📊 Validation Result:');
    console.log('  - Missing fields:', missingFields);

    return {
      isValid: missingFields.length === 0,
      missingFields,
      missingFieldsSet
    };
  };

  const handleDataChange = (itemId: number, field: string, newValue: any, lineItemId?: number) => {
    // Block changes if document is locked
    if (isDocumentLocked) {
      console.log('Document is locked, changes not allowed');
      return;
    }

    if (!isDirty) {
      setIsDirty(true);
    }
    setSaveStatus('idle');

    // Clear validation error for this field if it has value now
    if (validationErrors.has(field) && newValue !== undefined && newValue !== null && newValue !== '') {
      setValidationErrors(prev => {
        const newSet = new Set(prev);
        newSet.delete(field);
        return newSet;
      });
    }

    // Update local state immediately for responsiveness
    setScannedData(prevData =>
      prevData.map(item => {
        if (item.id === itemId) {
            if (lineItemId !== undefined) {
                const newLineItems = (item.lineItems || []).map((line, idx) => {
                    const lineKey = line.id ?? idx;
                    return lineKey === lineItemId ? { ...line, [field]: newValue } : line;
                });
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
    // No auto-save debounce - removed to avoid confusion
    // Manual save only when user clicks save button
  };

  const handleSave = async () => {
      console.log('\n🎯 ============ START: handleSave ============');
      console.log('📊 Current State:');
      console.log('  - Is External User:', isExternalUser);
      console.log('  - Has Successful Send:', hasSuccessfulSend);
      console.log('  - Is Document Locked:', isDocumentLocked);
      console.log('  - Is Dirty:', isDirty);
      console.log('  - Doc Code:', docCode);
      console.log('  - Server Key:', serverKey ? 'SET' : 'NOT SET');
      console.log('  - User Seller ID:', user.sellerId);

      // Check if external user already sent successfully (just show alert, don't block)
      if (isExternalUser && hasSuccessfulSend) {
          console.log('⚠️ Document already sent, blocking duplicate submission');
          alert('ข้อมูลถูกส่งไปแล้ว ไม่สามารถส่งซ้ำได้');
          return;
      }

      // Validation for external users
      if (isExternalUser && (!docCode.trim() || !serverKey.trim())) {
          console.log('⚠️ Missing required fields for external user');
          alert('กรุณากรอก Doc Code และ Server Key ให้ครบถ้วน');
          return;
      }

      // For external users, proceed to confirmation (will be triggered from button)
      // This function is now only for non-external users
      if (isExternalUser) {
          console.log('⚠️ This path should not be reached for external users');
          return;
      }

      // Validate required fields from schema
      // Get required fields from schema (support different schema structures)
      let requiredFields: string[] = [];
      console.log('📋 Project Schema:', projectSchema);

      if (projectSchema) {
          // Try different schema structures
          if (Array.isArray(projectSchema) && projectSchema[0]?.items && Array.isArray(projectSchema[0].items.required)) {
              requiredFields = projectSchema[0].items.required;
              console.log('✓ Found required fields in projectSchema[0].items.required');
          } else if (projectSchema.items && Array.isArray(projectSchema.items.required)) {
              requiredFields = projectSchema.items.required;
              console.log('✓ Found required fields in projectSchema.items.required');
          } else if (Array.isArray(projectSchema) && projectSchema[0] && Array.isArray(projectSchema[0].required)) {
              requiredFields = projectSchema[0].required;
              console.log('✓ Found required fields in projectSchema[0].required');
          } else if (Array.isArray(projectSchema.required)) {
              requiredFields = projectSchema.required;
              console.log('✓ Found required fields in projectSchema.required');
          } else if (projectSchema.type === 'object' && Array.isArray(projectSchema.required)) {
              requiredFields = projectSchema.required;
              console.log('✓ Found required fields in projectSchema.required (object type)');
          } else {
              console.log('⚠️ Could not find required fields in schema structure');
              console.log('Schema keys:', Object.keys(projectSchema));
          }
      } else {
          console.log('⚠️ No project schema available');
      }

      console.log('📝 Required Fields:', requiredFields);

      if (requiredFields.length > 0) {
          const missingFields = [];
          const missingFieldsSet = new Set<string>();
          const dataToCheck = scannedData[0] || {};

          console.log('🔍 Checking required fields...');
          console.log('Data to check:', dataToCheck);

          // Filter out hidden fields (token, documentType, etc.) from validation
          // These fields are auto-filled or have fixed values
          const fieldsToValidate = requiredFields.filter(field => {
              const shouldHide = shouldHideField(field);
              if (shouldHide) {
                  console.log(`  - Field "${field}": SKIPPED (hidden field, auto-filled)`);
              }
              return !shouldHide;
          });

          console.log('📋 Fields to validate (after filtering hidden fields):', fieldsToValidate);

          for (const requiredField of fieldsToValidate) {
              const value = dataToCheck[requiredField];

              console.log(`  - Field "${requiredField}":`, value, `(type: ${typeof value})`);

              // Check if field is missing or empty
              if (value === undefined || value === null || value === '') {
                  console.log(`    ❌ Missing or empty`);
                  missingFields.push(requiredField);
                  missingFieldsSet.add(requiredField);
              } else {
                  console.log(`    ✓ Has value`);
              }
          }

          console.log('📊 Validation Result:');
          console.log('  - Missing fields:', missingFields);

          if (missingFields.length > 0) {
              console.log('⚠️ Validation failed - showing alert');

              // Update validation errors state to highlight fields
              setValidationErrors(missingFieldsSet);

              // Get field labels for better readability
              const missingFieldLabels = missingFields.map(field => getFieldLabel(field, projectSchema));

              console.log('  - Field labels:', missingFieldLabels);

              // Show alert with field labels
              alert(`กรุณากรอกข้อมูลให้ครบถ้วน:\n\nฟิลด์ที่จำเป็นต้องกรอก:\n${missingFieldLabels.map((label, idx) => `• ${label}`).join('\n')}`);

              // Scroll to first error field
              const firstErrorField = document.querySelector(`[data-field-name="${missingFields[0]}"]`);
              if (firstErrorField) {
                  console.log('  - Scrolling to first error field');
                  firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
              } else {
                  console.log('  - Could not find first error field element');
              }

              return;
          } else {
              console.log('✓ All required fields are filled');
              // Clear validation errors if all fields are filled
              setValidationErrors(new Set());
          }
      } else {
          console.log('ℹ️ No required fields to validate');
      }

      console.log('✅ Validation passed, starting save process...');
      setSaveStatus('saving');

      try {
          // Function to clean placeholder values before saving
          const cleanPlaceholderValues = (data: any): any => {
              if (Array.isArray(data)) {
                  return data.map(item => cleanPlaceholderValues(item));
              }

              if (typeof data === 'object' && data !== null) {
                  const cleaned: any = {};
                  for (const [key, value] of Object.entries(data)) {
                      // Replace "คลิกเพื่อเพิ่มข้อมูล" with empty string
                      if (value === 'คลิกเพื่อเพิ่มข้อมูล') {
                          cleaned[key] = '';
                      } else if (typeof value === 'object') {
                          cleaned[key] = cleanPlaceholderValues(value);
                      } else {
                          cleaned[key] = value;
                      }
                  }
                  return cleaned;
              }

              return data;
          };

          // Transform the scanned data back to the format expected by the API
          // Remove the 'id' field that was added for UI purposes
          let dataToSave = scannedData.length === 1
              ? (() => {
                  const { id, ...rest } = scannedData[0];
                  return rest;
              })()
              : scannedData.map(({ id, ...rest }) => rest);

          // Clean placeholder values before saving
          dataToSave = cleanPlaceholderValues(dataToSave);

          console.log('📝 Data to save (cleaned):', JSON.stringify(dataToSave, null, 2));
          
          // Save to backend
          console.log('💾 Saving OCR results to backend...');
          if (!initialDocument.documentId) {
            throw new Error('ไม่พบรหัสเอกสารสำหรับบันทึก');
          }
          await apiService.updateDocumentOcrResults(initialDocument.documentId, dataToSave);
          console.log('✅ OCR results saved successfully');
          
          // For external users, send data to ABB
          if (isExternalUser) {
              console.log('🌐 External user detected, initiating ABB submission...');

              // Get OCR result directly from document instead of using edited scannedData
              // This ensures we send the original OCR format that matches the schema
              let ocrResultData = null;
              let ocrJobId = null;

              try {
                  console.log('📥 Fetching OCR result from document...');
                  const ocrResponse = await apiService.getDocumentOcrResults(initialDocument.documentId);
                  console.log('✅ OCR Result fetched (raw response):', ocrResponse);

                  // Extract jobId from response (jobId is at root level, not in data)
                  if (ocrResponse.jobId) {
                      ocrJobId = ocrResponse.jobId;
                  }

                  // Extract actual OCR data
                  if (ocrResponse.data && ocrResponse.data.data !== undefined) {
                      ocrResultData = ocrResponse.data.data;
                  } else if (ocrResponse.data) {
                      ocrResultData = ocrResponse.data;
                  } else if (ocrResponse.extractedData) {
                      ocrResultData = ocrResponse.extractedData;
                  } else if (typeof ocrResponse === 'object' && !ocrResponse.success) {
                      ocrResultData = ocrResponse;
                  }

                  console.log('\n📄 OCR Result Data (extracted):');
                  console.log(JSON.stringify(ocrResultData, null, 2));

                  // Verify schema structure
                  if (projectSchema) {
                      console.log('\n🔍 Schema Structure Analysis:');
                      console.log('📋 Project Schema:', JSON.stringify(projectSchema, null, 2));

                      // Check if lineItems should be an array
                      let lineItemsSchema = null;
                      if (Array.isArray(projectSchema) && projectSchema[0]?.items?.properties?.lineItems) {
                          lineItemsSchema = projectSchema[0].items.properties.lineItems;
                      } else if (projectSchema.items?.properties?.lineItems) {
                          lineItemsSchema = projectSchema.items.properties.lineItems;
                      } else if (projectSchema.properties?.lineItems) {
                          lineItemsSchema = projectSchema.properties.lineItems;
                      }

                      if (lineItemsSchema) {
                          console.log('📦 LineItems Schema:', JSON.stringify(lineItemsSchema, null, 2));
                          console.log('📦 LineItems Type in Schema:', lineItemsSchema.type);
                          console.log('📦 LineItems in Data:', Array.isArray(ocrResultData?.lineItems) ? 'Array' : typeof ocrResultData?.lineItems);

                          if (lineItemsSchema.type === 'array' && !Array.isArray(ocrResultData?.lineItems)) {
                              console.log('⚠️ WARNING: Schema expects lineItems to be Array, but data has:', typeof ocrResultData?.lineItems);
                          }
                      }
                  }
              } catch (error) {
                  console.error('❌ Failed to fetch OCR result, falling back to edited data');
                  ocrResultData = dataToSave;
              }

              await handleSendToABB(ocrResultData || dataToSave, ocrJobId);

              // handleSendToABB already handles locking and redirect
              // No need to do anything else here
              return; // Exit early for external users
          }
          
          setSaveStatus('idle');
          setIsDirty(false);
          
          // Update local document state
          const { workspaceId: _workspaceIdUnused, workspaceName: _workspaceNameUnused, projectName: _projectNameUnused, projectId: _projectIdUnused, ...baseDoc } = docState;
          const updatedDoc: Document = {
              ...baseDoc,
              scanDate: formatDate(new Date()), // Update scan date on save
              scannedData: scannedData,
          };
          onSave(updatedDoc);
      } catch (error) {
          console.error('Failed to save OCR results:', error);
          setSaveStatus('idle');
          
          if (isExternalUser) {
              // Reset hasSuccessfulSend to allow retry
              setHasSuccessfulSend(false);
              
              alert('ไม่สามารถส่งข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
              // Don't redirect on failure, let user retry
          } else {
              alert('เกิดข้อผิดพลาดในการบันทึกข้อมูล');
          }
      }
  };

  // Handler for confirming ABB submission (after modal confirmation)
  const handleConfirmABBSubmission = async () => {
      console.log('\n✅ ============ ABB SUBMISSION CONFIRMED ============');
      console.log('Starting handleConfirmABBSubmission...');

      // Validate required fields from schema
      // Get required fields from schema (support different schema structures)
      let requiredFields: string[] = [];
      console.log('📋 Project Schema:', projectSchema);

      if (projectSchema) {
          // Try different schema structures
          if (Array.isArray(projectSchema) && projectSchema[0]?.items && Array.isArray(projectSchema[0].items.required)) {
              requiredFields = projectSchema[0].items.required;
              console.log('✓ Found required fields in projectSchema[0].items.required');
          } else if (projectSchema.items && Array.isArray(projectSchema.items.required)) {
              requiredFields = projectSchema.items.required;
              console.log('✓ Found required fields in projectSchema.items.required');
          } else if (Array.isArray(projectSchema) && projectSchema[0] && Array.isArray(projectSchema[0].required)) {
              requiredFields = projectSchema[0].required;
              console.log('✓ Found required fields in projectSchema[0].required');
          } else if (Array.isArray(projectSchema.required)) {
              requiredFields = projectSchema.required;
              console.log('✓ Found required fields in projectSchema.required');
          } else if (projectSchema.type === 'object' && Array.isArray(projectSchema.required)) {
              requiredFields = projectSchema.required;
              console.log('✓ Found required fields in projectSchema.required (object type)');
          } else {
              console.log('⚠️ Could not find required fields in schema structure');
              console.log('Schema keys:', Object.keys(projectSchema));
          }
      } else {
          console.log('⚠️ No project schema available');
      }

      console.log('📝 Required Fields:', requiredFields);

      if (requiredFields.length > 0) {
          const missingFields = [];
          const missingFieldsSet = new Set<string>();
          const dataToCheck = scannedData[0] || {};

          console.log('🔍 Checking required fields...');
          console.log('Data to check:', dataToCheck);

          // Filter out hidden fields (token, documentType, etc.) from validation
          // These fields are auto-filled or have fixed values
          const fieldsToValidate = requiredFields.filter(field => {
              const shouldHide = shouldHideField(field);
              if (shouldHide) {
                  console.log(`  - Field "${field}": SKIPPED (hidden field, auto-filled)`);
              }
              return !shouldHide;
          });

          console.log('📋 Fields to validate (after filtering hidden fields):', fieldsToValidate);

          for (const requiredField of fieldsToValidate) {
              const value = dataToCheck[requiredField];

              console.log(`  - Field "${requiredField}":`, value, `(type: ${typeof value})`);

              // Check if field is missing or empty
              if (value === undefined || value === null || value === '') {
                  console.log(`    ❌ Missing or empty`);
                  missingFields.push(requiredField);
                  missingFieldsSet.add(requiredField);
              } else {
                  console.log(`    ✓ Has value`);
              }
          }

          console.log('📊 Validation Result:');
          console.log('  - Missing fields:', missingFields);

          if (missingFields.length > 0) {
              console.log('⚠️ Validation failed - showing alert');

              // Update validation errors state to highlight fields
              setValidationErrors(missingFieldsSet);

              // Get field labels for better readability
              const missingFieldLabels = missingFields.map(field => getFieldLabel(field, projectSchema));

              console.log('  - Field labels:', missingFieldLabels);

              // Show alert with field labels
              alert(`กรุณากรอกข้อมูลให้ครบถ้วน:\n\nฟิลด์ที่จำเป็นต้องกรอก:\n${missingFieldLabels.map((label, idx) => `• ${label}`).join('\n')}`);

              // Scroll to first error field
              const firstErrorField = document.querySelector(`[data-field-name="${missingFields[0]}"]`);
              if (firstErrorField) {
                  console.log('  - Scrolling to first error field');
                  firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
              } else {
                  console.log('  - Could not find first error field element');
              }

              return;
          } else {
              console.log('✓ All required fields are filled');
              // Clear validation errors if all fields are filled
              setValidationErrors(new Set());
          }
      } else {
          console.log('ℹ️ No required fields to validate');
      }

      console.log('✅ Validation passed, starting save process...');
      setSaveStatus('saving');

      try {
          // Function to clean placeholder values before saving
          const cleanPlaceholderValues = (data: any): any => {
              if (Array.isArray(data)) {
                  return data.map(item => cleanPlaceholderValues(item));
              }

              if (typeof data === 'object' && data !== null) {
                  const cleaned: any = {};
                  for (const [key, value] of Object.entries(data)) {
                      // Replace "คลิกเพื่อเพิ่มข้อมูล" with empty string
                      if (value === 'คลิกเพื่อเพิ่มข้อมูล') {
                          cleaned[key] = '';
                      } else if (typeof value === 'object') {
                          cleaned[key] = cleanPlaceholderValues(value);
                      } else {
                          cleaned[key] = value;
                      }
                  }
                  return cleaned;
              }

              return data;
          };

          // Transform the scanned data back to the format expected by the API
          // Remove the 'id' field that was added for UI purposes
          let dataToSave = scannedData.length === 1
              ? (() => {
                  const { id, ...rest } = scannedData[0];
                  return rest;
              })()
              : scannedData.map(({ id, ...rest }) => rest);

          // Clean placeholder values before saving
          dataToSave = cleanPlaceholderValues(dataToSave);

          console.log('📝 Data to save (cleaned):', JSON.stringify(dataToSave, null, 2));

          // Save to backend
          console.log('💾 Saving OCR results to backend...');
          if (!initialDocument.documentId) {
            throw new Error('ไม่พบรหัสเอกสารสำหรับบันทึก');
          }
          await apiService.updateDocumentOcrResults(initialDocument.documentId, dataToSave);
          console.log('✅ OCR results saved successfully');

          // Send data to ABB
          console.log('🌐 Initiating ABB submission...');

          // Get OCR result directly from document instead of using edited scannedData
          // This ensures we send the original OCR format that matches the schema
          let ocrResultData = null;
          let ocrJobId = null;

          try {
              console.log('📥 Fetching OCR result from document...');
              const ocrResponse = await apiService.getDocumentOcrResults(initialDocument.documentId);
              console.log('✅ OCR Result fetched (raw response):', ocrResponse);

              // Extract jobId from response (jobId is at root level, not in data)
              if (ocrResponse.jobId) {
                  ocrJobId = ocrResponse.jobId;
              }

              // Extract actual OCR data
              if (ocrResponse.data && ocrResponse.data.data !== undefined) {
                  ocrResultData = ocrResponse.data.data;
              } else if (ocrResponse.data) {
                  ocrResultData = ocrResponse.data;
              } else if (ocrResponse.extractedData) {
                  ocrResultData = ocrResponse.extractedData;
              } else if (typeof ocrResponse === 'object' && !ocrResponse.success) {
                  ocrResultData = ocrResponse;
              }

              console.log('\n📄 OCR Result Data (extracted):');
              console.log(JSON.stringify(ocrResultData, null, 2));

              // Verify schema structure
              if (projectSchema) {
                  console.log('\n🔍 Schema Structure Analysis:');
                  console.log('📋 Project Schema:', JSON.stringify(projectSchema, null, 2));

                  // Check if lineItems should be an array
                  let lineItemsSchema = null;
                  if (Array.isArray(projectSchema) && projectSchema[0]?.items?.properties?.lineItems) {
                      lineItemsSchema = projectSchema[0].items.properties.lineItems;
                  } else if (projectSchema.items?.properties?.lineItems) {
                      lineItemsSchema = projectSchema.items.properties.lineItems;
                  } else if (projectSchema.properties?.lineItems) {
                      lineItemsSchema = projectSchema.properties.lineItems;
                  }

                  if (lineItemsSchema) {
                      console.log('📦 LineItems Schema:', JSON.stringify(lineItemsSchema, null, 2));
                      console.log('📦 LineItems Type in Schema:', lineItemsSchema.type);
                      console.log('📦 LineItems in Data:', Array.isArray(ocrResultData?.lineItems) ? 'Array' : typeof ocrResultData?.lineItems);

                      if (lineItemsSchema.type === 'array' && !Array.isArray(ocrResultData?.lineItems)) {
                          console.log('⚠️ WARNING: Schema expects lineItems to be Array, but data has:', typeof ocrResultData?.lineItems);
                      }
                  }
              }
          } catch (error) {
              console.error('❌ Failed to fetch OCR result, falling back to edited data');
              ocrResultData = dataToSave;
          }

          await handleSendToABB(ocrResultData || dataToSave, ocrJobId);

          // handleSendToABB already handles locking and redirect
          // No need to do anything else here
      } catch (error) {
          console.error('Failed to save OCR results:', error);
          setSaveStatus('idle');

          // Reset hasSuccessfulSend to allow retry
          setHasSuccessfulSend(false);

          alert('ไม่สามารถส่งข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
          // Don't redirect on failure, let user retry
      }
  };

  // Table Details Modal Component
  const TableDetailsModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    rowData: SpreadsheetRow | null;
    tableData: string[] | null;
  }> = ({ isOpen, onClose, rowData, tableData }) => {
    if (!isOpen || !rowData) return null;

    return (
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-auto overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-800">Table Details</h3>
            <button
              onClick={onClose}
              className="p-1 rounded-md hover:bg-gray-200 transition-colors"
            >
              <CloseIcon className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div className="bg-gray-100 p-8 min-h-[200px] flex items-center justify-center">
            <p className="text-gray-600 text-lg">Placeholder</p>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="w-full px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="edit-document-page h-screen flex flex-col bg-[#F2F2F7] overflow-hidden">
      {/* Header - Clone from Home */}
      <div className="edit-document-header sticky-header top-0 left-0 right-0 bg-[#F2F2F7]">
        <MainHeader
          title={initialDocument.projectName || "ConDoc OCR"}
          subtitle={workspace?.name || ""}
                    user={user}
          onLogout={onLogout}
          credits={credits}
          workspaceId={workspaceId}
          t={t}
          />
      </div>

      {/* Content Area - Scrollable */}
      <div className="edit-document-body flex-1 overflow-y-auto overflow-x-hidden relative" style={{ WebkitOverflowScrolling: 'touch' }}>
        <main className="w-full overflow-x-hidden">
          {/* Back Button + Title Section - Outside form container */}
          <BackTitleSection
            title="แก้ไขเอกสาร"
            onBack={onBack}
            className="pb-1 md:pb-2 pt-1 md:pt-2"
            sectionId="edit-document-back-title"
          />
          <FloatingBackButtonOutside
            isVisible={true}
            onBack={onBack}
            topPosition={76}
            triggerElementId="edit-document-back-title"
            hideOnScroll={true}
            scrollMargin="-3% 0px -65% 0px"
          />

          <div className="edit-document-content p-3 md:p-5 space-y-3 pb-32 md:pb-24 w-full mx-auto max-w-[856px]">
          {/* Section 1: Filename + Navigation */}
          <div className="bg-white p-3 md:p-4 rounded-xl shadow-sm border border-gray-100 mb-3">
            <div className="flex items-center mb-2">
              <label className="text-sm font-medium text-gray-700">ชื่อไฟล์</label>
              <div className="flex items-center gap-2 ml-auto">
                {allDocuments && allDocuments.length > 0 && currentIndex !== undefined && onNavigate && (
                  <>
                    <button
                      onClick={() => onNavigate(currentIndex - 1)}
                      disabled={currentIndex === 0}
                      className="p-1.5 rounded-md border border-gray-200 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      title="Previous document"
                    >
                      <ChevronLeftIcon className="w-5 h-5 text-gray-400" />
                    </button>
                    <span className="text-sm font-medium text-gray-600">{currentIndex + 1} / {allDocuments.length}</span>
                    <button
                      onClick={() => onNavigate(currentIndex + 1)}
                      disabled={currentIndex >= allDocuments.length - 1}
                      className="p-1.5 rounded-md border border-gray-200 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      title="Next document"
                    >
                      <ChevronRightIcon className="w-5 h-5 text-gray-400" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setViewMode(prev => (prev === 'input' ? 'spreadsheet' : 'input'));
                  }}
                  className={`inline-flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border transition-colors ${
                    viewMode === 'spreadsheet'
                      ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
                      : 'text-blue-600 border-blue-200 hover:bg-blue-50'
                  }`}
                >
                  <span className="w-4 h-4 flex items-center justify-center">
                    <GridViewIcon />
                  </span>
                  {viewMode === 'spreadsheet' ? 'Input View' : 'Spreadsheet View'}
                </button>
              </div>
            </div>
            <div className="relative">
              <input
                type="text"
                value={documentName}
                onChange={(e) => setDocumentName(e.target.value)}
                onBlur={handleNameSave}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleNameSave();
                  } else if (e.key === 'Escape') {
                    setDocumentName(docState.name);
                    e.currentTarget.blur();
                  }
                }}
                className={`w-full ${isNewDocument ? 'pl-16' : 'pl-3'} pr-3 py-1.5 text-base border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all`}
                placeholder="ชื่อเอกสาร"
              />
              {isNewDocument && (
                <span className="absolute left-3 top-1/2 -translate-y-1/2 bg-gradient-to-r from-orange-400 to-orange-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full shadow-lg z-10 animate-fade-in">
                  NEW
                </span>
              )}
            </div>
          </div>

          {/* ABB Submitted Badge */}
          {isDocumentLocked && (initialDocument as any).abbSubmittedAt && (
            <div className="bg-green-50 border border-green-200 p-3 rounded-lg mb-3 flex items-center gap-2">
              <span className="text-green-600 font-semibold">ส่ง ABB เรียบร้อยแล้ว</span>
              <span className="text-green-500 text-sm">
                ({new Date((initialDocument as any).abbSubmittedAt).toLocaleString('th-TH')})
              </span>
            </div>
          )}

          {/* Section 2: AI Result / Spreadsheet */}
          <div className="bg-white p-3 rounded-2xl border border-gray-100 mb-3">
            {viewMode === 'spreadsheet' ? (
              <MaterialReactTable
                columns={spreadsheetColumns}
                data={spreadsheetData}
                enableRowSelection
                enablePinning
                enableColumnResizing
                columnResizeMode="onChange"
                getRowId={(row) => row.id}
                enableSorting={false}
                enableColumnActions={false}
                enableColumnFilters={false}
                enablePagination={false}
                enableBottomToolbar={false}
                enableTopToolbar={false}
                enableStickyHeader
                onRowSelectionChange={setRowSelection}
                state={{ rowSelection }}
                displayColumnDefOptions={{
                  'mrt-row-select': {
                    size: 52,
                    enableResizing: false,
                    muiTableHeadCellProps: {
                      sx: {
                        textAlign: 'center',
                        fontFamily: spreadsheetFontFamily,
                        fontSize: `${spreadsheetFontSize}px`,
                        lineHeight: spreadsheetLineHeight,
                        padding: '8px 4px',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        height: `${spreadsheetHeaderHeight}px`,
                        borderRight: `1px solid ${spreadsheetCellBorderColor}`,
                        borderBottom: `1px solid ${spreadsheetCellBorderColor}`,
                        backgroundColor: '#f3f4f6',
                        boxShadow: 'none',

                        // จัดแนว nested div สำหรับ row select
                        '& .Mui-TableHeadCell-Content': {
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flex: 1,
                          height: '100%'
                        },

                        '& .Mui-TableHeadCell-Content-Labels': {
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flex: 1
                        },

                        '& .Mui-TableHeadCell-Content-Wrapper': {
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '100%'
                        }
                      }
                    },
                    muiTableBodyCellProps: {
                      align: 'center',
                      sx: {
                        textAlign: 'center',
                        padding: '4px',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        height: `${spreadsheetRowHeight}px`,
                        fontFamily: spreadsheetFontFamily,
                        fontSize: `${spreadsheetFontSize}px`,
                        lineHeight: spreadsheetLineHeight,
                        verticalAlign: 'top',
                        borderRight: `1px solid ${spreadsheetCellBorderColor}`,
                        borderBottom: `1px solid ${spreadsheetCellBorderColor}`
                      }
                    }
                  }
                }}
                muiTableContainerProps={{
                  sx: {
                    maxHeight: tableContainerHeight,
                    height: tableContainerHeight,
                    overflowY: 'hidden'
                  },
                  style: {
                    maxHeight: tableContainerHeight,
                    height: tableContainerHeight,
                    overflowY: 'hidden'
                  }
                }}
                muiTablePaperProps={{
                  elevation: 0,
                  sx: {
                    boxShadow: 'none',
                    borderRadius: 3,
                    border: '1px solid',
                    borderColor: 'grey.200'
                  }
                }}
                muiTableHeadCellProps={{
                  sx: {
                    fontFamily: spreadsheetFontFamily,
                    fontSize: `${spreadsheetFontSize}px`,
                    lineHeight: spreadsheetLineHeight,
                    fontWeight: 600,
                    padding: '8px 4px',
                    backgroundColor: '#f3f4f6',
                    boxShadow: 'none',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: `${spreadsheetHeaderHeight}px`,

                    // 🔧 จัดแนว nested div ภายใน Material-React-Table structure
                    '& .Mui-TableHeadCell-Content': {
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flex: 1,
                      height: '100%'
                    },

                    '& .Mui-TableHeadCell-Content-Labels': {
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flex: 1
                    },

                    '& .Mui-TableHeadCell-Content-Wrapper': {
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '100%'
                    }
                  }
                }}
                muiTableProps={{
                  sx: {
                    fontFamily: spreadsheetFontFamily,
                    '& .MuiTableCell-root': {
                      fontFamily: spreadsheetFontFamily,
                      fontSize: `${spreadsheetFontSize}px`,
                      lineHeight: spreadsheetLineHeight,
                      padding: '4px'
                    },
                    '& .MuiTableHead-root .MuiTableCell-root': {
                      display: 'flex !important',
                      alignItems: 'center !important',
                      justifyContent: 'flex-start !important',
                      borderBottom: `1px solid ${spreadsheetCellBorderColor}`,
                      borderRight: `1px solid ${spreadsheetCellBorderColor}`,
                      backgroundColor: '#f3f4f6',
                      boxShadow: 'none'
                    },
                    '& .MuiTableHead-root .MuiTableCell-root[data-column-id="mrt-row-select"]': {
                      justifyContent: 'center !important'
                    },
                    '& .MuiTableHead-root .MuiTableCell-root:last-of-type': {
                      borderRight: 'none'
                    },
                    '& .Mui-TableHeadCell-ResizeHandle-Wrapper': {
                      display: 'none'
                    },
                    '& .MuiTableBody-root .MuiTableCell-root': {
                      whiteSpace: 'pre-wrap',
                      verticalAlign: 'top',
                      overflow: 'visible'
                    },
                    '& .Mui-TableHeadCell-ResizeHandle-Divider': {
                      backgroundColor: '#ffffff'
                    },
                    '& .MuiTableBody-root .MuiTableRow-root .MuiTableCell-root:last-of-type': {
                      borderRight: 'none'
                    }
                  }
                }}
                muiTableBodyProps={{
                  sx: {
                    '& tr:last-of-type td': {
                      borderBottom: 'none'
                    }
                  }
                }}
                muiTableBodyRowProps={{
                  sx: {
                    height: `${spreadsheetRowHeight}px`,
                    minHeight: `${spreadsheetRowHeight}px`,
                    maxHeight: `${spreadsheetRowHeight}px`
                  }
                }}
                muiTableBodyCellProps={({ column }) => ({
                  onClick: (event) => {
                    if (column.id !== 'mrt-row-select') {
                      event.stopPropagation();
                    }
                  },
                  sx: {
                    cursor: column.id === 'mrt-row-select' ? 'pointer' : 'text',
                    padding: '4px',
                    fontFamily: spreadsheetFontFamily,
                    fontSize: `${spreadsheetFontSize}px`,
                    lineHeight: spreadsheetLineHeight,
                    whiteSpace: column.id === 'mrt-row-select' ? 'normal' : 'pre-wrap',
                    verticalAlign: 'top',
                    display: column.id === 'mrt-row-select' ? 'flex' : undefined,
                    justifyContent: column.id === 'mrt-row-select' ? 'center' : undefined,
                    alignItems: column.id === 'mrt-row-select' ? 'flex-start' : undefined,
                    textAlign: column.id === 'mrt-row-select' ? 'center' : 'left',
                    borderRight: `1px solid ${spreadsheetCellBorderColor}`,
                    borderBottom: `1px solid ${spreadsheetCellBorderColor}`
                  }
                })}
                muiSelectCheckboxProps={{
                  size: 'small',
                  sx: {
                    color: 'rgba(100, 116, 139, 0.45)',
                    '&.Mui-checked': {
                      color: '#64748b'
                    },
                    '& .MuiSvgIcon-root': {
                      fontSize: 16
                    }
                  }
                }}
                initialState={{
                  density: 'comfortable',
                  columnPinning: {
                    left: ['mrt-row-select', 'fileName']
                  }
                }}
              />
            ) : (
              <ScannedDataForm
                data={scannedData}
                onDataChange={handleDataChange}
                t={t}
                isLoading={isLoadingOcrData}
                isLocked={isDocumentLocked}
                schema={projectSchema}
                validationErrors={validationErrors}
                isExternalUser={isExternalUser}
              />
            )}
          </div>

          {/* Section 3: Document Information */}
          {!isLoadingOcrData && (
            <div className="bg-white p-3 rounded-lg border border-gray-200">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">{t('scanDate')}</p>
                  <p className="text-gray-600">{docState.scanDate}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">{t('uploader')}</p>
                  <p className="text-gray-600 truncate" title={docState.uploader.name}>{docState.uploader.name}</p>
                </div>
              </div>
            </div>
          )}

          {/* Powered by ConDoc */}
          <div className="text-center py-4">
            <span className="text-gray-400 text-xs">Powered by <span className="font-semibold">ConDoc AI</span></span>
          </div>
          </div>
        </main>
      </div>
      {/* Footer - Fixed at bottom */}
      <div className="edit-document-footer flex-shrink-0 bg-white/80 backdrop-blur-sm border-t border-gray-200">
        <footer className="edit-document-footer-content p-4">
          <div className="max-w-[856px] mx-auto flex gap-3">
            {/* Hide download button for external users */}
            {!isExternalUser && (
              <button
                onClick={downloadCSV}
                disabled={isDownloadDisabled}
                className={`bg-gray-200 text-gray-800 font-semibold px-4 py-3 rounded-lg transition-colors text-base flex items-center justify-center gap-2 ${
                  isDownloadDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-300'
                }`}
                title="ดาวน์โหลด CSV"
              >
                <DownloadIcon className="w-5 h-5" />
                <span>ดาวน์โหลด</span>
              </button>
            )}
            <button
              onClick={(e) => {
                // Validate required fields before showing confirmation or saving
                const validation = validateRequiredFields();

                if (!validation.isValid) {
                  console.log('⚠️ Validation failed - showing modal');

                  // Update validation errors state to highlight fields
                  setValidationErrors(validation.missingFieldsSet);

                  // Get field labels for better readability
                  const missingFieldLabels = validation.missingFields.map(field => getFieldLabel(field, projectSchema));

                  console.log('  - Field labels:', missingFieldLabels);

                  // Show validation error modal
                  setValidationErrorModal({
                    open: true,
                    missingFields: missingFieldLabels
                  });

                  // Scroll to first error field after a short delay (so modal can render first)
                  setTimeout(() => {
                    const firstErrorField = document.querySelector(`[data-field-name="${validation.missingFields[0]}"]`);
                    if (firstErrorField) {
                      console.log('  - Scrolling to first error field');
                      firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    } else {
                      console.log('  - Could not find first error field element');
                    }
                  }, 100);

                  return; // Stop here, don't proceed
                }

                // Clear validation errors if all fields are filled
                setValidationErrors(new Set());

                if (isExternalUser) {
                  // For external users, show anchored confirmation
                  setAbbConfirmAnchor(e.currentTarget);
                } else {
                  // For regular users, save directly
                  handleSave();
                }
              }}
              disabled={saveStatus === 'saving' || isAuthenticating || isDocumentLocked || hasSuccessfulSend}
              className="flex-1 bg-black text-white font-semibold py-3 rounded-lg hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed text-base flex items-center justify-center gap-2"
            >
              {saveStatus === 'saving' ? (
                <>
                  <SpinnerIcon />
                  <span>{isAuthenticating ? 'กำลังเชื่อมต่อกับ ABB...' : t('saving')}</span>
                </>
              ) : hasSuccessfulSend ? (
                'ส่งข้อมูลสำเร็จแล้ว'
              ) : isDocumentLocked ? (
                '🔒 เอกสารถูกล็อค'
              ) : isExternalUser ? (
                'บันทึก และ ส่งข้อมูล ABB'
              ) : (
                t('save')
              )}
            </button>
          </div>
        </footer>
      </div>

      {/* Validation Error Modal */}
      <ValidationErrorModal
        open={validationErrorModal.open}
        onClose={() => setValidationErrorModal({ open: false, missingFields: [] })}
        missingFields={validationErrorModal.missingFields}
      />

      {/* Table Details Modal */}
      <TableDetailsModal
        isOpen={tableModalState.isOpen}
        onClose={() => setTableModalState(prev => ({ ...prev, isOpen: false }))}
        rowData={tableModalState.rowData}
        tableData={tableModalState.tableData}
      />

      {/* ABB Confirmation - Responsive (Bottom Sheet on Mobile, Anchored Popover on Desktop) */}
      <ConfirmAnchor
        anchorEl={abbConfirmAnchor}
        open={!!abbConfirmAnchor}
        onClose={() => setAbbConfirmAnchor(null)}
        onConfirm={async () => {
          setAbbConfirmAnchor(null);
          try {
            await handleConfirmABBSubmission();
          } catch (error: any) {
            console.error('❌ ABB Submission Error:', error);
            // Show error toast
            if (onShowToast) {
              const errorMessage = error?.response?.data?.message || error?.message || 'เกิดข้อผิดพลาดในการอัพโหลดข้อมูล ABB';
              onShowToast(`อัพโหลดข้อมูล ABB ไม่สำเร็จ: ${errorMessage}`, 'error');
            }
          }
        }}
      />
    </div>
  );
};

// Delete Confirmation Modal Component
const DeleteRowModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}> = ({ open, onClose, onConfirm }) => {
  if (!open) return null;

  return ReactDOM.createPortal(
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-50 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full mx-auto overflow-hidden transform transition-all">
          {/* Header */}
          <div className="bg-red-50 px-6 py-4 border-b border-red-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                <TrashIcon className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-red-900">ยืนยันการลบแถว</h3>
            </div>
          </div>

          {/* Body */}
          <div className="px-6 py-4">
            <p className="text-gray-600">คุณต้องการลบแถวนี้ใช่หรือไม่</p>
            <p className="text-sm text-gray-500 mt-1">การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex gap-3 justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              onClick={onConfirm}
              className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
            >
              ลบแถว
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
};

// Define base props without omitted fields
type BaseEditDocumentPageProps = Omit<EditDocumentPageProps, 'document' | 'allDocuments' | 'currentIndex' | 'onNavigate'>;

interface BatchEditDocumentPageProps extends BaseEditDocumentPageProps {
  documents: Array<EnrichedDocument | Document>;
}

const BatchEditDocumentPage: React.FC<BatchEditDocumentPageProps> = ({ documents, workspaceId, ...rest }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const enrichedDocuments = useMemo<EnrichedDocument[]>(() => {
    return documents.map((doc, index) => {
      if ('workspaceId' in doc && 'workspaceName' in doc && 'projectName' in doc && 'projectId' in doc) {
        return doc as EnrichedDocument;
      }

      const fallbackWorkspaceId = workspaceId ?? `workspace-${index + 1}`;
      return {
        ...(doc as Document),
        workspaceId: fallbackWorkspaceId,
        workspaceName: '',
        projectName: '',
        projectId: ''
      };
    });
  }, [documents, workspaceId]);

  useEffect(() => {
    setCurrentIndex(0);
  }, [enrichedDocuments]);

  const handleNavigate = (index: number) => {
    if (index < 0 || index >= enrichedDocuments.length) {
      return;
    }
    setCurrentIndex(index);
  };

  if (enrichedDocuments.length === 0) {
    return (
      <div className="flex items-center justify-center h-full p-6 text-gray-500">
        ไม่มีเอกสารให้แสดง
      </div>
    );
  }

  const currentDocument = enrichedDocuments[currentIndex];

  return (
    <EditDocumentPage
      document={currentDocument}
      workspaceId={workspaceId ?? currentDocument.workspaceId}
      allDocuments={enrichedDocuments}
      currentIndex={currentIndex}
      onNavigate={handleNavigate}
      {...rest}
    />
  );
};

export { BatchEditDocumentPage };
export default EditDocumentPage;
