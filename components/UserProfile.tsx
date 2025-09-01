
import React, { useState } from 'react';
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

  const getInitials = (name: string) => {
    if (!name) return '';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  if (credits !== undefined) {
    const formattedCredits = new Intl.NumberFormat('en-US').format(credits);
    return (
      <>
        <button
          onClick={() => setIsMenuOpen(true)}
          className="flex items-center border border-gray-300 rounded-full px-4 py-1 transition-transform active:scale-95"
          aria-label="Open user menu"
        >
          <span className="text-gray-800 font-semibold text-sm tracking-tighter">{formattedCredits}</span>
        </button>
        <LogoutModal isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} onLogout={onLogout} user={user} t={t} />
      </>
    );
  }

  // Show user avatar when credits are not shown
  return (
    <>
      <button
        onClick={() => setIsMenuOpen(true)}
        className="flex items-center justify-center w-8 h-8 bg-gray-200 rounded-full transition-transform active:scale-95"
        aria-label="Open user menu"
      >
        <span className="text-gray-700 font-semibold text-sm">{getInitials(user.name)}</span>
      </button>
      <LogoutModal isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} onLogout={onLogout} user={user} t={t} />
    </>
  );
};

export default UserProfile;
