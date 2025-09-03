import React, { useState } from 'react';

interface LineItem {
  id: number;
  item: string;
  quantity: number;
  price: number;
  total: number;
}

interface CreditNoteData {
  creditNoteNumber: string;
  customerName: string;
  originalInvoice: string;
  date: string;
  lineItems: LineItem[];
  subtotal: number;
  vat: number;
  vatAmount: number;
  totalAmount: number;
  reason: string;
  trackingCode: string;
}

const CreditNotePage: React.FC = () => {
  const [creditNote, setCreditNote] = useState<CreditNoteData>({
    creditNoteNumber: 'Credit Note',
    customerName: '',
    originalInvoice: 'PREMIUM Iconic Chai (จำนวน -1) ราคา 224000',
    date: '2023-10-30T16:37:30',
    lineItems: [],
    subtotal: 224000,
    vat: 7,
    vatAmount: 269345.79,
    totalAmount: 224000,
    reason: '',
    trackingCode: 'C20200003 THA684-02 (Post ID: E020140002G1991)'
  });

  const [isEditing, setIsEditing] = useState<string | null>(null);

  const handleFieldEdit = (field: string, value: any) => {
    setCreditNote(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">ใบลดหนี้/ใบเครดิต</h1>
            <p className="text-gray-600">เลขที่: {creditNote.creditNoteNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500 mb-1">วันที่</p>
            <p className="font-medium">{formatDate(creditNote.date)}</p>
          </div>
        </div>

        {/* Customer Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">
              ชื่อลูกค้า
            </label>
            <div className="bg-gray-50 p-3 rounded-md border border-gray-200 hover:border-gray-300 transition-colors cursor-pointer"
                 onClick={() => setIsEditing('customerName')}>
              {isEditing === 'customerName' ? (
                <input
                  type="text"
                  className="w-full bg-transparent border-none outline-none"
                  value={creditNote.customerName}
                  onChange={(e) => handleFieldEdit('customerName', e.target.value)}
                  onBlur={() => setIsEditing(null)}
                  autoFocus
                />
              ) : (
                <span className={creditNote.customerName ? 'text-gray-900' : 'text-gray-400'}>
                  {creditNote.customerName || 'คลิกเพื่อเพิ่มชื่อลูกค้า'}
                </span>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">
              อ้างอิงใบแจ้งหนี้เดิม
            </label>
            <div className="bg-gray-50 p-3 rounded-md border border-gray-200">
              <span className="text-gray-900">{creditNote.originalInvoice}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Line Items */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">รายการสินค้า</h2>
        
        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 font-medium text-gray-700">รายการ</th>
                <th className="text-center py-3 px-4 font-medium text-gray-700 w-24">จำนวน</th>
                <th className="text-right py-3 px-4 font-medium text-gray-700 w-32">ราคา/หน่วย</th>
                <th className="text-right py-3 px-4 font-medium text-gray-700 w-32">รวม</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-gray-100">
                <td className="py-3 px-4">
                  <div className="font-medium">PREMIUM Iconic Chai</div>
                  <div className="text-sm text-gray-500">การคืนสินค้า</div>
                </td>
                <td className="text-center py-3 px-4">
                  <span className="text-red-600 font-medium">-1</span>
                </td>
                <td className="text-right py-3 px-4">224,000.00</td>
                <td className="text-right py-3 px-4 font-medium">-224,000.00</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden">
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="font-medium text-gray-900 mb-2">PREMIUM Iconic Chai</div>
            <div className="text-sm text-gray-500 mb-3">การคืนสินค้า</div>
            <div className="grid grid-cols-3 gap-2 text-sm">
              <div>
                <span className="text-gray-600">จำนวน:</span>
                <span className="text-red-600 font-medium ml-1">-1</span>
              </div>
              <div>
                <span className="text-gray-600">ราคา:</span>
                <span className="ml-1">224,000</span>
              </div>
              <div>
                <span className="text-gray-600">รวม:</span>
                <span className="font-medium ml-1">-224,000</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2">
            <span className="text-gray-600">ยอดรวม</span>
            <span className="font-medium">{formatCurrency(creditNote.subtotal)}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-t border-gray-100">
            <span className="text-gray-600">VAT {creditNote.vat}%</span>
            <span className="font-medium">{formatCurrency(creditNote.vatAmount)}</span>
          </div>
          <div className="flex justify-between items-center py-3 border-t border-gray-200">
            <span className="text-lg font-semibold text-gray-900">ยอดรวมทั้งสิ้น</span>
            <span className="text-lg font-bold text-gray-900">{formatCurrency(creditNote.totalAmount)}</span>
          </div>
        </div>
      </div>

      {/* Additional Info */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">
              เหตุผลในการออกใบลดหนี้
            </label>
            <textarea
              className="w-full p-3 border border-gray-200 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-colors"
              rows={3}
              placeholder="ระบุเหตุผล..."
              value={creditNote.reason}
              onChange={(e) => handleFieldEdit('reason', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">
              รหัสติดตาม/อ้างอิง
            </label>
            <div className="bg-gray-50 p-3 rounded-md border border-gray-200">
              <span className="text-sm text-gray-900 font-mono">{creditNote.trackingCode}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-4 mt-6">
        <button className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
          ยกเลิก
        </button>
        <button className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          บันทึกใบลดหนี้
        </button>
      </div>
    </div>
  );
};

export default CreditNotePage;