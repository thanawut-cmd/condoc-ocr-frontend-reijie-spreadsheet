import React, { useState, useEffect } from 'react';
import { Project } from '../../App';
import { CloseIcon } from '../icons/CloseIcon';
import { ProjectIcon } from '../icons/ProjectIcon';

interface RestoreProjectSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (projectId: string) => void;
  projects: Project[];
  documentName: string;
}

const RestoreProjectSelectionModal: React.FC<RestoreProjectSelectionModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  projects,
  documentName,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');

  useEffect(() => {
    if (!isOpen) {
      setSelectedProjectId('');
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleConfirm = () => {
    if (selectedProjectId) {
      onConfirm(selectedProjectId);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div
        className="relative bg-white rounded-xl shadow-2xl p-6 w-full max-w-md flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-start">
            <div>
                <h2 className="text-2xl font-bold text-gray-900 mb-1">กู้คืนเอกสาร</h2>
                <p className="text-base text-gray-500">
                    ไม่พบโปรเจ็กต์เดิมของไฟล์ "{documentName}" คุณต้องการกู้ไฟล์ไปที่ไหน?
                </p>
            </div>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 -mt-1 -mr-1">
                <CloseIcon />
            </button>
        </div>

        <div className="space-y-2 max-h-[40vh] overflow-y-auto pr-2 -mr-2 no-scrollbar">
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedProjectId(p.id)}
              className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all duration-200 border-2 ${
                selectedProjectId === p.id
                  ? 'bg-yellow-50 border-yellow-400 ring-2 ring-yellow-200'
                  : 'bg-white border-gray-200 hover:bg-gray-100 hover:border-gray-300'
              }`}
            >
              <div className="flex-shrink-0 bg-gray-100 p-1.5 rounded-md">
                {p.icon || <ProjectIcon className="h-5 w-5 text-gray-500" />}
              </div>
              <span className="font-medium text-base text-gray-800 flex-grow truncate">{p.name}</span>
            </button>
          ))}
        </div>

        <div className="pt-4 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="bg-white text-gray-800 font-semibold py-2 px-4 rounded-lg border border-gray-300 hover:bg-gray-100 text-base"
          >
            ยกเลิก
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedProjectId}
            className="bg-yellow-400 text-black font-semibold py-2 px-4 rounded-lg hover:bg-yellow-500 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed text-base"
          >
            ยืนยันการกู้คืน
          </button>
        </div>
      </div>
    </div>
  );
};

export default RestoreProjectSelectionModal;