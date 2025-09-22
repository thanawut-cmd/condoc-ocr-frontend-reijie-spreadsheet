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

// Transform real OCR data to UI format
const transformOcrDataToUiFormat = (ocrData: any): ScannedDataItem[] => {
    console.log('🔄 Transforming OCR data to UI format:', ocrData);
    
    if (!ocrData) {
        console.log('❌ No OCR data provided, using empty data');
        return [];
    }
    
    // Convert lineItems from OCR format to UI format
    const transformLineItems = (lineItems: any[]): any[] => {
        if (!Array.isArray(lineItems)) return [];
        
        return lineItems.map((item, index) => ({
            id: index + 1,
            itemNo: item.itemNo || (index + 1),
            vatType: item.vatType || '-',
            unitCode: item.unitCode || 'unit',
            unitPrice: item.unitPrice || 0,
            productionName: item.productionName || item.productName || '-',
            billedQuantity: item.billedQuantity || item.quantity || 0,
            netLineTotalAmount: item.netLineTotalAmount || item.totalAmount || 0,
            lineTaxAmount: item.lineTaxAmount || item.taxAmount || 0,
            netLineIncludingTax: item.netLineIncludingTax || item.totalIncludingTax || 0
        }));
    };
    
    // Transform main document data
    const transformedData: ScannedDataItem = {
        id: 1,
        // Document basic info
        docType: ocrData.docType || '',
        docTypeCode: ocrData.docTypeCode || '',
        docName: ocrData.docName || '',
        docID: ocrData.docID || '',
        token: ocrData.token || '',
        
        // Date and time
        issuedDateTime: ocrData.issuedDateTime || '',
        createDateTime: ocrData.createDateTime || '',
        deliveryDateTime: ocrData.deliveryDateTime || '',
        
        // Amounts
        lineTotalAmount: ocrData.lineTotalAmount || 0,
        taxBasisFRE: ocrData.taxBasisFRE || 0,
        taxBasisVAT0: ocrData.taxBasisVAT0 || 0,
        taxBasisVAT7: ocrData.taxBasisVAT7 || 0,
        taxCalculateRate7: ocrData.taxCalculateRate7 || 0,
        topUpDiscount: ocrData.topUpDiscount || 0,
        totalBillDiscount: ocrData.totalBillDiscount || 0,
        totalBillCharge: ocrData.totalBillCharge || 0,
        totalTaxBasisAmount: ocrData.totalTaxBasisAmount || 0,
        netTaxTotalAmount: ocrData.netTaxTotalAmount || 0,
        grandTotalAmount: ocrData.grandTotalAmount || 0,
        currencyCode: ocrData.currencyCode || 'THB',
        
        // Buyer info
        buyerType: ocrData.buyerType || '',
        buyerTaxID: ocrData.buyerTaxID || '',
        buyerCode: ocrData.buyerCode || '',
        buyerName: ocrData.buyerName || '',
        buyerBranch: ocrData.buyerBranch || '',
        buyerAddress: ocrData.buyerAddress || '',
        buyerAddress2: ocrData.buyerAddress2 || '',
        buyerPostcode: ocrData.buyerPostcode || '',
        buyerEmail: ocrData.buyerEmail || '',
        buyerTelephone: ocrData.buyerTelephone || '',
        buyerCountryID: ocrData.buyerCountryID || '',
        
        // Seller info
        sellerType: ocrData.sellerType || '',
        sellerTaxID: ocrData.sellerTaxID || '',
        sellerName: ocrData.sellerName || '',
        sellerBranch: ocrData.sellerBranch || '',
        sellerAddress: ocrData.sellerAddress || '',
        sellerAddress2: ocrData.sellerAddress2 || '',
        sellerPostcode: ocrData.sellerPostcode || '',
        sellerCountryID: ocrData.sellerCountryID || '',
        sellerTelephone: ocrData.sellerTelephone || '',
        
        // Location details
        buildNumber: ocrData.buildNumber || '',
        buildName: ocrData.buildName || '',
        soiName: ocrData.soiName || '',
        village: ocrData.village || '',
        mooNumber: ocrData.mooNumber || '',
        streetName: ocrData.streetName || '',
        citySubDivisionID: ocrData.citySubDivisionID || '',
        cityID: ocrData.cityID || '',
        countrySubDivisionID: ocrData.countrySubDivisionID || '',
        
        // Sale info
        saleCode: ocrData.saleCode || '',
        saleName: ocrData.saleName || '',
        posID: ocrData.posID || '',
        
        // Additional info
        purposeCode: ocrData.purposeCode || '',
        purpose: ocrData.purpose || '',
        refDocID: ocrData.refDocID || '',
        refDocIssuedDate: ocrData.refDocIssuedDate || '',
        refDocTypeCode: ocrData.refDocTypeCode || '',
        dueDateTime: ocrData.dueDateTime || '',
        paymentCondition: ocrData.paymentCondition || '',
        
        // Additional fields
        additional1: ocrData.additional1 || '',
        additional2: ocrData.additional2 || '',
        additional3: ocrData.additional3 || '',
        additional4: ocrData.additional4 || '',
        additional5: ocrData.additional5 || '',
        
        // Notes
        noteSubject: ocrData.noteSubject || '',
        noteContent: ocrData.noteContent || '',
        
        // Line items
        lineItems: transformLineItems(ocrData.lineItems || [])
    };
    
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
      const displayKeys = keys.filter(k => k !== 'id' && k !== '_id' && k !== 'createdAt' && k !== 'updatedAt').slice(0, 2);
      
      for (const key of displayKeys) {
        if (value[key] !== null && value[key] !== undefined) {
          const val = value[key];
          if (typeof val === 'number') {
            summaryParts.push(`${key}: ${val.toLocaleString()}`);
          } else if (typeof val === 'string') {
            summaryParts.push(`${key}: ${val.substring(0, 30)}`);
          } else if (typeof val === 'boolean') {
            summaryParts.push(`${key}: ${val ? 'ใช่' : 'ไม่ใช่'}`);
          }
          // Skip nested objects/arrays in summary
        }
      }
      
      if (summaryParts.length > 0) {
        return summaryParts.join(', ');
      }
      
      // As a last resort, show field count
      return `[ข้อมูล ${keys.length} ฟิลด์]`;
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
    <span className="text-gray-700 text-sm">
      {summary}{entries.length > 2 && <span className="text-gray-400"> ...</span>}
    </span>
  );
};

