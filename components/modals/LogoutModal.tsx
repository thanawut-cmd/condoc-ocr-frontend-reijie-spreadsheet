

import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { User } from '../../App';
import { LogoutIcon } from '../icons/LogoutIcon';
import CreditHistoryModal from './CreditHistoryModal';
import { apiService } from '../../lib/api';

interface LogoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  user: User;
  credits?: number;
  workspaceId: string;
  t: (key: string) => string;
}

interface CreditHistoryItem {
  id: string;
  type: string;
  label: string;
  description: string;
  amount: number;
  remainingBalance: number;
  createdAt: string;
  note: string | null;
}

const LogoutModal: React.FC<LogoutModalProps> = ({ isOpen, onClose, onLogout, user, credits = 0, workspaceId, t }) => {
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [recentHistory, setRecentHistory] = useState<CreditHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // Handle closing both modals when requested
  const handleCloseAll = () => {
    // Close both modals simultaneously
    setShowFullHistory(false);
    onClose();
  };

  // Fetch recent credit history (5 items)
  const fetchRecentHistory = React.useCallback(async () => {
    if (!workspaceId) return;

    try {
      setIsLoadingHistory(true);
      const response = await apiService.getCreditHistory(workspaceId, 1, 5);
      setRecentHistory(response.data);
    } catch (error) {
      console.error('Failed to fetch recent credit history:', error);
      setRecentHistory([]);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [workspaceId]);

  // Fetch data when modal opens
  React.useEffect(() => {
    if (isOpen && workspaceId) {
      fetchRecentHistory();
    }
  }, [isOpen, workspaceId, fetchRecentHistory]);

  // Handle animation on mount/unmount
  React.useEffect(() => {
    let openTimeout: NodeJS.Timeout;
    let closeTimeout: NodeJS.Timeout;

    if (isOpen) {
      // Force reset animation state first
      setIsAnimating(false);
      setShouldRender(false);

      // Use requestAnimationFrame to ensure DOM update before animation
      requestAnimationFrame(() => {
        setShouldRender(true);
        // Small delay to trigger animation
        openTimeout = setTimeout(() => setIsAnimating(true), 50);
      });
    } else {
      setIsAnimating(false);
      // Wait for animation to finish before unmounting
      closeTimeout = setTimeout(() => {
        setShouldRender(false);
        // Don't reset showFullHistory - keep user's last view
      }, 300);
    }

    // Cleanup timeouts
    return () => {
      clearTimeout(openTimeout);
      clearTimeout(closeTimeout);
    };
  }, [isOpen]);

  // Format date for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  // Format time for display
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
  };
  const getInitials = (name: string) => {
    if (!name) return '';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  if (!shouldRender) return null;

  const modalContent = (
    <>
      {/* Grey Overlay */}
      <div
        className={`fixed inset-0 z-[9999] bg-black/60 transition-opacity duration-300 ease-out ${
          isAnimating ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Panel */}
      <div
        className={`fixed top-0 right-0 h-full bg-white w-[calc(100%-60px)] sm:w-[400px] flex flex-col shadow-2xl overflow-hidden transition-transform duration-300 ease-out z-[10000] ${
          isAnimating ? 'translate-x-0' : 'translate-x-full'
        }`}
        onClick={(e) => e.stopPropagation()}
        aria-modal="true"
        role="dialog"
      >
        {/* Header */}
        <div className="flex items-center gap-3 p-4">
            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-lg">
                {getInitials(user.name)}
            </div>
            <div>
                <p className="font-semibold text-lg text-gray-800">{user.name}</p>
            </div>
        </div>

        {/* Credit Summary */}
        <div className="px-4 py-3 bg-gray-50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">ยอดคงเหลือปัจจุบัน</p>
              <p className="text-2xl font-bold text-gray-900">{Math.floor(credits).toLocaleString()} <span className="text-sm text-gray-500">Credits</span></p>
            </div>
            <button className="bg-black text-white px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-gray-800 transition-colors">
              เติมเครดิต
            </button>
          </div>
        </div>

        {/* Credit History */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-700">ประวัติการใช้งาน Credit</h3>
            <button
              onClick={() => setShowFullHistory(true)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
            >
              See all
            </button>
          </div>

          {isLoadingHistory ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
            </div>
          ) : recentHistory.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-sm">
              <p>ไม่มีประวัติการใช้งาน</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentHistory.map((item) => (
                <div key={item.id} className="bg-white border border-gray-200 rounded-lg p-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold min-w-[90px] text-center whitespace-nowrap ${
                          item.amount > 0
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {item.label}
                        </span>
                        {item.description && (
                          <span className="text-xs text-gray-500 truncate">{item.description}</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500">
                        {formatDate(item.createdAt)} • {formatTime(item.createdAt)}
                      </p>
                    </div>
                    <div className="text-right ml-3 flex-shrink-0">
                      <p className={`text-base font-bold ${item.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {item.amount > 0 ? '+' : ''}{Math.trunc(item.amount)}
                      </p>
                      <p className="text-xs text-gray-500">
                        คงเหลือ: {Math.trunc(item.remainingBalance)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="p-4 space-y-2 border-t border-gray-200">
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

      {/* Full Credit History Modal */}
      <CreditHistoryModal
        isOpen={showFullHistory}
        onClose={() => setShowFullHistory(false)}
        onCloseAll={handleCloseAll}
        credits={credits}
        workspaceId={workspaceId}
        t={t}
      />
    </>
  );

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return modalContent;

  return ReactDOM.createPortal(modalContent, modalRoot);
};

export default LogoutModal;
