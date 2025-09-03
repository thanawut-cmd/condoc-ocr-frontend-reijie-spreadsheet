import React, { useState, useRef, useEffect } from 'react';

interface LineItem {
  id: number;
  Item: string;
  Qty: number;
  Price: number;
  Total: number;
}

interface EditableLineItemsProps {
  items: LineItem[];
  onUpdate: (items: LineItem[]) => void;
  readOnly?: boolean;
}

const EditableLineItems: React.FC<EditableLineItemsProps> = ({ items, onUpdate, readOnly = false }) => {
  const [lineItems, setLineItems] = useState<LineItem[]>(items);
  const [editingCell, setEditingCell] = useState<{row: number, field: string} | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingCell && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingCell]);

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  const parseNumber = (value: string) => {
    return parseFloat(value.replace(/,/g, '')) || 0;
  };

  const handleCellClick = (row: number, field: string) => {
    if (!readOnly) {
      setEditingCell({ row, field });
    }
  };

  const handleCellChange = (value: string) => {
    if (!editingCell) return;

    const newItems = [...lineItems];
    const item = newItems[editingCell.row];

    switch (editingCell.field) {
      case 'Item':
        item.Item = value;
        break;
      case 'Qty':
        item.Qty = parseInt(value) || 0;
        item.Total = item.Qty * item.Price;
        break;
      case 'Price':
        item.Price = parseNumber(value);
        item.Total = item.Qty * item.Price;
        break;
    }

    setLineItems(newItems);
  };

  const handleCellBlur = () => {
    setEditingCell(null);
    onUpdate(lineItems);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      handleCellBlur();
    } else if (e.key === 'Escape') {
      setEditingCell(null);
      setLineItems(items);
    }
  };

  const addNewItem = () => {
    const newItem: LineItem = {
      id: Math.max(...lineItems.map(item => item.id), 0) + 1,
      Item: '',
      Qty: 0,
      Price: 0,
      Total: 0
    };
    const newItems = [...lineItems, newItem];
    setLineItems(newItems);
    onUpdate(newItems);
    
    // เริ่มแก้ไขรายการใหม่ทันที
    setTimeout(() => {
      setEditingCell({ row: newItems.length - 1, field: 'Item' });
    }, 100);
  };

  const removeItem = (index: number) => {
    const newItems = lineItems.filter((_, i) => i !== index);
    setLineItems(newItems);
    onUpdate(newItems);
  };

  const calculateTotal = () => {
    return lineItems.reduce((sum, item) => sum + item.Total, 0);
  };

  return (
    <div className="w-full">
      {/* Desktop View */}
      <div className="hidden md:block">
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 font-medium text-gray-700 w-8">#</th>
                <th className="text-left py-3 px-4 font-medium text-gray-700">รายการ</th>
                <th className="text-center py-3 px-4 font-medium text-gray-700 w-24">จำนวน</th>
                <th className="text-right py-3 px-4 font-medium text-gray-700 w-36">ราคา/หน่วย</th>
                <th className="text-right py-3 px-4 font-medium text-gray-700 w-36">รวม</th>
                {!readOnly && <th className="w-16"></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {lineItems.map((item, index) => (
                <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-3 px-4 text-gray-500 text-sm">{index + 1}</td>
                  <td className="py-3 px-4" onClick={() => handleCellClick(index, 'Item')}>
                    {editingCell?.row === index && editingCell?.field === 'Item' ? (
                      <input
                        ref={inputRef}
                        type="text"
                        value={item.Item}
                        onChange={(e) => handleCellChange(e.target.value)}
                        onBlur={handleCellBlur}
                        onKeyDown={handleKeyDown}
                        className="w-full px-2 py-1 border border-blue-500 rounded outline-none"
                      />
                    ) : (
                      <div className="px-2 py-1 cursor-pointer hover:bg-gray-100 rounded">
                        {item.Item || <span className="text-gray-400">คลิกเพื่อเพิ่มรายการ</span>}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center" onClick={() => handleCellClick(index, 'Qty')}>
                    {editingCell?.row === index && editingCell?.field === 'Qty' ? (
                      <input
                        ref={inputRef}
                        type="number"
                        value={item.Qty}
                        onChange={(e) => handleCellChange(e.target.value)}
                        onBlur={handleCellBlur}
                        onKeyDown={handleKeyDown}
                        className="w-full px-2 py-1 border border-blue-500 rounded outline-none text-center"
                      />
                    ) : (
                      <div className="px-2 py-1 cursor-pointer hover:bg-gray-100 rounded">
                        {item.Qty}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right" onClick={() => handleCellClick(index, 'Price')}>
                    {editingCell?.row === index && editingCell?.field === 'Price' ? (
                      <input
                        ref={inputRef}
                        type="text"
                        value={item.Price}
                        onChange={(e) => handleCellChange(e.target.value)}
                        onBlur={handleCellBlur}
                        onKeyDown={handleKeyDown}
                        className="w-full px-2 py-1 border border-blue-500 rounded outline-none text-right"
                      />
                    ) : (
                      <div className="px-2 py-1 cursor-pointer hover:bg-gray-100 rounded">
                        {formatNumber(item.Price)}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-medium">
                    {formatNumber(item.Total)}
                  </td>
                  {!readOnly && (
                    <td className="py-3 px-4">
                      <button
                        onClick={() => removeItem(index)}
                        className="text-red-500 hover:text-red-700 transition-colors"
                        title="ลบรายการ"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-gray-300 bg-gray-50">
                <td colSpan={4} className="py-3 px-4 text-right font-semibold text-gray-700">
                  ยอดรวมทั้งหมด:
                </td>
                <td className="py-3 px-4 text-right font-bold text-lg text-gray-900">
                  {formatNumber(calculateTotal())}
                </td>
                {!readOnly && <td></td>}
              </tr>
            </tfoot>
          </table>
        </div>
        
        {!readOnly && (
          <button
            onClick={addNewItem}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            เพิ่มรายการใหม่
          </button>
        )}
      </div>

      {/* Mobile View */}
      <div className="md:hidden space-y-3">
        {lineItems.map((item, index) => (
          <div key={item.id} className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <div className="flex justify-between items-start mb-3">
              <h3 className="font-medium text-gray-900">รายการที่ {index + 1}</h3>
              {!readOnly && (
                <button
                  onClick={() => removeItem(index)}
                  className="text-red-500 hover:text-red-700 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
            
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">ชื่อรายการ</label>
                <input
                  type="text"
                  value={item.Item}
                  onChange={(e) => {
                    const newItems = [...lineItems];
                    newItems[index].Item = e.target.value;
                    setLineItems(newItems);
                  }}
                  onBlur={() => onUpdate(lineItems)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
                  readOnly={readOnly}
                  placeholder="ระบุชื่อสินค้า"
                />
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">จำนวน</label>
                  <input
                    type="number"
                    value={item.Qty}
                    onChange={(e) => {
                      const newItems = [...lineItems];
                      newItems[index].Qty = parseInt(e.target.value) || 0;
                      newItems[index].Total = newItems[index].Qty * newItems[index].Price;
                      setLineItems(newItems);
                    }}
                    onBlur={() => onUpdate(lineItems)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none text-center"
                    readOnly={readOnly}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">ราคา</label>
                  <input
                    type="text"
                    value={formatNumber(item.Price)}
                    onChange={(e) => {
                      const newItems = [...lineItems];
                      newItems[index].Price = parseNumber(e.target.value);
                      newItems[index].Total = newItems[index].Qty * newItems[index].Price;
                      setLineItems(newItems);
                    }}
                    onBlur={() => onUpdate(lineItems)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none text-right"
                    readOnly={readOnly}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-600 mb-1">รวม</label>
                  <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-md text-right font-medium">
                    {formatNumber(item.Total)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
        
        <div className="bg-gray-100 rounded-lg p-4 border border-gray-300">
          <div className="flex justify-between items-center">
            <span className="font-semibold text-gray-700">ยอดรวมทั้งหมด:</span>
            <span className="font-bold text-lg text-gray-900">{formatNumber(calculateTotal())}</span>
          </div>
        </div>
        
        {!readOnly && (
          <button
            onClick={addNewItem}
            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            เพิ่มรายการใหม่
          </button>
        )}
      </div>
    </div>
  );
};

export default EditableLineItems;