const EditableField: React.FC<{ value: any; onChange: (newValue: any) => void; fieldId?: string }> = ({ value, onChange, fieldId }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [currentValue, setCurrentValue] = useState(() => formatDisplayValue(value));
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
  const formattedValue = formatDisplayValue(value);

  useEffect(() => {
    // Only update currentValue when value changes AND user is not editing
    if (!isEditing) {
      setCurrentValue(formatDisplayValue(value));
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
        // Include ALL fields even if they are null or undefined
        const mainFields = Object.keys(item).filter(key => 
            key !== 'id' && 
            key !== 'lineItems'
        );
        const lineItems = item.lineItems || [];

        // Thai labels for better UX
        const fieldLabels: Record<string, string> = {
            'docID': 'รหัสเอกสาร',
            'docName': 'ชื่อเอกสาร', 
            'docType': 'ประเภทเอกสาร',
            'docTypeCode': 'รหัสประเภทเอกสาร',
            'issuedDateTime': 'วันที่ออกเอกสาร',
            'buyerName': 'ชื่อผู้ซื้อ',
            'buyerType': 'ประเภทผู้ซื้อ',
            'buyerTaxID': 'เลขประจำตัวผู้เสียภาษี (ผู้ซื้อ)',
            'buyerAddress': 'ที่อยู่ผู้ซื้อ',
            'buyerPostcode': 'รหัสไปรษณีย์ผู้ซื้อ',
            'buyerCountryID': 'รหัสประเทศผู้ซื้อ',
            'sellerName': 'ชื่อผู้ขาย',
            'sellerType': 'ประเภทผู้ขาย',
            'sellerTaxID': 'เลขประจำตัวผู้เสียภาษี (ผู้ขาย)',
            'sellerAddress': 'ที่อยู่ผู้ขาย',
            'sellerPostcode': 'รหัสไปรษณีย์ผู้ขาย',
            'sellerCountryID': 'รหัสประเทศผู้ขาย',
            'sellerBranch': 'สาขาผู้ขาย',
            'cityID': 'รหัสเมือง',
            'citySubDivisionID': 'รหัสเขต/อำเภอ',
            'countrySubDivisionID': 'รหัสจังหวัด',
            'streetName': 'ชื่อถนน',
            'buildName': 'ชื่ออาคาร',
            'buildNumber': 'เลขที่',
            'soiName': 'ซอย',
            'lineTotalAmount': 'ยอดรวมสินค้า',
            'grandTotalAmount': 'ยอดรวมทั้งหมด',
            'totalBillCharge': 'ค่าบริการรวม',
            'totalBillDiscount': 'ส่วนลดรวม',
            'totalTaxBasisAmount': 'ฐานภาษีรวม',
            'netTaxTotalAmount': 'ภาษีรวม',
            'taxBasisFRE': 'ฐานภาษี (ยกเว้น)',
            'taxBasisVAT0': 'ฐานภาษี (อัตรา 0%)',
            'taxBasisVAT7': 'ฐานภาษี (อัตรา 7%)',
            'taxCalculateRate7': 'ภาษี 7%',
            'currencyCode': 'รหัสสกุลเงิน'
        };

        const renderField = (header: string) => {
            // For product arrays, show count in label
            const fieldValue = item[header];
            const isProductArray = Array.isArray(fieldValue) && fieldValue.length > 0 && 
                typeof fieldValue[0] === 'object' && 
                (fieldValue[0].hasOwnProperty('Name') || fieldValue[0].hasOwnProperty('name') ||
                 fieldValue[0].hasOwnProperty('ชื่อสินค้า') || fieldValue[0].hasOwnProperty('SAMPLE') || 
                 fieldValue[0].hasOwnProperty('รายการ') || fieldValue[0].hasOwnProperty('Item') ||
                 fieldValue[0].hasOwnProperty('item'));
                 
            const labelText = isProductArray ? 
                `${fieldLabels[header] || header} (${fieldValue.length} รายการ)` : 
                (fieldLabels[header] || header);
            
            return (
                <div key={`field-${item.id}-${header}`}>
                    <label className="block text-sm font-medium text-gray-500 mb-1">
                        {labelText}
                    </label>
                    <div className="bg-white border border-gray-300 rounded-lg overflow-hidden focus-within:ring-1 focus-within:ring-black focus-within:border-black">
                        <EditableField
                            key={`editable-${item.id}-${header}`}
                            fieldId={`${item.id}-${header}`}
                            value={item[header]}
                            onChange={(newValue) => onDataChange(item.id, header, newValue)}
                        />
                    </div>
                </div>
            );
        };

        // Group fields by category for better organization
        const documentFields = mainFields.filter(field => 
            ['docID', 'docName', 'docType', 'docTypeCode', 'issuedDateTime'].includes(field)
        );
        const buyerFields = mainFields.filter(field => 
            ['buyerName', 'buyerType', 'buyerTaxID', 'buyerAddress', 'buyerPostcode', 'buyerCountryID'].includes(field)
        );
        const sellerFields = mainFields.filter(field => 
            ['sellerName', 'sellerType', 'sellerTaxID', 'sellerAddress', 'sellerPostcode', 'sellerCountryID', 'sellerBranch'].includes(field)
        );
        const locationFields = mainFields.filter(field => 
            ['cityID', 'citySubDivisionID', 'countrySubDivisionID', 'streetName', 'buildName', 'buildNumber', 'soiName'].includes(field)
        );
        const amountFields = mainFields.filter(field => 
            ['lineTotalAmount', 'grandTotalAmount', 'totalBillCharge', 'totalBillDiscount', 'totalTaxBasisAmount', 'netTaxTotalAmount'].includes(field)
        );
        const taxFields = mainFields.filter(field => 
            ['taxBasisFRE', 'taxBasisVAT0', 'taxBasisVAT7', 'taxCalculateRate7', 'currencyCode'].includes(field)
        );
        const otherFields = mainFields.filter(field => 
            ![...documentFields, ...buyerFields, ...sellerFields, ...locationFields, ...amountFields, ...taxFields].includes(field)
        );

        const renderSection = (title: string, fields: string[]) => {
            if (fields.length === 0) return null;
            return (
                <div key={title} className="mb-6">
                    <h4 className="text-lg font-semibold text-gray-800 mb-3 pb-2 border-b border-gray-200">{title}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {fields.map(renderField)}
                    </div>
                </div>
            );
        };

        // Define better Thai headers for line items
        const lineItemFieldMapping: Record<string, string> = {
            'itemNo': 'ลำดับ',
            'vatType': 'VAT',
            'unitCode': 'หน่วย',
            'unitPrice': 'ราคา/หน่วย',
            'productionName': 'ชื่อสินค้า',
            'billedQuantity': 'จำนวน',
            'netLineTotalAmount': 'รวม (ไม่รวม VAT)',
            'lineTaxAmount': 'ภาษี',
            'netLineIncludingTax': 'รวม (รวม VAT)'
        };
        
        const lineItemHeaders = lineItems.length > 0 ? Object.keys(lineItems[0]).filter(key => key !== 'id') : [];
        const displayHeaders = lineItemHeaders.map(header => lineItemFieldMapping[header] || header);
        
        return (
            <div className="space-y-4">
                {renderSection('รายละเอียดใบเอกสาร', documentFields)}
                {renderSection('ข้อมูลผู้ซื้อ', buyerFields)}
                {renderSection('ข้อมูลผู้ขาย', sellerFields)}
                {renderSection('ข้อมูลสถานที่', locationFields)}
                {renderSection('ข้อมูลจำนวนเงิน', amountFields)}
                {renderSection('ข้อมูลภาษี', taxFields)}
                {renderSection('ข้อมูลอื่นๆ', otherFields)}

                {lineItems.length > 0 && (
                    <div className="space-y-3">
                        <h3 className="text-xl font-bold text-gray-800 px-1">{t('editDocPage.infoScannedByAI')} (Line Items)</h3>
                        <div className="bg-white border border-gray-300 rounded-lg overflow-hidden">
                            <table className="w-full text-base">
                                <thead className="bg-gray-50">
                                    <tr>
                                        {displayHeaders.map((displayHeader, index) => (
                                            <th key={lineItemHeaders[index]} className="p-3 font-semibold text-gray-500 text-left border-b border-r last:border-r-0 border-gray-300">
                                                {displayHeader}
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
                                                        fieldId={`${lineItem.id}-${header}`}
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
    // Include ALL fields even if they are null or undefined
    const allFields = new Set<string>();
    data.forEach(item => {
        Object.keys(item).forEach(key => {
            if (key !== 'id' && key !== 'lineItems') {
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
                                            fieldId={`table-${item.id}-${header}`}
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
                                            fieldId={`mobile-${item.id}-${header}`}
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

            {/* Items table for each main item */}
            {data.map((item, index) => {
                const items = item.Items;
                if (!items || !Array.isArray(items) || items.length === 0) return null;

                return (
                    <div key={`items-table-${item.id}`} className="space-y-3">
                        <h4 className="text-lg font-semibold text-gray-700 px-1">
                            เอกสาร {index + 1} - รายการสินค้า ({items.length} รายการ)
                        </h4>
                        
                        {/* Desktop: Items table */}
                        <div className="hidden md:block bg-white border border-gray-300 rounded-lg overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50 border-b border-gray-300">
                                        <tr>
                                            <th className="p-3 font-medium text-gray-700 text-left w-12">#</th>
                                            <th className="p-3 font-medium text-gray-700 text-left w-32">รหัสสินค้า</th>
                                            <th className="p-3 font-medium text-gray-700 text-left min-w-[300px]">ชื่อสินค้า</th>
                                            <th className="p-3 font-medium text-gray-700 text-center w-20">จำนวน</th>
                                            <th className="p-3 font-medium text-gray-700 text-center w-16">หน่วย</th>
                                            <th className="p-3 font-medium text-gray-700 text-right w-32">ราคาต่อหน่วย</th>
                                            <th className="p-3 font-medium text-gray-700 text-right w-32 font-semibold">รวมเป็นเงิน</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {items.map((itemData, itemIdx) => (
                                            <tr key={itemIdx} className="hover:bg-gray-50 transition-colors">
                                                <td className="p-3 text-gray-600 text-center">{itemIdx + 1}</td>
                                                <td className="p-0">
                                                    <EditableField
                                                        fieldId={`items-code-${item.id}-${itemIdx}`}
                                                        value={itemData.ItemCode || ''}
                                                        onChange={(newValue) => {
                                                            const newItems = [...items];
                                                            newItems[itemIdx] = { ...newItems[itemIdx], ItemCode: newValue };
                                                            onDataChange(item.id, 'Items', newItems);
                                                        }}
                                                    />
                                                </td>
                                                <td className="p-0">
                                                    <EditableField
                                                        fieldId={`items-name-${item.id}-${itemIdx}`}
                                                        value={itemData.ItemName || ''}
                                                        onChange={(newValue) => {
                                                            const newItems = [...items];
                                                            newItems[itemIdx] = { ...newItems[itemIdx], ItemName: newValue };
                                                            onDataChange(item.id, 'Items', newItems);
                                                        }}
                                                    />
                                                </td>
                                                <td className="p-0 text-center">
                                                    <EditableField
                                                        fieldId={`items-qty-${item.id}-${itemIdx}`}
                                                        value={itemData.Quantity || ''}
                                                        onChange={(newValue) => {
                                                            const newItems = [...items];
                                                            newItems[itemIdx] = { ...newItems[itemIdx], Quantity: newValue };
                                                            onDataChange(item.id, 'Items', newItems);
                                                        }}
                                                    />
                                                </td>
                                                <td className="p-0 text-center">
                                                    <EditableField
                                                        fieldId={`items-unit-${item.id}-${itemIdx}`}
                                                        value={itemData.Unit || ''}
                                                        onChange={(newValue) => {
                                                            const newItems = [...items];
                                                            newItems[itemIdx] = { ...newItems[itemIdx], Unit: newValue };
                                                            onDataChange(item.id, 'Items', newItems);
                                                        }}
                                                    />
                                                </td>
                                                <td className="p-0 text-right">
                                                    <EditableField
                                                        fieldId={`items-price-${item.id}-${itemIdx}`}
                                                        value={itemData.UnitPrice || ''}
                                                        onChange={(newValue) => {
                                                            const newItems = [...items];
                                                            newItems[itemIdx] = { ...newItems[itemIdx], UnitPrice: newValue };
                                                            onDataChange(item.id, 'Items', newItems);
                                                        }}
                                                    />
                                                </td>
                                                <td className="p-0 text-right font-semibold">
                                                    <EditableField
                                                        fieldId={`items-amount-${item.id}-${itemIdx}`}
                                                        value={itemData.Amount || ''}
                                                        onChange={(newValue) => {
                                                            const newItems = [...items];
                                                            newItems[itemIdx] = { ...newItems[itemIdx], Amount: newValue };
                                                            onDataChange(item.id, 'Items', newItems);
                                                        }}
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Mobile: Items card view */}
                        <div className="md:hidden space-y-3">
                            {items.map((itemData, itemIdx) => (
                                <div key={itemIdx} className="bg-white border border-gray-300 rounded-lg p-4 space-y-3">
                                    <div className="font-semibold text-gray-700">รายการที่ {itemIdx + 1}</div>
                                    
                                    <div>
                                        <label className="block text-sm font-medium text-gray-600 mb-1">รหัสสินค้า</label>
                                        <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                                            <EditableField
                                                fieldId={`mobile-items-code-${item.id}-${itemIdx}`}
                                                value={itemData.ItemCode || ''}
                                                onChange={(newValue) => {
                                                    const newItems = [...items];
                                                    newItems[itemIdx] = { ...newItems[itemIdx], ItemCode: newValue };
                                                    onDataChange(item.id, 'Items', newItems);
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-600 mb-1">ชื่อสินค้า</label>
                                        <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                                            <EditableField
                                                fieldId={`mobile-items-name-${item.id}-${itemIdx}`}
                                                value={itemData.ItemName || ''}
                                                onChange={(newValue) => {
                                                    const newItems = [...items];
                                                    newItems[itemIdx] = { ...newItems[itemIdx], ItemName: newValue };
                                                    onDataChange(item.id, 'Items', newItems);
                                                }}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-600 mb-1">จำนวน</label>
                                            <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                                                <EditableField
                                                    fieldId={`mobile-items-qty-${item.id}-${itemIdx}`}
                                                    value={itemData.Quantity || ''}
                                                    onChange={(newValue) => {
                                                        const newItems = [...items];
                                                        newItems[itemIdx] = { ...newItems[itemIdx], Quantity: newValue };
                                                        onDataChange(item.id, 'Items', newItems);
                                                    }}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-600 mb-1">หน่วย</label>
                                            <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                                                <EditableField
                                                    fieldId={`mobile-items-unit-${item.id}-${itemIdx}`}
                                                    value={itemData.Unit || ''}
                                                    onChange={(newValue) => {
                                                        const newItems = [...items];
                                                        newItems[itemIdx] = { ...newItems[itemIdx], Unit: newValue };
                                                        onDataChange(item.id, 'Items', newItems);
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-600 mb-1">ราคาต่อหน่วย</label>
                                            <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                                                <EditableField
                                                    fieldId={`mobile-items-price-${item.id}-${itemIdx}`}
                                                    value={itemData.UnitPrice || ''}
                                                    onChange={(newValue) => {
                                                        const newItems = [...items];
                                                        newItems[itemIdx] = { ...newItems[itemIdx], UnitPrice: newValue };
                                                        onDataChange(item.id, 'Items', newItems);
                                                    }}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-600 mb-1 font-semibold">รวมเป็นเงิน</label>
                                            <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden">
                                                <EditableField
                                                    fieldId={`mobile-items-amount-${item.id}-${itemIdx}`}
                                                    value={itemData.Amount || ''}
                                                    onChange={(newValue) => {
                                                        const newItems = [...items];
                                                        newItems[itemIdx] = { ...newItems[itemIdx], Amount: newValue };
                                                        onDataChange(item.id, 'Items', newItems);
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            })}

            {/* Line items for each main item */}
            {data.map((item, index) => {
                const lineItems = item.lineItems || [];
                if (lineItems.length === 0) return null;

                // Define better Thai headers for line items (same as single document view)
                const lineItemFieldMapping: Record<string, string> = {
                    'itemNo': 'ลำดับ',
                    'vatType': 'VAT',
                    'unitCode': 'หน่วย',
                    'unitPrice': 'ราคา/หน่วย',
                    'productionName': 'ชื่อสินค้า',
                    'billedQuantity': 'จำนวน',
                    'netLineTotalAmount': 'รวม (ไม่รวม VAT)',
                    'lineTaxAmount': 'ภาษี',
                    'netLineIncludingTax': 'รวม (รวม VAT)'
                };

                const lineItemHeaders = Object.keys(lineItems[0]).filter(key => key !== 'id');
                const displayHeaders = lineItemHeaders.map(header => lineItemFieldMapping[header] || header);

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
                                            {displayHeaders.map((displayHeader, idx) => {
                                                const header = lineItemHeaders[idx];
                                                const isItemColumn = header === 'productionName' || header === 'Item' || header === 'รายการ' || header === 'ชื่อสินค้า';
                                                const isQtyColumn = header === 'billedQuantity' || header === 'Qty' || header === 'จำนวน';
                                                const isPriceColumn = header === 'unitPrice' || header === 'Price' || header === 'ราคา';
                                                const isTotalColumn = header === 'netLineIncludingTax' || header === 'Total' || header === 'รวม';
                                                
                                                return (
                                                    <th key={header} className={`p-3 font-medium text-gray-700 text-left whitespace-nowrap ${
                                                        idx === 0 ? 'sticky left-0 bg-gray-50 z-10 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]' : ''
                                                    } ${
                                                        isItemColumn ? 'min-w-[250px]' : 
                                                        isQtyColumn ? 'w-24 text-center' :
                                                        isPriceColumn ? 'w-36 text-right' :
                                                        isTotalColumn ? 'w-36 text-right font-semibold' : 'min-w-[150px]'
                                                    }`}>
                                                        {displayHeader}
                                                    </th>
                                                );
                                            })}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {lineItems.map((lineItem, rowIdx) => (
                                            <tr key={lineItem.id} className="hover:bg-gray-50 transition-colors">
                                                {lineItemHeaders.map((header, colIdx) => {
                                                    const isQtyColumn = header === 'billedQuantity' || header === 'Qty' || header === 'จำนวน';
                                                    const isPriceColumn = header === 'unitPrice' || header === 'Price' || header === 'ราคา';
                                                    const isTotalColumn = header === 'netLineIncludingTax' || header === 'Total' || header === 'รวม';
                                                    
                                                    return (
                                                        <td key={`${lineItem.id}-${header}`} className={`p-0 ${
                                                            colIdx === 0 ? 'sticky left-0 bg-white z-10 shadow-[2px_0_4px_-2px_rgba(0,0,0,0.1)]' : ''
                                                        } ${
                                                            isQtyColumn ? 'text-center' :
                                                            isPriceColumn || isTotalColumn ? 'text-right' : ''
                                                        }`}>
                                                            <EditableField
                                                                fieldId={`desktop-line-${lineItem.id}-${header}`}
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
                                            {displayHeaders.map((displayHeader, index) => {
                                                const header = lineItemHeaders[index];
                                                return (
                                                <div key={`${lineItem.id}-${header}`} className="mb-3 last:mb-0">
                                                    <label className="block text-sm font-medium text-gray-600 mb-1">
                                                        {displayHeader}
                                                    </label>
                                                    <div className="bg-white border border-gray-200 rounded-md overflow-hidden focus-within:ring-1 focus-within:ring-black focus-within:border-black">
                                                        <EditableField
                                                            fieldId={`mobile-line-${lineItem.id}-${header}`}
                                                            value={lineItem[header] || ''}
                                                            onChange={(newValue) => onDataChange(item.id, header, newValue, lineItem.id)}
                                                        />
                                                    </div>
                                                </div>
                                                );
                                            })}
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


// SpinnerIcon component for save button
const SpinnerIcon: React.FC = () => (
    <svg className="animate-spin h-5 w-5 text-gray-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
);


const EditDocumentPage: React.FC<EditDocumentPageProps> = ({ document, user, onBack, onSave, onSetDirty, t, onLogout, credits }) => {
  const [docState, setDocState] = useState(document);
  const [scannedData, setScannedData] = useState<ScannedDataItem[]>([]);
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving'>('idle');
  const [isLoadingOcrData, setIsLoadingOcrData] = useState(true);
  const [isEditingName, setIsEditingName] = useState(false);
  const [documentName, setDocumentName] = useState(document.name);
  const debounceTimer = useRef<number | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  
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
        const response = await apiService.getDocumentOcrResults(document.documentId);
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
          if (response.success && response.data) {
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
      console.log('  - Document ID:', document.documentId);
      console.log('  - Project ID:', document.projectId);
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
        documentId: document.documentId,
        projectId: document.projectId,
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
          await apiService.updateDocumentOcrResults(document.documentId, dataToSave);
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
          const updatedDoc = {
              ...document,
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
        {/* External Integration Fields for sellerId users */}
        {isExternalUser && (
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">ข้อมูลเพิ่มเติม</h3>
              {isDocumentLocked && (
                <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
                  🔒 เอกสารถูกล็อค
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <ScannedDataForm
                data={scannedData}
                onDataChange={handleDataChange}
                t={t}
                isLoading={isLoadingOcrData}
            />
        </div>
      </main>
      <footer className="bg-white/80 backdrop-blur-sm p-4 border-t border-gray-200">
        <button
          onClick={handleSave}
          disabled={saveStatus === 'saving' || isAuthenticating || isDocumentLocked || (!isExternalUser && !isDirty)}
          className="w-full bg-black text-white font-semibold py-3 rounded-lg hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed text-base flex items-center justify-center gap-2"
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
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving'>('idle');
  const [editingDocumentName, setEditingDocumentName] = useState<string | null>(null);
  const [documentNames, setDocumentNames] = useState<Record<string, string>>({});
  const debounceTimer = useRef<number | null>(null);

  useEffect(() => {
    const initialData: Record<string, ScannedDataItem[]> = {};
    const initialNames: Record<string, string> = {};
    documents.forEach(doc => {
      // Check if document has real OCR data
      if (doc.scannedData && doc.scannedData.length > 0) {
        // Use existing scanned data
        initialData[doc.name] = doc.scannedData;
      } else {
        // Use mock data for documents without OCR results
        initialData[doc.name] = generateMockScannedData(doc.template);
      }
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
      setSaveStatus('idle'); 
      setIsDirtyMap({});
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
      <footer className="bg-white/80 backdrop-blur-sm p-4 border-t border-gray-200">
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
