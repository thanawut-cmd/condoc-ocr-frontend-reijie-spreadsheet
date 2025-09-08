import React, { useState, useEffect, useRef, useMemo } from 'react';
import { PlusIcon } from '../icons/PlusIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { User, Document, EnrichedDocument as AppEnrichedDocument, ScannedDataItem, LineItem } from '../../App';
import { GridViewIcon } from '../icons/GridViewIcon';
import EditableProductTable from '../EditableProductTable';
import { ListViewIcon } from '../icons/ListViewIcon';
import { FileIcon } from '../icons/FileIcon';
import { ChevronRightIcon } from '../icons/ChevronRightIcon';
import Header from '../Header';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import { DownloadIcon } from '../icons/DownloadIcon';
import { apiService } from '../../lib/api';

type EnrichedDocument = AppEnrichedDocument;

interface EditDocumentPageProps {
  document: EnrichedDocument;
  user: User;
  onBack: () => void;
  onSave: (document: Document) => void;
  onSetDirty: (isDirty: boolean) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogout: () => void;
  credits?: number;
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

// Helper function to format values for display
const formatDisplayValue = (value: any): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    // Handle arrays
    if (Array.isArray(value)) {
      // Check if it's an array of simple values
      if (value.length > 0 && typeof value[0] !== 'object') {
        return value.join(', ');
      }
      // For complex arrays, just show count
      return `[${value.length} รายการ]`;
    }
    // Handle objects
    try {
      // For objects, try to extract meaningful fields
      const keys = Object.keys(value);
      if (keys.length === 0) return '[ว่าง]';
      
      // Look for common display fields
      if (value.name) return String(value.name);
      if (value.title) return String(value.title);
      if (value.label) return String(value.label);
      if (value.description) return String(value.description);
      if (value.text) return String(value.text);
      if (value.value) return String(value.value);
      
      // If no common fields, try to create meaningful summary
      const summaryParts = [];
      const displayKeys = keys.filter(k => k !== 'id' && k !== '_id').slice(0, 2);
      
      for (const key of displayKeys) {
        if (value[key] !== null && value[key] !== undefined) {
          const val = value[key];
          if (typeof val === 'number') {
            summaryParts.push(`${key}: ${val.toLocaleString()}`);
          } else if (typeof val !== 'object') {
            summaryParts.push(`${key}: ${String(val).substring(0, 30)}`);
          }
        }
      }
      
      if (summaryParts.length > 0) {
        return summaryParts.join(', ');
      }
      
      return `[ข้อมูล ${keys.length} ฟิลด์]`;
    } catch {
      return '[ข้อมูลซับซ้อน]';
    }
  }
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
      const hasProductInfo = firstItem.hasOwnProperty('ชื่อสินค้า') || 
                           firstItem.hasOwnProperty('SAMPLE') ||
                           firstItem.hasOwnProperty('รายการ') ||
                           firstItem.hasOwnProperty('item') ||
                           firstItem.hasOwnProperty('name') ||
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
    <span className="text-gray-700 text-sm">
      {summary}{entries.length > 2 && <span className="text-gray-400"> ...</span>}
    </span>
  );
};

const EditableField: React.FC<{ value: any; onChange: (newValue: any) => void }> = ({ value, onChange }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [currentValue, setCurrentValue] = useState(formatDisplayValue(value));
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Determine if value is complex (object/array) - but not product arrays
  const isComplexValue = typeof value === 'object' && value !== null;
  const isProductArray = Array.isArray(value) && value.length > 0 && 
    typeof value[0] === 'object' && 
    (value[0].hasOwnProperty('ชื่อสินค้า') || value[0].hasOwnProperty('SAMPLE') || 
     value[0].hasOwnProperty('รายการ') || value[0].hasOwnProperty('Item'));
  const formattedValue = formatDisplayValue(value);

  useEffect(() => {
    setCurrentValue(formattedValue);
  }, [value, formattedValue]);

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
          className="w-full p-3 bg-white border-0 focus:outline-none text-gray-900 text-base resize-vertical min-h-[100px]"
          rows={5}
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
          className="w-full p-3 bg-white border-0 focus:outline-none text-gray-900 text-base"
        />
    );
  }
  
  const displayValue = isComplexValue && !isProductArray
    ? <ComplexDataDisplay value={value} onChange={onChange} />
    : formattedValue;

  return (
    <div 
      onClick={() => !isProductArray && setIsEditing(true)} 
      className={`w-full p-3 ${!isProductArray ? 'cursor-pointer hover:bg-gray-50' : ''} text-gray-900 text-base overflow-hidden transition-colors`}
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
}> = ({ data, onDataChange, t, isLoading }) => {
    if (isLoading) {
        return (
            <div className="text-center py-12 text-gray-500">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-black mx-auto mb-4"></div>
                <p className="text-sm">กำลังโหลดข้อมูล OCR...</p>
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

    // If there's only one item, render it as before
    if (data.length === 1) {
        const item = data[0];
        const mainFields = Object.keys(item).filter(key => 
            key !== 'id' && 
            key !== 'lineItems' && 
            item[key] !== null && 
            item[key] !== undefined
        );
        const lineItems = item.lineItems || [];

        const renderField = (header: string) => {
            // For product arrays, show count in label
            const fieldValue = item[header];
            const isProductArray = Array.isArray(fieldValue) && fieldValue.length > 0 && 
                typeof fieldValue[0] === 'object' && 
                (fieldValue[0].hasOwnProperty('ชื่อสินค้า') || fieldValue[0].hasOwnProperty('SAMPLE') || 
                 fieldValue[0].hasOwnProperty('รายการ') || fieldValue[0].hasOwnProperty('Item'));
                 
            const labelText = isProductArray ? `${header} (${fieldValue.length} รายการ)` : header;
            
            return (
                <div key={`${item.id}-${header}`}>
                    <label className="block text-sm font-medium text-gray-500 mb-1">
                        {labelText}
                    </label>
                    <div className="bg-white border border-gray-300 rounded-lg overflow-hidden focus-within:ring-1 focus-within:ring-black focus-within:border-black">
                        <EditableField
                            value={item[header]}
                            onChange={(newValue) => onDataChange(item.id, header, newValue)}
                        />
                    </div>
                </div>
            );
        };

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
    }

    // Multiple items - display as a table
    // Get all unique field names from all items (excluding id and lineItems)
    const allFields = new Set<string>();
    data.forEach(item => {
        Object.keys(item).forEach(key => {
            if (key !== 'id' && key !== 'lineItems' && item[key] !== null && item[key] !== undefined) {
                allFields.add(key);
            }
        });
    });
    const headers = Array.from(allFields);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-xl font-bold text-gray-800">{t('editDocPage.infoScannedByAI')}</h3>
                <span className="text-sm text-gray-500">
                    {data.length} {data.length === 1 ? 'item' : 'items'}
                </span>
            </div>
            
            {/* Desktop: Table view */}
            <div className="hidden md:block bg-white border border-gray-300 rounded-lg overflow-x-auto">
                <table className="w-full text-base">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="p-3 font-semibold text-gray-500 text-left border-b border-r border-gray-300 sticky left-0 bg-gray-50">
                                #
                            </th>
                            {headers.map(header => {
                                // Convert field names to Thai labels
                                const labelMap: Record<string, string> = {
                                    'VAT(%)': 'ภาษีมูลค่าเพิ่ม (%)',
                                    'VAT': 'VAT (%)',
                                    'เงินทอน': 'เงินทอน',
                                    'ชำระแล้ว': 'ยอดชำระ',
                                    'รายการสินค้า': 'รายการสินค้า',
                                    'จำนวนเงินรวม': 'ยอดรวมสุทธิ',
                                    'จำนวนเงินรวม (รวม VAT)': 'ยอดรวม (รวม VAT)',
                                    'จำนวนเงินรวม (ก่อน VAT)': 'ยอดรวม (ก่อน VAT)',
                                };
                                const displayLabel = labelMap[header] || header;
                                
                                return (
                                    <th key={header} className="p-3 font-semibold text-gray-600 text-left border-b border-r last:border-r-0 border-gray-300 whitespace-nowrap">
                                        {displayLabel}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((item, index) => (
                            <tr key={item.id} className="border-t border-gray-200 hover:bg-gray-50">
                                <td className="p-3 border-r border-gray-200 font-medium text-gray-600 sticky left-0 bg-white">
                                    {index + 1}
                                </td>
                                {headers.map(header => (
                                    <td key={`${item.id}-${header}`} className="p-0 border-r last:border-r-0 border-gray-200">
                                        <EditableField
                                            value={item[header] || ''}
                                            onChange={(newValue) => onDataChange(item.id, header, newValue)}
                                        />
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            
            {/* Mobile: Card view */}
            <div className="md:hidden space-y-4">
                {data.map((item, index) => (
                    <div key={item.id} className="bg-white border border-gray-300 rounded-lg p-4 space-y-3">
                        <div className="font-semibold text-gray-700 text-lg">Item {index + 1}</div>
                        {headers.map(header => {
                            // Convert field names to Thai labels
                            const labelMap: Record<string, string> = {
                                'VAT(%)': 'ภาษีมูลค่าเพิ่ม (%)',
                                'VAT': 'VAT (%)',
                                'เงินทอน': 'เงินทอน',
                                'ชำระแล้ว': 'ยอดชำระ',
                                'รายการสินค้า': 'รายการสินค้า',
                                'จำนวนเงินรวม': 'ยอดรวมสุทธิ',
                                'จำนวนเงินรวม (รวม VAT)': 'ยอดรวม (รวม VAT)',
                                'จำนวนเงินรวม (ก่อน VAT)': 'ยอดรวม (ก่อน VAT)',
                            };
                            const displayLabel = labelMap[header] || header;
                            
                            return (
                                <div key={`${item.id}-${header}`}>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">
                                        {displayLabel}
                                    </label>
                                    <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                                        <EditableField
                                            value={item[header] || ''}
                                            onChange={(newValue) => onDataChange(item.id, header, newValue)}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>

            {/* Line items for each main item */}
            {data.map((item, index) => {
                const lineItems = item.lineItems || [];
                if (lineItems.length === 0) return null;

                const lineItemHeaders = Object.keys(lineItems[0]).filter(key => key !== 'id');

                return (
                    <div key={`lineItems-${item.id}`} className="space-y-3">
                        <h4 className="text-lg font-semibold text-gray-700 px-1">
                            Item {index + 1} - Line Items
                        </h4>
                        {/* Desktop: Enhanced table view with sticky columns and better styling */}
                        <div className="hidden md:block bg-white border border-gray-300 rounded-lg overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-base">
                                    <thead className="bg-gray-50 border-b border-gray-300">
                                        <tr>
                                            {lineItemHeaders.map((header, idx) => {
                                                const isItemColumn = header === 'Item' || header === 'รายการ' || header === 'ชื่อสินค้า';
                                                const isQtyColumn = header === 'Qty' || header === 'จำนวน';
                                                const isPriceColumn = header === 'Price' || header === 'ราคา';
                                                const isTotalColumn = header === 'Total' || header === 'รวม';
                                                
                                                return (
                                                    <th key={header} className={`p-3 font-medium text-gray-700 text-left whitespace-nowrap ${
                                                        idx === 0 ? 'sticky left-0 bg-gray-50 z-10 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]' : ''
                                                    } ${
                                                        isItemColumn ? 'min-w-[250px]' : 
                                                        isQtyColumn ? 'w-24 text-center' :
                                                        isPriceColumn ? 'w-36 text-right' :
                                                        isTotalColumn ? 'w-36 text-right font-semibold' : 'min-w-[150px]'
                                                    }`}>
                                                        {header}
                                                    </th>
                                                );
                                            })}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {lineItems.map((lineItem, rowIdx) => (
                                            <tr key={lineItem.id} className="hover:bg-gray-50 transition-colors">
                                                {lineItemHeaders.map((header, colIdx) => {
                                                    const isQtyColumn = header === 'Qty' || header === 'จำนวน';
                                                    const isPriceColumn = header === 'Price' || header === 'ราคา';
                                                    const isTotalColumn = header === 'Total' || header === 'รวม';
                                                    
                                                    return (
                                                        <td key={`${lineItem.id}-${header}`} className={`p-0 ${
                                                            colIdx === 0 ? 'sticky left-0 bg-white z-10 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]' : ''
                                                        } ${
                                                            isQtyColumn ? 'text-center' :
                                                            isPriceColumn || isTotalColumn ? 'text-right' : ''
                                                        }`}>
                                                            <EditableField
                                                                value={lineItem[header] || ''}
                                                                onChange={(newValue) => onDataChange(item.id, header, newValue, lineItem.id)}
                                                            />
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                    {/* Add totals row if applicable */}
                                    {lineItems.length > 0 && lineItemHeaders.some(h => h === 'Total' || h === 'รวม') && (
                                        <tfoot className="border-t-2 border-gray-300">
                                            <tr className="bg-gray-50">
                                                <td colSpan={lineItemHeaders.length - 1} className="p-3 text-right font-semibold text-gray-700">
                                                    รวมทั้งหมด:
                                                </td>
                                                <td className="p-3 text-right font-bold text-lg text-gray-900">
                                                    {lineItems.reduce((sum, item) => {
                                                        const total = parseFloat((item['Total'] || item['รวม'] || '0').toString().replace(/,/g, ''));
                                                        return sum + (isNaN(total) ? 0 : total);
                                                    }, 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                </td>
                                            </tr>
                                        </tfoot>
                                    )}
                                </table>
                            </div>
                        </div>
                        
                        {/* Mobile: Enhanced expandable accordion view */}
                        <div className="md:hidden space-y-2">
                            {lineItems.map((lineItem, lineIndex) => {
                                const itemName = lineItem['Item'] || lineItem['รายการ'] || lineItem['ชื่อสินค้า'] || `รายการที่ ${lineIndex + 1}`;
                                const qty = lineItem['Qty'] || lineItem['จำนวน'];
                                const price = lineItem['Price'] || lineItem['ราคา'];
                                const total = lineItem['Total'] || lineItem['รวม'];
                                
                                return (
                                    <details key={lineItem.id} className="group">
                                        <summary className="bg-white border border-gray-200 rounded-lg p-4 cursor-pointer hover:bg-gray-50 transition-colors list-none">
                                            <div className="flex items-center justify-between">
                                                <div className="flex-1">
                                                    <div className="font-medium text-gray-900">
                                                        {itemName}
                                                    </div>
                                                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm text-gray-600">
                                                        {qty && (
                                                            <span>จำนวน: <span className="font-medium">{qty}</span></span>
                                                        )}
                                                        {price && (
                                                            <span>ราคา: <span className="font-medium">{price}</span></span>
                                                        )}
                                                        {total && (
                                                            <span className="font-semibold text-gray-800">รวม: {total}</span>
                                                        )}
                                                    </div>
                                                </div>
                                                <svg className="w-5 h-5 text-gray-400 group-open:rotate-180 transition-transform ml-2 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </div>
                                        </summary>
                                        <div className="mt-2 bg-gray-50 border border-gray-200 rounded-lg p-4">
                                            {lineItemHeaders.map(header => (
                                                <div key={`${lineItem.id}-${header}`} className="mb-3 last:mb-0">
                                                    <label className="block text-sm font-medium text-gray-600 mb-1">
                                                        {header}
                                                    </label>
                                                    <div className="bg-white border border-gray-200 rounded-md overflow-hidden focus-within:ring-1 focus-within:ring-black focus-within:border-black">
                                                        <EditableField
                                                            value={lineItem[header] || ''}
                                                            onChange={(newValue) => onDataChange(item.id, header, newValue, lineItem.id)}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </details>
                                );
                            })}
                            {/* Mobile totals */}
                            {lineItems.length > 0 && lineItemHeaders.some(h => h === 'Total' || h === 'รวม') && (
                                <div className="bg-gray-100 border border-gray-300 rounded-lg p-4 mt-4">
                                    <div className="flex justify-between items-center">
                                        <span className="font-semibold text-gray-700">รวมทั้งหมด:</span>
                                        <span className="font-bold text-lg text-gray-900">
                                            {lineItems.reduce((sum, item) => {
                                                const total = parseFloat((item['Total'] || item['รวม'] || '0').toString().replace(/,/g, ''));
                                                return sum + (isNaN(total) ? 0 : total);
                                            }, 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })}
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


const EditDocumentPage: React.FC<EditDocumentPageProps> = ({ document, user, onBack, onSave, onSetDirty, t, onLogout, credits }) => {
  const [docState, setDocState] = useState(document);
  const [scannedData, setScannedData] = useState<ScannedDataItem[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [isLoadingOcrData, setIsLoadingOcrData] = useState(true);
  const [isEditingName, setIsEditingName] = useState(false);
  const [documentName, setDocumentName] = useState(document.name);
  const debounceTimer = useRef<number | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  
  useEffect(() => {
    // Load OCR results from API
    const loadOcrResults = async () => {
      setIsLoadingOcrData(true);
      try {
        const response = await apiService.getDocumentOcrResults(document.documentId);
        console.log('OCR Results Response:', response);
        
        if (response) {
          let transformedData: ScannedDataItem[] = [];
          
          // Check if response has success flag and data
          if (response.success && response.data) {
            // Handle response with success flag
            const ocrData = response.data;
            
            // Check if data is an array (multiple items) or single object
            if (Array.isArray(ocrData)) {
              transformedData = ocrData.map((item, index) => ({
                id: index + 1,
                ...item
              }));
            } else if (typeof ocrData === 'object') {
              // Single object - check if it already has the correct structure
              if ('extractedData' in ocrData) {
                // OCR result might have extractedData field
                transformedData = [{
                  id: 1,
                  ...ocrData.extractedData
                }];
              } else {
                // Direct data object
                transformedData = [{
                  id: 1,
                  ...ocrData
                }];
              }
            }
          } else if (Array.isArray(response)) {
            // Response is directly an array
            transformedData = response.map((item, index) => ({
              id: index + 1,
              ...item
            }));
          } else if (typeof response === 'object' && !response.success) {
            // Response is directly the data object without success wrapper
            if ('extractedData' in response) {
              transformedData = [{
                id: 1,
                ...response.extractedData
              }];
            } else {
              transformedData = [{
                id: 1,
                ...response
              }];
            }
          }
          
          console.log('Transformed OCR Data:', transformedData);
          setScannedData(transformedData);
        } else {
          // No OCR data available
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
  }, [document.documentId]);

  useEffect(() => {
    setDocumentName(document.name);
  }, [document.name]);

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

  const handleNameSave = async () => {
    setIsEditingName(false);
    if (documentName !== docState.name && documentName.trim() !== '') {
      try {
        await apiService.updateDocumentName(document.projectId, document.documentId, documentName.trim());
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
    setSaveStatus('saving');
    debounceTimer.current = window.setTimeout(() => {
      // Here you would typically save to a backend
      // For this mock, we'll just indicate it's saved.
      setSaveStatus('saved');
    }, 1500); // 1.5 second debounce
  };

  const handleSave = async () => {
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
          
          // Save to backend
          await apiService.updateDocumentOcrResults(document.documentId, dataToSave);
          
          setSaveStatus('saved');
          setIsDirty(false);
          
          // Update local document state
          const updatedDoc = {
              ...document,
              scanDate: formatDate(new Date()), // Update scan date on save
              scannedData: scannedData,
          };
          onSave(updatedDoc);
          
          // Hide saved message after 3 seconds
          setTimeout(() => {
              setSaveStatus('idle');
          }, 3000);
      } catch (error) {
          console.error('Failed to save OCR results:', error);
          setSaveStatus('idle');
          // You might want to show an error toast/notification here
          alert('Failed to save changes. Please try again.');
      }
  };

  return (
    <div className="flex flex-col h-screen bg-[#F2F2F7]" style={{ touchAction: 'pan-y' }}>
      <Header
        title={t('editDocPage.title')}
        onBack={onBack}
        user={user}
        onLogout={onLogout}
        credits={credits}
        t={t}
      />
      <main className="flex-1 overflow-y-auto overscroll-behavior-y-auto p-4 md:p-6 space-y-4" style={{ minHeight: 0 }}>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 mb-3">{t('editDocPage.documentInfo')}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-base">
                <div>
                    <p className="text-sm font-medium text-gray-500">{t('fileName')}</p>
                    {isEditingName ? (
                        <input
                            ref={nameInputRef}
                            type="text"
                            value={documentName}
                            onChange={(e) => setDocumentName(e.target.value)}
                            onBlur={handleNameSave}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') nameInputRef.current?.blur();
                                else if (e.key === 'Escape') {
                                    setDocumentName(docState.name);
                                    setIsEditingName(false);
                                }
                            }}
                            className="w-full font-semibold text-gray-800 bg-white border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            autoFocus
                        />
                    ) : (
                        <div 
                            className="w-full font-semibold text-gray-800 truncate cursor-text hover:bg-gray-50 border border-gray-200 hover:border-gray-300 rounded px-2 py-1 transition-all duration-200 relative group bg-gray-50/50" 
                            onClick={() => setIsEditingName(true)}
                            title={`${documentName} (คลิกเพื่อแก้ไข)`}
                        >
                            {documentName}
                            <span className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity text-xs">
                                ✏️
                            </span>
                        </div>
                    )}
                </div>
                <div>
                    <p className="text-sm font-medium text-gray-500">{t('project')}</p>
                    <p className="font-semibold text-gray-800 truncate">{docState.projectName}</p>
                </div>
                <div>
                    <p className="text-sm font-medium text-gray-500">{t('scanDate')}</p>
                    <p className="font-semibold text-gray-800">{docState.scanDate}</p>
                </div>
                <div>
                    <p className="text-sm font-medium text-gray-500">{t('uploader')}</p>
                    <p className="font-semibold text-gray-800 truncate">{docState.uploader.name}</p>
                </div>
            </div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <ScannedDataForm
                data={scannedData}
                onDataChange={handleDataChange}
                t={t}
                isLoading={isLoadingOcrData}
            />
        </div>
      </main>
      <footer className="relative bg-white/80 backdrop-blur-sm p-4 border-t border-gray-200">
        <div className="absolute top-1/2 left-4 -translate-y-1/2">
          <AutoSaveIndicator status={saveStatus} t={t} />
        </div>
        <button
          onClick={handleSave}
          disabled={saveStatus === 'saving' || !isDirty}
          className="w-full bg-black text-white font-semibold py-3 rounded-lg hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed text-base flex items-center justify-center gap-2"
        >
          {saveStatus === 'saving' ? (
            <>
              <SpinnerIcon />
              <span>{t('saving')}</span>
            </>
          ) : (
            t('save')
          )}
        </button>
      </footer>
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
  credits?: number;
}

export const BatchEditDocumentPage: React.FC<BatchEditDocumentPageProps> = ({ documents, user, onBack, onSave, onSetDirty, t, onLogout, credits }) => {
  const [scannedDataMap, setScannedDataMap] = useState<Record<string, ScannedDataItem[]>>({});
  const [isDirtyMap, setIsDirtyMap] = useState<Record<string, boolean>>({});
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [editingDocumentName, setEditingDocumentName] = useState<string | null>(null);
  const [documentNames, setDocumentNames] = useState<Record<string, string>>({});
  const debounceTimer = useRef<number | null>(null);

  useEffect(() => {
    const initialData: Record<string, ScannedDataItem[]> = {};
    const initialNames: Record<string, string> = {};
    documents.forEach(doc => {
      initialData[doc.name] = doc.scannedData || generateMockScannedData(doc.template);
      initialNames[doc.name] = doc.name;
    });
    setScannedDataMap(initialData);
    setDocumentNames(initialNames);
  }, [documents]);

  const anyDirty = useMemo(() => Object.values(isDirtyMap).some(d => d), [isDirtyMap]);

  useEffect(() => {
    onSetDirty(anyDirty);
  }, [anyDirty, onSetDirty]);
  
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, []);

  const handleDataChange = (docName: string, itemId: number, field: string, newValue: any, lineItemId?: number) => {
    setIsDirtyMap(prev => ({...prev, [docName]: true}));
    setSaveStatus('idle');

    setScannedDataMap(prevMap => {
        const prevData = prevMap[docName] || [];
        const newData = prevData.map(item => {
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
        });
        return { ...prevMap, [docName]: newData };
    });
  };

  const downloadCSV = () => {
    if (documents.length === 0) return;

    let csvContent = "";
    
    // Get all data from all documents
    const allData: any[] = [];
    
    documents.forEach((doc, docIndex) => {
      const docData = scannedDataMap[doc.name] || [];
      docData.forEach((item, itemIndex) => {
        const { id, lineItems, ...mainData } = item;
        
        // Add main data with document info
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
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      const filename = documents.length === 1 
        ? documents[0].name.split('.').slice(0, -1).join('.') || 'document'
        : 'batch_documents';
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}_scanned_data.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleSaveAll = async () => {
    if (documents.length === 0) return;

    setSaveStatus('saving');
    
    try {
      // Save each document's OCR results
      const savePromises = documents.map(async (doc) => {
        const editedData = scannedDataMap[doc.name];
        if (editedData && isDirtyMap[doc.name]) {
          // Transform the data - remove 'id' fields
          const dataToSave = editedData.length === 1 
            ? (() => {
                const { id, ...rest } = editedData[0];
                return rest;
              })()
            : editedData.map(({ id, ...rest }) => rest);
          
          // Save to backend
          await apiService.updateDocumentOcrResults(doc.documentId, dataToSave);
        }
      });
      
      await Promise.all(savePromises);
      
      // Update local state after all saves complete
      const updatedDocs = documents.map(doc => {
        const editedData = scannedDataMap[doc.name];
        return {
            ...doc,
            scanDate: formatDate(new Date()),
            scannedData: editedData,
        };
      });
      
      onSave(updatedDocs);
      setSaveStatus('saved'); 
      setIsDirtyMap({});
      
      // Hide saved message after 3 seconds
      setTimeout(() => {
        setSaveStatus('idle');
      }, 3000);
    } catch (error) {
      console.error('Failed to save batch OCR results:', error);
      setSaveStatus('idle');
      alert('Failed to save changes. Please try again.');
    }
  };
  
  const dirtyCount = Object.values(isDirtyMap).filter(Boolean).length;
  
  const commonInfo = documents.length > 0 ? documents[0] : null;

  return (
    <div className="flex flex-col h-screen bg-[#F2F2F7]" style={{ touchAction: 'pan-y' }}>
      <Header
        title={t('batchEditDocPage.title')}
        onBack={onBack}
        user={user}
        onLogout={onLogout}
        credits={credits}
        t={t}
      />
      <main className="flex-1 overflow-y-auto overscroll-behavior-y-auto p-4 md:p-6 space-y-4" style={{ minHeight: 0 }}>
        {commonInfo && (
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('editDocPage.documentInfo')}</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 text-base mb-4 pb-4 border-b border-gray-200">
                    <div>
                        <p className="text-sm font-medium text-gray-500">{t('project')}</p>
                        <p className="font-semibold text-gray-800 truncate" title={commonInfo.template}>{commonInfo.template}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">{t('scanDate')}</p>
                        <p className="font-semibold text-gray-800">{commonInfo.scanDate}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-gray-500">{t('uploader')}</p>
                        <p className="font-semibold text-gray-800 truncate" title={commonInfo.uploader.name}>{commonInfo.uploader.name}</p>
                    </div>
                </div>
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <p className="text-sm font-medium text-gray-500">{t('editDocPage.fileNames', { count: documents.length })}</p>
                        <button
                            onClick={downloadCSV}
                            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
                        >
                            <DownloadIcon className="w-3 h-3" />
                            ดาวน์โหลด CSV
                        </button>
                    </div>
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 max-h-40 overflow-y-auto no-scrollbar">
                        <ul className="space-y-1.5">
                            {documents.map((doc, index) => (
                                <li key={doc.name} className="flex items-center gap-3 text-sm text-gray-700">
                                    <span className="flex-shrink-0 font-mono text-xs bg-gray-200 text-gray-600 rounded-full h-5 w-5 flex items-center justify-center">{index + 1}</span>
                                    {editingDocumentName === doc.name ? (
                                        <input
                                            type="text"
                                            value={documentNames[doc.name] || doc.name}
                                            onChange={(e) => setDocumentNames(prev => ({ ...prev, [doc.name]: e.target.value }))}
                                            onBlur={() => setEditingDocumentName(null)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') setEditingDocumentName(null);
                                                else if (e.key === 'Escape') {
                                                    setDocumentNames(prev => ({ ...prev, [doc.name]: doc.name }));
                                                    setEditingDocumentName(null);
                                                }
                                            }}
                                            className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                            autoFocus
                                        />
                                    ) : (
                                        <span 
                                            className="flex-1 truncate cursor-pointer hover:text-blue-600 transition-colors" 
                                            title={documentNames[doc.name] || doc.name}
                                            onClick={() => setEditingDocumentName(doc.name)}
                                        >
                                            {documentNames[doc.name] || doc.name}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {documents.map((doc, index) => (
            <div key={doc.name} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-col">
              <div className="flex items-center gap-3 mb-3">
                  <span className="font-bold text-lg text-gray-600 bg-gray-100 rounded-full h-8 w-8 flex items-center justify-center flex-shrink-0">{index + 1}</span>
                  <h2 className="font-semibold text-base text-gray-800 truncate" title={documentNames[doc.name] || doc.name}>
                    {documentNames[doc.name] || doc.name}
                  </h2>
              </div>
              <div className="flex-grow">
                <ScannedDataForm
                  data={scannedDataMap[doc.name] || []}
                  onDataChange={(itemId, field, newValue, lineItemId) => handleDataChange(doc.name, itemId, field, newValue, lineItemId)}
                  t={t}
                />
              </div>
            </div>
          ))}
        </div>
      </main>
      <footer className="relative bg-white/80 backdrop-blur-sm p-4 border-t border-gray-200">
        <div className="absolute top-1/2 left-4 -translate-y-1/2">
          <AutoSaveIndicator status={saveStatus} t={t} />
        </div>
        <button
          onClick={handleSaveAll}
          disabled={documents.length === 0 || saveStatus === 'saving' || !anyDirty}
          className="w-full bg-black text-white font-semibold py-3 rounded-lg hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed text-base flex items-center justify-center gap-2"
        >
          {saveStatus === 'saving' ? (
            <>
              <SpinnerIcon />
              <span>{t('saving')}</span>
            </>
          ) : (
            <>
              {t('saveAll')}
              {dirtyCount > 0 && (
                <span className="ml-1 text-sm opacity-75">({dirtyCount})</span>
              )}
            </>
          )}
        </button>
      </footer>
    </div>
  );
};


export default EditDocumentPage;
