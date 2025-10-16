import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react';
import { PlusIcon } from '../icons/PlusIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { User, Document, EnrichedDocument as AppEnrichedDocument, ScannedDataItem, LineItem } from '../../App';
import { GridViewIcon } from '../icons/GridViewIcon';
import EditableProductTable from '../EditableProductTable';
import { ListViewIcon } from '../icons/ListViewIcon';
import { FileIcon } from '../icons/FileIcon';
import { ChevronRightIcon } from '../icons/ChevronRightIcon';
import MainHeader from '../Header';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import { DownloadIcon } from '../icons/DownloadIcon';
import { EditIcon } from '../icons/EditIcon';
import { apiService } from '../../lib/api';
import AppFooter from '../AppFooter';

type EnrichedDocument = AppEnrichedDocument;

interface EditDocumentPageProps {
  document: EnrichedDocument;
  user: User;
  workspaceId?: string;
  onBack: () => void;
  onSave: (document: Document) => void;
  onSetDirty: (isDirty: boolean) => void;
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

const transformOcrDataToUiFormat = (ocrData: any): ScannedDataItem[] => {
    console.log('🔄 Transforming OCR data to UI format:', ocrData);
    
    if (!ocrData) {
        console.log('❌ No OCR data provided, using empty data');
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
    
    console.log('✅ Transformed data:', transformedData);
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

// Helper function to format field labels
const formatFieldLabel = (key: string): string => {
  // Convert field keys to readable labels
  // Examples: vendorName → Vendor Name, total_amount → Total Amount
  return key
    .replace(/_/g, ' ')           // Replace underscores with spaces
    .replace(/([A-Z])/g, ' $1')   // Add space before capital letters
    .replace(/^./, str => str.toUpperCase()) // Capitalize first letter
    .trim();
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
        // Debug: log the structure
        console.log('Array of objects detected:', value);
        console.log('First item keys:', Object.keys(value[0]));
        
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

const EditableField: React.FC<{ value: any; onChange: (newValue: any) => void; fieldId?: string; inTable?: boolean }> = ({ value, onChange, fieldId, inTable = false }) => {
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
  const formattedValue = formatDisplayValue(value) || (typeof value === 'string' ? value : String(value || ''));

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
          className={`w-full ${inTable ? 'p-1' : 'p-2'} bg-white border-0 focus:outline-none text-gray-900 text-base resize-vertical min-h-[60px]`}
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
          className={`w-full ${inTable ? 'py-0.5 px-1' : 'p-2'} bg-white border-0 focus:outline-none text-gray-900 text-base`}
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
      className={`w-full ${inTable ? 'p-0' : 'p-1'} ${!isProductArray ? 'cursor-pointer hover:bg-gray-50' : ''} text-gray-900 text-base overflow-hidden transition-colors`}
      title={!isProductArray ? "คลิกเพื่อแก้ไข" : ""}
    >
      {displayValue || <span className="text-gray-400">คลิกเพื่อเพิ่มข้อมูล</span>}
    </div>
  );
};


const ScannedDataForm: React.FC<{
    data: ScannedDataItem[];
    onDataChange: (itemId: number, field: string, newValue: any, lineItemId?: number) => void;
    t: (key: string) => string;
    isLoading?: boolean;
    isLocked?: boolean;
}> = ({ data, onDataChange, t, isLoading, isLocked }) => {
    const [arrayFieldColumnInputs, setArrayFieldColumnInputs] = useState<Record<string, string>>({});
    const [arrayFieldErrors, setArrayFieldErrors] = useState<Record<string, string>>({});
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
        // Get all fields except id, lineItems, and numeric keys (like "0")
        const mainFields = Object.keys(item).filter(key => 
            key !== 'id' && 
            key !== 'lineItems' &&
            !(/^\d+$/.test(key)) // Skip numeric field names like "0", "1", etc.
        );
        const lineItems = item.lineItems || [];

        const renderField = (fieldName: string, parentPath: string = '') => {
            const fieldValue = item[fieldName];

            // Check if this field is an array of objects (like product items)
            if (Array.isArray(fieldValue) && fieldValue.length > 0 && typeof fieldValue[0] === 'object') {
                // This is an array field - render it as a table in its own section
                return null; // Skip it here, will render separately
            }

            // Check if this is a nested object (like Buyer, Seller, Payment, etc.)
            if (typeof fieldValue === 'object' && fieldValue !== null && !Array.isArray(fieldValue)) {
                const nestedKeys = Object.keys(fieldValue).filter(key =>
                    fieldValue[key] !== null &&
                    fieldValue[key] !== undefined &&
                    fieldValue[key] !== ''
                );

                // Only expand if it has fields
                if (nestedKeys.length > 0) {
                    return (
                        <div key={`nested-${item.id}-${fieldName}`} className="mb-4">
                            <h3 className="text-base font-semibold text-gray-800 mb-2 pb-1 border-b border-gray-200">
                                {formatFieldLabel(fieldName)}
                            </h3>
                            <div className="pl-4 space-y-3">
                                {nestedKeys.map(nestedKey => {
                                    const nestedValue = fieldValue[nestedKey];
                                    const fullPath = `${fieldName}.${nestedKey}`;

                                    return (
                                        <div key={`nested-field-${item.id}-${fullPath}`}>
                                            <label className="block text-sm font-medium text-gray-600 mb-1">
                                                {formatFieldLabel(nestedKey)}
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
            return (
                <div key={`field-${item.id}-${fieldName}`} className="mb-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        {formatFieldLabel(fieldName)}
                    </label>
                    <div className="bg-gray-50 border border-gray-200 rounded-md focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-colors">
                        <EditableField
                            key={`editable-${item.id}-${fieldName}`}
                            fieldId={`${item.id}-${fieldName}`}
                            value={fieldValue}
                            onChange={(newValue) => onDataChange(item.id, fieldName, newValue)}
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
            <div className="space-y-3">
                {/* Main Fields Section - No wrapper card, parent already has one */}
                <div className="grid grid-cols-1">
                    {mainFields.map(field => renderField(field))}
                </div>

                {/* Array fields as tables */}
                {mainFields.map(fieldName => {
                    const fieldValue = item[fieldName];
                    if (Array.isArray(fieldValue) && fieldValue.length > 0 && typeof fieldValue[0] === 'object') {
                        const headers = Object.keys(fieldValue[0]).filter(key => key !== 'id');
                        const fieldKey = `${item.id}-${fieldName}`;
                        const newColumnName = arrayFieldColumnInputs[fieldKey] ?? '';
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

                        const handleAddColumn = () => {
                            const trimmedName = newColumnName.trim();
                            if (!trimmedName) {
                                setArrayFieldErrors(prev => ({ ...prev, [fieldKey]: 'กรุณาระบุชื่อคอลัมน์' }));
                                return;
                            }
                            if (headers.some(header => header.toLowerCase() === trimmedName.toLowerCase())) {
                                setArrayFieldErrors(prev => ({ ...prev, [fieldKey]: 'มีคอลัมน์ชื่อนี้อยู่แล้ว' }));
                                return;
                            }
                            const updatedArray = fieldValue.map(row => ({
                                ...row,
                                [trimmedName]: ''
                            }));
                            onDataChange(item.id, fieldName, updatedArray);
                            setArrayFieldColumnInputs(prev => ({ ...prev, [fieldKey]: '' }));
                            setArrayFieldErrors(prev => ({ ...prev, [fieldKey]: '' }));
                        };

                        return (
                            <div key={`array-field-${fieldName}`} className="pt-2">
                                <div className="flex flex-col gap-2 mb-2 md:flex-row md:items-center md:justify-between">
                                    <h3 className="text-base font-medium text-gray-700">{formatFieldLabel(fieldName)}</h3>
                                    {canEditArrays && (
                                        <div className="flex flex-col gap-2 md:flex-row md:items-center">
                                            <button
                                                type="button"
                                                onClick={handleAddRow}
                                                className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
                                            >
                                                <PlusIcon />
                                                <span>เพิ่มแถว</span>
                                            </button>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={newColumnName}
                                                    onChange={(e) => {
                                                        const value = e.target.value;
                                                        setArrayFieldColumnInputs(prev => ({ ...prev, [fieldKey]: value }));
                                                        if (fieldError) {
                                                            setArrayFieldErrors(prev => ({ ...prev, [fieldKey]: '' }));
                                                        }
                                                    }}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            handleAddColumn();
                                                        }
                                                    }}
                                                    placeholder="ชื่อคอลัมน์ใหม่"
                                                    className="w-40 px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleAddColumn}
                                                    className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                                                >
                                                    <PlusIcon />
                                                    <span>เพิ่มคอลัมน์</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                {fieldError && (
                                    <p className="mb-2 text-sm text-red-600">{fieldError}</p>
                                )}
                                <div className="overflow-hidden rounded-lg border border-gray-300">
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm min-w-[800px]">
                                            <thead className="bg-gray-50">
                                                <tr>
                                                    <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 w-12">
                                                        #
                                                    </th>
                                                    {headers.map(header => (
                                                        <th key={header} className="px-2 py-1.5 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 whitespace-nowrap">
                                                            {header}
                                                        </th>
                                                    ))}
                                                    {canEditArrays && (
                                                        <th className="px-2 py-1.5 text-center text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 w-16">
                                                            จัดการ
                                                        </th>
                                                    )}
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white divide-y divide-gray-200">
                                                {fieldValue.map((rowItem, idx) => (
                                                    <tr key={idx} className="hover:bg-gray-50">
                                                        <td className="px-2 py-1.5 text-gray-500 font-medium">
                                                            {idx + 1}
                                                        </td>
                                                        {headers.map(header => (
                                                            <td key={`${idx}-${header}`} className="px-2 py-1.5">
                                                                <EditableField
                                                                    fieldId={`array-${fieldName}-${idx}-${header}`}
                                                                    value={rowItem[header]}
                                                                    onChange={(newValue) => {
                                                                        const updatedArray = [...fieldValue];
                                                                        updatedArray[idx] = { ...updatedArray[idx], [header]: newValue };
                                                                        onDataChange(item.id, fieldName, updatedArray);
                                                                    }}
                                                                    inTable={true}
                                                                />
                                                            </td>
                                                        ))}
                                                        {canEditArrays && (
                                                            <td className="px-2 py-1.5 text-center">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveRow(idx)}
                                                                    className="inline-flex items-center justify-center p-1.5 text-red-500 rounded-md hover:bg-red-50 hover:text-red-600 transition-colors"
                                                                >
                                                                    <TrashIcon className="w-4 h-4" />
                                                                    <span className="sr-only">ลบแถว</span>
                                                                </button>
                                                            </td>
                                                        )}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        );
                    }
                    return null;
                })}

                {/* Line Items Table */}
                {hasLineItemsField && (
                    <div className="bg-white p-3 rounded-lg shadow-sm border border-gray-200">
                        <div className="flex flex-col gap-2 mb-2 md:flex-row md:items-center md:justify-between">
                            <h3 className="text-lg font-semibold text-gray-900">Items ({lineItems.length} items)</h3>
                            {canEditArrays && (
                                <div className="flex flex-col gap-2 md:flex-row md:items-center">
                                    <button
                                        type="button"
                                        onClick={handleAddLineItemRow}
                                        className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
                                    >
                                        <PlusIcon />
                                        <span>เพิ่มแถว</span>
                                    </button>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={newLineItemColumnName}
                                            onChange={(e) => {
                                                const value = e.target.value;
                                                setArrayFieldColumnInputs(prev => ({ ...prev, [lineItemsFieldKey]: value }));
                                                if (lineItemError) {
                                                    setArrayFieldErrors(prev => ({ ...prev, [lineItemsFieldKey]: '' }));
                                                }
                                            }}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleAddLineItemColumn();
                                                }
                                            }}
                                            placeholder="ชื่อคอลัมน์ใหม่"
                                            className="w-40 px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleAddLineItemColumn}
                                            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                                        >
                                            <PlusIcon />
                                            <span>เพิ่มคอลัมน์</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                        {lineItemError && (
                            <p className="mb-2 text-sm text-red-600">{lineItemError}</p>
                        )}
                        {lineItems.length === 0 ? (
                            <div className="border border-dashed border-gray-300 rounded-lg px-4 py-6 text-center text-sm text-gray-500">
                                ยังไม่มีรายการสินค้า กรุณาเพิ่มแถวหรือคอลัมน์
                            </div>
                        ) : (
                            <div className="overflow-hidden rounded-lg border border-gray-200">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm min-w-[800px]">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-2 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 w-12">
                                                    #
                                                </th>
                                                {lineItemHeaders
                                                    .filter(header => header.toLowerCase() !== 'confidence')
                                                    .map(header => (
                                                        <th key={header} className="px-2 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 whitespace-nowrap">
                                                            {header}
                                                        </th>
                                                    ))}
                                                {canEditArrays && (
                                                    <th className="px-2 py-2 text-center text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 w-16">
                                                        จัดการ
                                                    </th>
                                                )}
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {lineItems.map((lineItem, idx) => {
                                                const confidenceLevel = String(lineItem.confidence || '').toLowerCase();
                                                const confidenceClass = confidenceLevel === 'high'
                                                    ? 'bg-green-50'
                                                    : confidenceLevel === 'medium'
                                                        ? 'bg-yellow-50'
                                                        : confidenceLevel === 'low'
                                                            ? 'bg-red-50'
                                                            : '';

                                                return (
                                                    <tr
                                                        key={lineItem.id || idx}
                                                        className={`${confidenceClass} hover:bg-opacity-80 transition-colors`}
                                                    >
                                                        <td className="px-2 py-2 text-gray-500 font-medium">
                                                            {idx + 1}
                                                        </td>
                                                        {lineItemHeaders.map(header => (
                                                            header.toLowerCase() === 'confidence' ? null : (
                                                                <td key={`${lineItem.id || idx}-${header}`} className="px-2 py-2">
                                                                    <EditableField
                                                                        fieldId={`line-${lineItem.id || idx}-${header}`}
                                                                        value={lineItem[header]}
                                                                        onChange={(newValue) => onDataChange(item.id, header, newValue, lineItem.id ?? idx)}
                                                                        inTable={true}
                                                                    />
                                                                </td>
                                                            )
                                                        ))}
                                                        {canEditArrays && (
                                                            <td className="px-2 py-2 text-center">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveLineItemRow(idx)}
                                                                    className="inline-flex items-center justify-center p-1.5 text-red-500 rounded-md hover:bg-red-50 hover:text-red-600 transition-colors"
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
                        )}
                    </div>
                )}
            </div>
        );
    }

    // Multiple items - display each as separate card
    return (
        <div className="space-y-8">
            {data.map((item, index) => {
                const mainFields = Object.keys(item).filter(key => 
                    key !== 'id' && 
                    key !== 'lineItems' &&
                    !(/^\d+$/.test(key)) // Skip numeric field names like "0", "1", etc.
                );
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
                                {mainFields.map(field => (
                                    <div key={`field-${item.id}-${field}`}>
                                        <label className="block text-sm font-medium text-gray-600 mb-1.5">
                                            {field}
                                        </label>
                                        <div className="bg-gray-50 border border-gray-200 rounded-md overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-colors">
                                            <EditableField
                                                key={`editable-${item.id}-${field}`}
                                                fieldId={`${item.id}-${field}`}
                                                value={item[field]}
                                                onChange={(newValue) => onDataChange(item.id, field, newValue)}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Line Items Table */}
                        {hasLineItemsField && (
                            <div className="border-t border-gray-200">
                                <div className="px-6 py-4 bg-gray-50 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                                    <h5 className="font-semibold text-gray-700">Line Items ({lineItems.length})</h5>
                                    {canEditArrays && (
                                        <div className="flex flex-col gap-2 md:flex-row md:items-center">
                                            <button
                                                type="button"
                                                onClick={handleAddLineItemRow}
                                                className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
                                            >
                                                <PlusIcon />
                                                <span>เพิ่มแถว</span>
                                            </button>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={newLineItemColumnName}
                                                    onChange={(e) => {
                                                        const value = e.target.value;
                                                        setArrayFieldColumnInputs(prev => ({ ...prev, [lineItemsFieldKey]: value }));
                                                        if (lineItemError) {
                                                            setArrayFieldErrors(prev => ({ ...prev, [lineItemsFieldKey]: '' }));
                                                        }
                                                    }}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter') {
                                                            e.preventDefault();
                                                            handleAddLineItemColumn();
                                                        }
                                                    }}
                                                    placeholder="ชื่อคอลัมน์ใหม่"
                                                    className="w-40 px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleAddLineItemColumn}
                                                    className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                                                >
                                                    <PlusIcon />
                                                    <span>เพิ่มคอลัมน์</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                {lineItemError && (
                                    <p className="px-6 text-sm text-red-600">{lineItemError}</p>
                                )}
                                {lineItems.length === 0 ? (
                                    <div className="m-6 border border-dashed border-gray-300 rounded-lg px-4 py-6 text-center text-sm text-gray-500">
                                        ยังไม่มีรายการสินค้า กรุณาเพิ่มแถวหรือคอลัมน์
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm min-w-[800px]">
                                            <thead className="bg-white">
                                                <tr>
                                                    <th className="px-2 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 w-12">
                                                        #
                                                    </th>
                                                    {lineItemHeaders
                                                        .filter(header => header.toLowerCase() !== 'confidence')
                                                        .map(header => (
                                                            <th key={header} className="px-2 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 whitespace-nowrap">
                                                                {header}
                                                            </th>
                                                        ))}
                                                    {canEditArrays && (
                                                        <th className="px-2 py-2 text-center text-xs font-medium text-gray-700 uppercase tracking-wider border-b border-gray-200 w-16">
                                                            จัดการ
                                                        </th>
                                                    )}
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white divide-y divide-gray-200">
                                                {lineItems.map((lineItem, idx) => {
                                                    const confidenceLevel = String(lineItem.confidence || lineItem.Confidence || '').toLowerCase();
                                                    const confidenceClass = confidenceLevel === 'high'
                                                        ? 'bg-green-50'
                                                        : confidenceLevel === 'medium'
                                                            ? 'bg-yellow-50'
                                                            : confidenceLevel === 'low'
                                                                ? 'bg-red-50'
                                                                : '';

                                                    return (
                                                        <tr
                                                            key={lineItem.id || idx}
                                                            className={`${confidenceClass} hover:bg-opacity-80 transition-colors`}
                                                        >
                                                            <td className="px-2 py-2 text-gray-500 font-medium">
                                                                {idx + 1}
                                                            </td>
                                                            {lineItemHeaders.map(header => (
                                                                header.toLowerCase() === 'confidence' ? null : (
                                                                    <td key={`${lineItem.id || idx}-${header}`} className="px-2 py-2">
                                                                        <EditableField
                                                                            fieldId={`line-${lineItem.id || idx}-${header}`}
                                                                            value={lineItem[header]}
                                                                            onChange={(newValue) => onDataChange(item.id, header, newValue, lineItem.id ?? idx)}
                                                                            inTable={true}
                                                                        />
                                                                    </td>
                                                                )
                                                            ))}
                                                            {canEditArrays && (
                                                                <td className="px-2 py-2 text-center">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleRemoveLineItemRow(idx)}
                                                                        className="inline-flex items-center justify-center p-1.5 text-red-500 rounded-md hover:bg-red-50 hover:text-red-600 transition-colors"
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
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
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

const EditDocumentPage: React.FC<EditDocumentPageProps> = ({ document: initialDocument, user, workspaceId, onBack, onSave, onSetDirty, t, onLogout, credits, allDocuments, currentIndex, onNavigate, sessionNewDocs, sessionProcessedDocs, viewedDocs }) => {
  const [docState, setDocState] = useState(initialDocument);
  const [scannedData, setScannedData] = useState<ScannedDataItem[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving'>('idle');
  const [isLoadingOcrData, setIsLoadingOcrData] = useState(true);
  const [isEditingName, setIsEditingName] = useState(false);
  const [documentName, setDocumentName] = useState(initialDocument.name);
  const debounceTimer = useRef<number | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const initialDocumentIdRef = useRef(initialDocument.documentId);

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
  
  const isExternalUser = hasExternalToken;
  
  useEffect(() => {
    // Load OCR results from API
    const loadOcrResults = async () => {
      setIsLoadingOcrData(true);
      try {
        const response = await apiService.getDocumentOcrResults(initialDocument.documentId);
        console.log('OCR Results Response:', response);
        console.log('OCR Response Type:', typeof response);
        console.log('Is Array?', Array.isArray(response));
        
        if (response) {
          console.log('📥 Raw OCR Response:', response);
          
          // Check if response has success:false (error case)
          if (response.success === false) {
            console.log('❌ OCR API returned error:', response.message);
            setScannedData([]);
            return;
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
          
          console.log('📋 Extracted raw OCR data:', rawOcrData);
          
          if (rawOcrData) {
            // Use the new transformation function
            const transformedData = transformOcrDataToUiFormat(rawOcrData);
            console.log('🔄 Transformed data for UI:', transformedData);
            setScannedData(transformedData);
          } else {
            // No OCR data available
            console.log('No OCR data found in response');
            setScannedData([]);
          }
        } else {
          // No response data
          console.log('No OCR data found in response');
          setScannedData([]);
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
    if (scannedData.length === 0) {
      alert('ไม่มีข้อมูลสำหรับดาวน์โหลด');
      return;
    }

    let csvContent = "";
    const allData: any[] = [];

    scannedData.forEach((item, itemIndex) => {
      const { id, lineItems, ...mainData } = item;

      // Add main data
      const row = {
        'รายการที่': itemIndex + 1,
        ...mainData
      };
      allData.push(row);

      // Add line items if they exist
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
      // Create CSV headers
      const headers = Object.keys(allData[0]);
      csvContent = headers.join(',') + '\n';

      // Add data rows
      allData.forEach(row => {
        const values = headers.map(header => {
          const value = row[header] || '';
          // Escape values that contain commas or quotes
          const escaped = String(value).replace(/"/g, '""');
          if (escaped.includes(',') || escaped.includes('"')) {
            return `"${escaped}"`;
          }
          return escaped;
        });
        csvContent += values.join(',') + '\n';
      });
    } else {
      csvContent = "ไม่มีข้อมูลสำหรับดาวน์โหลด\n";
    }

    // Download file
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

  const handleSendToABB = async (extractedData: any) => {
    try {
      console.log('=====================================');
      console.log('🚀 START: handleSendToABB');
      console.log('=====================================');
      console.log('📄 Original OCR Data:', JSON.stringify(extractedData, null, 2));
      
      // Convert data to base64
      const dataString = JSON.stringify(extractedData);
      const base64Data = btoa(unescape(encodeURIComponent(dataString)));
      console.log('📦 Base64 Conversion:');
      console.log('  - Original size:', dataString.length, 'characters');
      console.log('  - Base64 size:', base64Data.length, 'characters');
      console.log('  - Base64 preview:', base64Data.substring(0, 100) + '...');
      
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
      try {
        statusResponse = await apiService.checkABBStatus(statusPayload);
        
        console.log('📥 Status Check Response:');
        console.log('  - Has Tracking ID:', statusResponse && statusResponse.trackingId ? 'YES' : 'NO');
        console.log('  - Full Response:', statusResponse);
      } catch (statusError: any) {
        console.log('\n=====================================');
        console.log('⚠️ ABB Status Check Failed!');
        console.log('=====================================');
        
        if (statusError.response?.data?.code === '404') {
          console.log('📝 Document not found in ABB system');
          alert('ไม่พบเอกสารในระบบ ABB\n\nกรุณาตรวจสอบเลขที่เอกสารและวันที่ให้ถูกต้อง');
        } else {
          console.log('📝 Status check error:', statusError.response?.data?.message || statusError.message);
          alert(`ไม่สามารถตรวจสอบสถานะเอกสารได้\n\n${statusError.response?.data?.message || statusError.message}`);
        }
        
        console.log('🛑 Stopping process due to status check failure');
        return;
      }
      
      // Step 4: Add ABB Tracking
      if (statusResponse && statusResponse.data && statusResponse.data.documents && statusResponse.data.documents.length > 0) {
        console.log('\n=====================================');
        console.log('📝 STEP 4: Add ABB Tracking');
        console.log('=====================================');
        
        // Get the first document's trackingId
        const firstDocument = statusResponse.data.documents[0];
        console.log('📄 Using first document from response:');
        console.log('  - Tracking ID:', firstDocument.trackingId);
        console.log('  - Document Number:', firstDocument.documentNumber);
        console.log('  - Document Type Code:', firstDocument.documentTypeCode);
        console.log('  - Document Type Name:', firstDocument.documentTypeName);
        console.log('  - Document Issue Date:', firstDocument.documentIssueDate);
        
        // Use documentIssueDate directly without any format conversion
        const abbDate = firstDocument.documentIssueDate || new Date().toISOString().split('T')[0];
        
        const trackingPayload = {
          abbTrackingId: firstDocument.trackingId,
          addNo: firstDocument.documentNumber,
          invoiceType: firstDocument.documentTypeCode || 'Invoice', // Use documentTypeCode instead of documentTypeName
          abbDate: abbDate // Use documentIssueDate directly from status response
        };
        
        console.log('📤 Tracking Request:');
        console.log('  - URL: /abb/add-tracking (via ConDoc backend)');
        console.log('  - ABB Tracking ID:', trackingPayload.abbTrackingId);
        console.log('  - Add No:', trackingPayload.addNo);
        console.log('  - Invoice Type (documentTypeCode):', trackingPayload.invoiceType);
        console.log('  - ABB Date (documentIssueDate - no conversion):', trackingPayload.abbDate);
        console.log('\n📦 Tracking Payload:');
        console.log(JSON.stringify(trackingPayload, null, 2));
        
        const trackingResponse = await apiService.addABBTracking(trackingPayload);
        
        console.log('📥 Tracking Response:');
        console.log('  - Status:', trackingResponse.status || 'SUCCESS');
        console.log('  - Full Response:', trackingResponse);
        
        // Lock document after successful tracking
        console.log('🔒 Locking document after successful ABB submission');
        setHasSuccessfulSend(true);
        setIsDocumentLocked(true);
        
        // Show success message
        alert('บันทึกและส่งข้อมูลสำเร็จ\n\nเอกสารถูกส่งไปยังระบบ ABB เรียบร้อยแล้ว');
      } else {
        console.log('\n⚠️ No documents found in status response, skipping ABB Tracking step');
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
      
      console.log('✅ Validation passed, starting save process...');
      setSaveStatus('saving');
      
      try {
          // Transform the scanned data back to the format expected by the API
          // Remove the 'id' field that was added for UI purposes
          const dataToSave = scannedData.length === 1 
              ? (() => {
                  const { id, ...rest } = scannedData[0];
                  return rest;
              })()
              : scannedData.map(({ id, ...rest }) => rest);
          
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
              await handleSendToABB(dataToSave);
              
              // Mark as successfully sent and lock document
              console.log('🔒 Locking document after successful ABB submission');
              setHasSuccessfulSend(true);
              setIsDocumentLocked(true);
              
              // Show success message and redirect
              console.log('✅ All processes completed successfully!');
              alert('บันทึกและส่งข้อมูลสำเร็จ ระบบได้ล็อคเอกสารเรียบร้อยแล้ว');
              
              // Go back to project page
              console.log('🔙 Redirecting to project page in 1 second...');
              setTimeout(() => {
                  onBack();
              }, 1000);
              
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

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F2F7]" style={{ touchAction: 'pan-y' }}>
      <MainHeader
        title={t('editDocPage.title')}
        onBack={onBack}
        user={user}
        onLogout={onLogout}
        credits={credits}
        workspaceId={workspaceId}
        t={t}
      />
      <main className="flex-1 w-full">
        <div className="p-3 md:p-5 space-y-3 max-w-4xl mx-auto">
          {/* Section 1: Filename + Navigation */}
          <div className="bg-white p-3 md:p-4 rounded-xl shadow-sm border border-gray-100 mb-3">
            <div className="flex items-center mb-2">
              <label className="text-sm font-medium text-gray-700">ชื่อไฟล์</label>
              {allDocuments && allDocuments.length > 0 && currentIndex !== undefined && onNavigate && (
                <div className="flex items-center gap-2 ml-auto">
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
                </div>
              )}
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

          {/* External Integration Fields for sellerId users */}
          {isExternalUser && (
            <div className="bg-white p-3 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold">ข้อมูลเพิ่มเติม</h3>
              {isDocumentLocked && (
                <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
                  🔒 เอกสารถูกล็อค
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Doc Code</label>
                <input
                  type="text"
                  value={docCode}
                  onChange={(e) => setDocCode(e.target.value)}
                  disabled={hasSuccessfulSend || isDocumentLocked}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                  placeholder="กรอก Doc Code"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Server Key</label>
                <input
                  type="text"
                  value={serverKey}
                  onChange={(e) => setServerKey(e.target.value)}
                  disabled={hasSuccessfulSend || isDocumentLocked}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100"
                  placeholder="กรอก Server Key"
                />
              </div>
            </div>
            </div>
          )}

          {/* Section 2: AI Result (no title, no copy button) */}
          <div className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 mb-3">
            <ScannedDataForm
              data={scannedData}
              onDataChange={handleDataChange}
              t={t}
              isLoading={isLoadingOcrData}
              isLocked={isDocumentLocked}
            />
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
        </div>
      </main>
      <footer className="bg-white/80 backdrop-blur-sm p-4 border-t border-gray-200">
        <div className="max-w-4xl mx-auto flex gap-3">
          <button
            onClick={downloadCSV}
            className="bg-gray-200 text-gray-800 font-semibold px-4 py-3 rounded-lg hover:bg-gray-300 transition-colors text-base flex items-center justify-center gap-2"
            title="ดาวน์โหลด CSV"
          >
            <DownloadIcon className="w-5 h-5" />
            <span>ดาวน์โหลด</span>
          </button>
          <button
            onClick={handleSave}
            disabled={saveStatus === 'saving' || isAuthenticating || isDocumentLocked || (!isExternalUser && !isDirty)}
            className="flex-1 bg-black text-white font-semibold py-3 rounded-lg hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed text-base flex items-center justify-center gap-2"
          >
            {saveStatus === 'saving' ? (
              <>
                <SpinnerIcon />
                <span>{isAuthenticating ? 'กำลังเชื่อมต่อกับ ABB...' : t('saving')}</span>
              </>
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
      <AppFooter />
    </div>
  );
};

interface BatchEditDocumentPageProps extends Omit<EditDocumentPageProps, 'document' | 'allDocuments' | 'currentIndex' | 'onNavigate'> {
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
