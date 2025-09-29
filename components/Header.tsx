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
  onLogoClick?: () => void; // New prop for logo click
}

const Header: React.FC<HeaderProps> = ({ title, onBack, user, onLogout, credits = 0, showCredits = true, showLogout = true, canGoBack = true, t, onLogoClick }) => {
  // Check if user logged in via external token (not just sellerId existence)
  const hasExternalToken = !!localStorage.getItem('externalToken');
  
  // Debug: Log user data
  console.log('=== Header Component Debug ===');
  console.log('User object:', user);
  console.log('User sellerId:', user?.sellerId);
  console.log('Type of sellerId:', typeof user?.sellerId);
  console.log('Has external token in localStorage:', hasExternalToken);
  console.log('Is external user?:', hasExternalToken);
  console.log('==============================');
  
  // For external users (users who logged in via external token), hide credits but show navigation
  const isExternalUser = hasExternalToken;
  
  // Determine if user profile should be shown
  const showUserProfile = user && onLogout && (showCredits || showLogout) && !isExternalUser;

  return (
    <header className="bg-white text-black px-3 py-2.5 md:px-4 md:py-3 flex-shrink-0 border-b border-gray-200 relative">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2 min-w-0">
          {onLogoClick ? (
            <button onClick={onLogoClick} className="flex-shrink-0">
              <img 
                src="/ConDoc-Logo.png" 
                alt="ConDoc Logo" 
                className="h-8 md:h-10 w-auto object-contain"
              />
            </button>
          ) : (
            <img 
              src="/ConDoc-Logo.png" 
              alt="ConDoc Logo" 
              className="h-8 md:h-10 w-auto flex-shrink-0 object-contain"
            />
          )}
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