import React, { useState, useRef, useEffect } from 'react';

interface EditableProductTableProps {
  value: any[];
  onChange: (newValue: any[]) => void;
}

const EditableProductTable: React.FC<EditableProductTableProps> = ({ value, onChange }) => {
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
    if (items.length === 0) return { item: 'รายการ', qty: 'จำนวน', unit: 'หน่วย', price: 'ราคา', total: 'รวม' };
    
    const firstItem = items[0];
    return {
      code: firstItem.hasOwnProperty('ItemCode') ? 'ItemCode' : // API structure first
            firstItem.hasOwnProperty('Code') ? 'Code' :
            firstItem.hasOwnProperty('รหัส') ? 'รหัส' : 'ItemCode',
      item: firstItem.hasOwnProperty('ItemName') ? 'ItemName' :  // API structure first
            firstItem.hasOwnProperty('Name') ? 'Name' :  // Check capital N (from API)
            firstItem.hasOwnProperty('name') ? 'name' :
            firstItem.hasOwnProperty('รายการ') ? 'รายการ' : 
            firstItem.hasOwnProperty('ชื่อสินค้า') ? 'ชื่อสินค้า' :
            firstItem.hasOwnProperty('SAMPLE') ? 'SAMPLE' :
            firstItem.hasOwnProperty('Item') ? 'Item' : 
            firstItem.hasOwnProperty('item') ? 'item' : 'ItemName',
      qty: firstItem.hasOwnProperty('Quantity') ? 'Quantity' :  // API structure first
           firstItem.hasOwnProperty('QTY') ? 'QTY' :  // Check capital QTY (from API)
           firstItem.hasOwnProperty('Qty') ? 'Qty' :
           firstItem.hasOwnProperty('จำนวน') ? 'จำนวน' :
           firstItem.hasOwnProperty('quantity') ? 'quantity' : 'Quantity',
      unit: firstItem.hasOwnProperty('Unit') ? 'Unit' :  // Check capital Unit (from API)
            firstItem.hasOwnProperty('unit') ? 'unit' :
            firstItem.hasOwnProperty('หน่วย') ? 'หน่วย' : 'Unit',
      price: firstItem.hasOwnProperty('UnitPrice') ? 'UnitPrice' : // API structure first
             firstItem.hasOwnProperty('Price') ? 'Price' :
             firstItem.hasOwnProperty('ราคา') ? 'ราคา' :
             firstItem.hasOwnProperty('price') ? 'price' : 'UnitPrice',
      total: firstItem.hasOwnProperty('Amount') ? 'Amount' : // API structure first
             firstItem.hasOwnProperty('Total') ? 'Total' :  // Check capital Total (from API)
             firstItem.hasOwnProperty('รวม') ? 'รวม' :
             firstItem.hasOwnProperty('total') ? 'total' : 'Amount'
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
          className="w-full px-2 py-1 text-[14px] border border-blue-500 rounded outline-none font-[Arial]"
          style={{ textAlign: field === fieldNames.price || field === fieldNames.total ? 'right' : field === fieldNames.qty || field === fieldNames.unit ? 'center' : 'left' }}
        />
      );
    }

    return (
      <div 
        className="px-2 py-1 cursor-pointer hover:bg-gray-100 rounded text-[14px] font-[Arial]"
        onClick={() => handleCellClick(idx, field)}
        style={{ textAlign: field === fieldNames.price || field === fieldNames.total ? 'right' : field === fieldNames.qty || field === fieldNames.unit ? 'center' : 'left' }}
      >
        {value || <span className="text-gray-400">-</span>}
      </div>
    );
  };

  return (
    <div className="bg-white border border-gray-300 rounded-lg overflow-hidden focus-within:ring-1 focus-within:ring-black focus-within:border-black max-h-96 overflow-y-auto">
        <table className="w-full text-[14px] font-[Arial]">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-3 py-2 font-medium text-gray-600 w-8 text-[14px] font-[Arial]">#</th>
              <th className="text-left px-3 py-2 font-medium text-gray-600 w-32 text-[14px] font-[Arial]">รหัสสินค้า</th>
              <th className="text-left px-3 py-2 font-medium text-gray-600 text-[14px] font-[Arial]">ชื่อสินค้า</th>
              <th className="text-center px-3 py-2 font-medium text-gray-600 w-20 text-[14px] font-[Arial]">จำนวน</th>
              <th className="text-center px-3 py-2 font-medium text-gray-600 w-20 text-[14px] font-[Arial]">หน่วย</th>
              <th className="text-right px-3 py-2 font-medium text-gray-600 w-28 text-[14px] font-[Arial]">ราคาต่อหน่วย</th>
              <th className="text-right px-3 py-2 font-medium text-gray-600 w-28 text-[14px] font-[Arial]">รวมเป็นเงิน</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((item, idx) => {
              const productCode = item[fieldNames.code] || '';
              const productName = item[fieldNames.item] || '';
              const qty = item[fieldNames.qty] || '';
              const unit = item[fieldNames.unit] || '';
              const price = item[fieldNames.price] || '';
              const total = item[fieldNames.total] || '';
              
              return (
                <tr key={idx} className="hover:bg-gray-50 text-[14px] font-[Arial]">
                  <td className="px-3 py-2 text-gray-500">{idx + 1}</td>
                  <td className="px-3 py-2">
                    {renderEditableCell(item, idx, fieldNames.code, productCode)}
                  </td>
                  <td className="px-3 py-2">
                    {renderEditableCell(item, idx, fieldNames.item, productName)}
                  </td>
                  <td className="px-3 py-2">
                    {renderEditableCell(item, idx, fieldNames.qty, qty)}
                  </td>
                  <td className="px-3 py-2">
                    {renderEditableCell(item, idx, fieldNames.unit, unit)}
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
    </div>
  );
};

export default EditableProductTable;
