
import React from 'react';
import { LogoutIcon } from './icons/LogoutIcon';
import LanguageToggle from './LanguageToggle';

interface UserDropdownProps {
  onLogout: () => void;
  language: 'th' | 'en';
  setLanguage: (lang: 'th' | 'en') => void;
  t: (key: string) => string;
}

const UserDropdown: React.FC<UserDropdownProps> = ({ onLogout, language, setLanguage, t }) => {
  return (
    <div className="absolute bottom-full mb-2 w-full right-0 bg-white rounded-xl shadow-2xl border border-gray-200 z-10 overflow-hidden flex flex-col">
      <div className="p-1">
          <LanguageToggle language={language} setLanguage={setLanguage} />
      </div>
      <div className="border-t border-gray-200 p-1">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 p-2 rounded-md text-left text-base text-gray-600 hover:text-red-600 hover:bg-red-50 transition-colors"
        >
          <LogoutIcon />
          <span className="font-medium">{t('sidebar.logout')}</span>
        </button>
      </div>
    </div>
  );
};

export default UserDropdown;
