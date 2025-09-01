
import React from 'react';

interface LanguageToggleProps {
  language: 'th' | 'en';
  setLanguage: (lang: 'th' | 'en') => void;
}

const LanguageToggle: React.FC<LanguageToggleProps> = ({ language, setLanguage }) => {
  return (
    <div className="flex items-center justify-between gap-2 p-2">
      <span className="text-base font-medium text-gray-600">ภาษา/Language</span>
      <div className="flex items-center p-1 bg-gray-200 rounded-lg">
        <button
          onClick={() => setLanguage('th')}
          className={`px-3 py-1 rounded-md text-sm font-semibold transition-colors ${
            language === 'th' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-600 hover:bg-white/50'
          }`}
        >
          ไทย
        </button>
        <button
          onClick={() => setLanguage('en')}
          className={`px-3 py-1 rounded-md text-sm font-semibold transition-colors ${
            language === 'en' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-600 hover:bg-white/50'
          }`}
        >
          EN
        </button>
      </div>
    </div>
  );
};

export default LanguageToggle;
