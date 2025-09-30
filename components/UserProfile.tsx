
import React, { useState, useEffect } from 'react';
import { User } from '../App';
import LogoutModal from './modals/LogoutModal';

interface UserProfileProps {
  user: User;
  credits?: number;
  onLogout: () => void;
  t: (key: string) => string;
}

const UserProfile: React.FC<UserProfileProps> = ({ user, credits, onLogout, t }) => {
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
          className="flex items-center border border-gray-300 rounded-full px-3 py-0.5 md:px-4 md:py-1 transition-transform active:scale-95"
          aria-label="Open user menu"
        >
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
      <LogoutModal isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} onLogout={handleLogout} user={user} t={t} />
    </>
  );
};

export default UserProfile;
