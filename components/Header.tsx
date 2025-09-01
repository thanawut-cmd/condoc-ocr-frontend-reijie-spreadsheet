import React from 'react';
import { MobileStatusIcons } from './icons/MobileStatusIcons';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import UserProfile from './UserProfile';
import { User } from '../App';

interface HeaderProps {
  title: string;
  onBack?: () => void;
  user?: User;
  onLogout?: () => void;
  credits?: number;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const Header: React.FC<HeaderProps> = ({ title, onBack, user, onLogout, credits = 1999092, t }) => {
  const showUserProfile = user && onLogout;

  return (
    <header className="bg-white text-black px-4 pt-3 pb-3 flex-shrink-0 border-b border-gray-200">
      <div className="flex justify-between items-center text-sm font-semibold">
        <span className="w-12 text-left">9:41</span>
        <div className="w-12 flex justify-end">
          <MobileStatusIcons className="text-black" />
        </div>
      </div>
      <div className="flex justify-between items-center mt-3">
        <div className="flex items-center gap-1 min-w-0">
          {onBack && (
            <button onClick={onBack} className="text-black p-1 -ml-1 flex-shrink-0">
              <ChevronLeftIcon className="h-6 w-6" />
            </button>
          )}
          <h1 className="text-black font-semibold text-base truncate" title={title}>
            {title}
          </h1>
        </div>
        {showUserProfile && (
          <UserProfile user={user} credits={credits} onLogout={onLogout} t={t} />
        )}
      </div>
    </header>
  );
};

export default Header;
