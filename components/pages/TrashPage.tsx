



import React, { useState, useMemo } from 'react';
// Fix: Import Document from App.tsx and define TrashedDocument locally.
import { Document } from '../../App';
import { RestoreIcon } from '../icons/RestoreIcon';
import { TrashIcon } from '../icons/TrashIcon';
import { CloseIcon } from '../icons/CloseIcon';
import { InfoIcon } from '../icons/InfoIcon';

// A TrashedDocument is a Document enriched with its original location.
type TrashedDocument = Document & {
    workspaceName: string;
    projectName: string;
    projectId: string;
};

// Confirmation Modal Component
interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmButtonText?: string;
  confirmButtonClass?: string;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmButtonText = 'Confirm',
  confirmButtonClass = 'bg-red-600 hover:bg-red-700',
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="relative bg-white p-6 rounded-2xl shadow-lg w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-3xl font-bold text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100"><CloseIcon /></button>
        </div>
        <p className="text-base text-gray-600 mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="bg-white text-gray-800 font-semibold py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-100 text-base">ยกเลิก</button>
          <button onClick={onConfirm} className={`text-white font-semibold py-2 px-4 rounded-lg text-base ${confirmButtonClass}`}>{confirmButtonText}</button>
        </div>
      </div>
    </div>
  );
};


interface TrashPageProps {
  trashedItems: TrashedDocument[];
  onRestore: (doc: TrashedDocument) => void;
  onDeletePermanently: (doc: TrashedDocument) => void;
}

const TrashPage: React.FC<TrashPageProps> = ({ trashedItems, onRestore, onDeletePermanently }) => {
    const [deleteTarget, setDeleteTarget] = useState<TrashedDocument | null>(null);

    const sortedItems = useMemo(() => {
        // The deletedAt is now a pre-formatted string, direct comparison won't work well.
        // For robust sorting, we need to parse it back to a date.
        const parseCustomDate = (dateStr: string): Date => {
             if (!dateStr || !dateStr.includes(' - ')) return new Date(0);
             const [datePart, timePart] = dateStr.split(' - ');
             if (!datePart || !timePart) return new Date(0);
             const [day, month, year] = datePart.split('/').map(Number);
             const [hours, minutes] = timePart.split(':').map(Number);
             if (isNaN(day) || isNaN(month) || isNaN(year) || isNaN(hours) || isNaN(minutes)) {
                 return new Date(0);
             }
             return new Date(year, month - 1, day, hours, minutes);
        };
        return [...trashedItems].sort((a, b) => parseCustomDate(b.deletedAt || '').getTime() - parseCustomDate(a.deletedAt || '').getTime());
    }, [trashedItems]);

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-4xl font-bold">ถังขยะ</h1>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 text-blue-800 p-4 rounded-xl mb-6 flex items-start gap-3">
                <InfoIcon className="h-5 w-5 mt-0.5 flex-shrink-0" />
                <p>เอกสารในถังขยะจะถูกลบอย่างถาวรอัตโนมัติหลังจาก 30 วัน การกระทำนี้ไม่สามารถยกเลิกได้</p>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider text-sm">
                        <tr>
                            <th className="p-4 font-semibold">ชื่อเอกสาร</th>
                            <th className="p-4 font-semibold">ตำแหน่งเดิม</th>
                            <th className="p-4 font-semibold">วันที่ลบ</th>
                            <th className="p-4 font-semibold text-right">การดำเนินการ</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {sortedItems.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="text-center py-16 text-gray-500">
                                    <h3 className="text-2xl font-semibold">ถังขยะว่างเปล่า</h3>
                                    <p>เอกสารที่ถูกลบจะปรากฏที่นี่</p>
                                </td>
                            </tr>
                        ) : (
                            sortedItems.map(item => {
                                return (
                                    <tr key={item.name} className="hover:bg-gray-50">
                                        <td className="p-4 font-medium text-gray-800">{item.name}</td>
                                        <td className="p-4 text-gray-600 truncate">{`${item.workspaceName} / ${item.projectName}`}</td>
                                        <td className="p-4 text-gray-600">{item.deletedAt || 'N/A'}</td>
                                        <td className="p-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button onClick={() => onRestore(item)} className="flex items-center gap-1.5 text-base font-semibold text-blue-600 hover:text-blue-800 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                                                    <RestoreIcon /> กู้คืน
                                                </button>
                                                <button onClick={() => setDeleteTarget(item)} className="flex items-center gap-1.5 text-base font-semibold text-red-600 hover:text-red-800 p-2 rounded-lg hover:bg-red-50 transition-colors">
                                                    <TrashIcon /> ลบถาวร
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            <ConfirmationModal
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={() => {
                    if (deleteTarget) onDeletePermanently(deleteTarget);
                    setDeleteTarget(null);
                }}
                title="ลบเอกสารถาวร?"
                message={`คุณแน่ใจหรือไม่ว่าต้องการลบเอกสาร "${deleteTarget?.name}" อย่างถาวร? การกระทำนี้ไม่สามารถย้อนกลับได้`}
                confirmButtonText="ลบถาวร"
            />
        </div>
    );
};

export default TrashPage;
