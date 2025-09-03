import React, { useState, useRef, useEffect } from 'react';

interface EditableProductTableProps {
  value: any[];
  onChange: (newValue: any[]) => void;
}

const EditableProductTable: React.FC<EditableProductTableProps> = ({ value, onChange }) => {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [items, setItems] = React.useState(value);
  const [editingCell, setEditingCell] = React.useState<{ row: number; field: string } | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setItems(value);
  }, [value]);

  React.useEffect(() => {
    if (editingCell && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingCell]);

  const handleCellClick = (row: number, field: string) => {
    setEditingCell({ row, field });
  };

  const handleCellChange = (newValue: string, row: number, field: string) => {
    const newItems = [...items];
    newItems[row] = {
      ...newItems[row],
      [field]: newValue
    };
    setItems(newItems);
  };

  const handleCellBlur = () => {
    onChange(items);
    setEditingCell(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      handleCellBlur();
    } else if (e.key === 'Escape') {
      setEditingCell(null);
      setItems(value);
    }
  };

  // ดึงชื่อ field ที่ใช้ได้จาก item แรก
  const getFieldNames = () => {
    if (items.length === 0) return { item: 'รายการ', qty: 'จำนวน', price: 'ราคา', total: 'รวม' };
    
    const firstItem = items[0];
    return {
      item: firstItem.hasOwnProperty('รายการ') ? 'รายการ' : 
            firstItem.hasOwnProperty('ชื่อสินค้า') ? 'ชื่อสินค้า' :
            firstItem.hasOwnProperty('SAMPLE') ? 'SAMPLE' :
            firstItem.hasOwnProperty('Item') ? 'Item' : 
            firstItem.hasOwnProperty('item') ? 'item' : 'name',
      qty: firstItem.hasOwnProperty('จำนวน') ? 'จำนวน' :
           firstItem.hasOwnProperty('Qty') ? 'Qty' : 
           firstItem.hasOwnProperty('quantity') ? 'quantity' : 'qty',
      price: firstItem.hasOwnProperty('ราคา') ? 'ราคา' :
             firstItem.hasOwnProperty('Price') ? 'Price' : 'price',
      total: firstItem.hasOwnProperty('รวม') ? 'รวม' :
             firstItem.hasOwnProperty('Total') ? 'Total' : 'total'
    };
  };

  const fieldNames = getFieldNames();

  const renderEditableCell = (item: any, idx: number, field: string, value: any) => {
    const isEditing = editingCell?.row === idx && editingCell?.field === field;

    if (isEditing) {
      return (
        <input
          ref={inputRef}
          type="text"
          value={value || ''}
          onChange={(e) => handleCellChange(e.target.value, idx, field)}
          onBlur={handleCellBlur}
          onKeyDown={handleKeyDown}
          className="w-full px-2 py-1 text-sm border border-blue-500 rounded outline-none"
          style={{ textAlign: field === fieldNames.qty || field === fieldNames.price || field === fieldNames.total ? 'right' : 'left' }}
        />
      );
    }

    return (
      <div 
        className="px-2 py-1 cursor-pointer hover:bg-gray-100 rounded text-sm"
        onClick={() => handleCellClick(idx, field)}
        style={{ textAlign: field === fieldNames.qty ? 'center' : field === fieldNames.price || field === fieldNames.total ? 'right' : 'left' }}
      >
        {value || <span className="text-gray-400">-</span>}
      </div>
    );
  };

  return (
    <div className="w-full">
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsExpanded(!isExpanded);
        }}
        className="flex items-center justify-between w-full px-3 py-2 text-left bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-300 transition-colors"
      >
        <span className="text-sm font-medium text-gray-700">
          {items.length} รายการสินค้า
        </span>
        <svg 
          className={`w-5 h-5 text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`} 
          fill="none" 
          viewBox="0 0 24 24" 
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      
      {isExpanded && (
        <div className="mt-2 bg-white border border-gray-300 rounded-lg overflow-hidden shadow-sm">
          <div className="p-2 bg-blue-50 border-b border-blue-200">
            <p className="text-xs text-blue-700 font-medium">คลิกที่ช่องเพื่อแก้ไขข้อมูล</p>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-3 py-2 font-medium text-gray-600 w-8">#</th>
                <th className="text-left px-3 py-2 font-medium text-gray-600">รายการ</th>
                <th className="text-center px-3 py-2 font-medium text-gray-600 w-20">จำนวน</th>
                <th className="text-right px-3 py-2 font-medium text-gray-600 w-28">ราคา</th>
                <th className="text-right px-3 py-2 font-medium text-gray-600 w-28">รวม</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((item, idx) => {
                const productName = item[fieldNames.item] || '';
                const qty = item[fieldNames.qty] || '';
                const price = item[fieldNames.price] || '';
                const total = item[fieldNames.total] || '';
                
                return (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-3 py-2 text-gray-500">{idx + 1}</td>
                    <td className="px-3 py-2">
                      {renderEditableCell(item, idx, fieldNames.item, productName)}
                    </td>
                    <td className="px-3 py-2">
                      {renderEditableCell(item, idx, fieldNames.qty, qty)}
                    </td>
                    <td className="px-3 py-2">
                      {renderEditableCell(item, idx, fieldNames.price, price)}
                    </td>
                    <td className="px-3 py-2">
                      {renderEditableCell(item, idx, fieldNames.total, total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="p-2 bg-gray-50 border-t border-gray-200">
            <p className="text-xs text-gray-600">กด Enter เพื่อบันทึก, Esc เพื่อยกเลิก</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditableProductTable;