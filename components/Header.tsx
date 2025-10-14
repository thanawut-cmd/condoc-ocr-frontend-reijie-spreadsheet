import React from 'react';
import { ChevronLeftIcon } from './icons/ChevronLeftIcon';
import UserProfile from './UserProfile';
import { User } from '../App';

interface HeaderProps {
  title: string;
  subtitle?: string; // Project name as subtitle
  onBack?: () => void;
  user?: User & { sellerId?: string };
  onLogout?: () => void;
  credits?: number;
  workspaceId?: string; // Workspace ID for credit history
  showCredits?: boolean;
  showLogout?: boolean;
  canGoBack?: boolean; // New prop to control back button visibility
  t: (key: string, vars?: Record<string, string | number>) => string;
  onLogoClick?: () => void; // New prop for logo click
  useOldLogo?: boolean; // Use old ConDoc-Logo-New.png for old pages
  useFullLogo?: boolean; // Use ConDoc-LogoFull.png for project selection
}

const MainHeader: React.FC<HeaderProps> = ({ title, subtitle, onBack, user, onLogout, credits = 0, workspaceId, showCredits = true, showLogout = true, canGoBack = true, t, onLogoClick, useOldLogo = false, useFullLogo = false }) => {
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

  const logoSrc = useFullLogo
    ? "/ConDoc-LogoFull.png"
    : (useOldLogo ? "/ConDoc-Logo-New.png" : "/ConDoc-LogoMini.png");

  // Logo height: Full logo is always 40px, others are responsive
  const logoClassName = useFullLogo
    ? "h-10 w-auto object-contain flex-shrink-0"
    : "h-8 md:h-10 w-auto object-contain flex-shrink-0";

  return (
    <header className="bg-white text-black px-3 py-2.5 md:px-4 md:py-3 flex-shrink-0 border-b border-gray-200 relative h-[60px] md:h-[68px]">
      <div className="flex justify-between items-center h-full">
        <div className="flex items-center gap-2 min-w-0">
          {onLogoClick ? (
            <button onClick={onLogoClick} className="flex-shrink-0">
              <img
                src={logoSrc}
                alt="ConDoc Logo"
                className={logoClassName}
              />
            </button>
          ) : (
            <img
              src={logoSrc}
              alt="ConDoc Logo"
              className={logoClassName}
            />
          )}
          {onBack && canGoBack && (
            <button onClick={onBack} className="text-black p-1 -ml-1 flex-shrink-0">
              <ChevronLeftIcon className="h-6 w-6" />
            </button>
          )}
          <div className="min-w-0 flex flex-col">
            <h1 className="text-black font-semibold text-base truncate leading-tight" title={title}>
              {title}
            </h1>
            {subtitle && (
              <p className="text-gray-600 text-xs truncate leading-tight" title={subtitle}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {showUserProfile ? (
          <UserProfile user={user} credits={showCredits ? credits : undefined} workspaceId={workspaceId || ''} onLogout={onLogout} t={t} />
        ) : (
          <div className="w-1 h-10"></div>
        )}
      </div>
    </header>
  );
};

export default MainHeader;