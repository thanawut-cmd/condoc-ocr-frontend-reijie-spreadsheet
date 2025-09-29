

import React from 'react';
import ReactDOM from 'react-dom';
import { User } from '../../App';
import { LogoutIcon } from '../icons/LogoutIcon';

interface LogoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  user: User;
  t: (key: string) => string;
}

const LogoutModal: React.FC<LogoutModalProps> = ({ isOpen, onClose, onLogout, user, t }) => {
  const getInitials = (name: string) => {
    if (!name) return '';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  if (!isOpen) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] transition-opacity duration-300 ease-in-out bg-black bg-opacity-60"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className="fixed top-0 right-0 h-full bg-white w-full sm:w-[300px] flex flex-col p-4 gap-3.5 transform transition-transform duration-300 ease-in-out translate-x-0 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 p-2 border-b border-gray-200 pb-4">
            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-lg">
                {getInitials(user.name)}
            </div>
            <div>
                <p className="font-semibold text-lg text-gray-800">{user.name}</p>
            </div>
        </div>
        
        <button 
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-3 bg-red-50 text-red-600 font-semibold py-3 px-4 rounded-lg hover:bg-red-100 active:bg-red-200 transition-colors text-base"
        >
            <LogoutIcon />
            <span>{t('sidebar.logout')}</span>
        </button>

        <button 
            onClick={onClose}
            className="w-full bg-gray-100 text-gray-800 font-semibold py-3 px-4 rounded-lg hover:bg-gray-200 active:bg-gray-300 transition-colors text-base"
        >
            {t('cancel')}
        </button>
      </div>
    </div>
  );

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return modalContent;

  return ReactDOM.createPortal(modalContent, modalRoot);
};

export default LogoutModal;