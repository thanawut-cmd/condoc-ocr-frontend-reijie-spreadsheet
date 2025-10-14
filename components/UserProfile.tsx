
import React, { useState, useEffect } from 'react';
import { User } from '../App';
import LogoutModal from './modals/LogoutModal';

interface UserProfileProps {
  user: User;
  credits?: number;
  workspaceId: string;
  onLogout: () => void;
  t: (key: string) => string;
}

const UserProfile: React.FC<UserProfileProps> = ({ user, credits, workspaceId, onLogout, t }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    setIsMenuOpen(false); // Close modal immediately
    onLogout();
  };

  const getInitials = (name: string) => {
    if (!name) return '';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  return (
    <>
      {credits !== undefined ? (
        <button
          onClick={() => setIsMenuOpen(true)}
          className="flex items-center gap-2 border border-gray-300 rounded-full px-1.5 py-1.5 md:px-1.5 md:py-1.5 transition-transform active:scale-95"
          aria-label="Open user menu"
        >
          <div className="w-6 h-6 md:w-7 md:h-7 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-xs md:text-sm flex-shrink-0">
            {getInitials(user.name)}
          </div>
          <span className="text-gray-800 font-semibold text-xs md:text-sm tracking-tighter">{new Intl.NumberFormat('en-US').format(credits)}</span>
        </button>
      ) : (
        <button
          onClick={() => setIsMenuOpen(true)}
          className="flex items-center justify-center w-7 h-7 md:w-8 md:h-8 bg-gray-200 rounded-full transition-transform active:scale-95"
          aria-label="Open user menu"
        >
          <span className="text-gray-700 font-semibold text-xs md:text-sm">{getInitials(user.name)}</span>
        </button>
      )}
      <LogoutModal isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} onLogout={handleLogout} user={user} credits={credits} workspaceId={workspaceId} t={t} />
    </>
  );
};

export default UserProfile;
