import React from 'react';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import UserProfile from './UserProfile';
import { User } from '../App';

interface HeaderProps {
  title: string;
  onBack?: () => void;
  user?: User & { sellerId?: string };
  onLogout?: () => void;
  credits?: number;
  showCredits?: boolean;
  showLogout?: boolean;
  canGoBack?: boolean; // New prop to control back button visibility
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const Header: React.FC<HeaderProps> = ({ title, onBack, user, onLogout, credits = 0, showCredits = true, showLogout = true, canGoBack = true, t }) => {
  // Debug: Log user data
  console.log('Header component - user data:', user);
  console.log('Header component - sellerId:', user?.sellerId);
  
  // For external users (users with sellerId), hide credits but show navigation
  const isExternalUser = !!user?.sellerId;
  
  // Determine if user profile should be shown
  const showUserProfile = user && onLogout && (showCredits || showLogout) && !isExternalUser;

  return (
    <header className="bg-white text-black px-4 py-3 flex-shrink-0 border-b border-gray-200 relative">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-1 min-w-0">
          {onBack && canGoBack && (
            <button onClick={onBack} className="text-black p-1 -ml-1 flex-shrink-0">
              <ChevronLeftIcon className="h-6 w-6" />
            </button>
          )}
          <h1 className="text-black font-semibold text-base truncate" title={title}>
            {title}
          </h1>
        </div>
        {showUserProfile && (
          <UserProfile user={user} credits={showCredits ? credits : undefined} onLogout={onLogout} t={t} />
        )}
      </div>
    </header>
  );
};

export default Header;