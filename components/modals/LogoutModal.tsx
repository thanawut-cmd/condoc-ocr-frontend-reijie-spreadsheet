

import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { User } from '../../App';
import { LogoutIcon } from '../icons/LogoutIcon';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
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
  const [isAnimating, setIsAnimating] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);
  const [recentHistory, setRecentHistory] = useState<CreditHistoryItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Fetch initial credit history (20 items)
  const fetchRecentHistory = React.useCallback(async () => {
    if (!workspaceId) return;

    try {
      setIsLoadingHistory(true);
      const response = await apiService.getCreditHistory(workspaceId, 1, 20);
      setRecentHistory(response.data);
      setCurrentPage(1);
      setHasMore(response.data.length === 20);
    } catch (error) {
      console.error('Failed to fetch recent credit history:', error);
      setRecentHistory([]);
      setHasMore(false);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [workspaceId]);

  // Load more credit history
  const loadMoreHistory = React.useCallback(async () => {
    if (!workspaceId || isLoadingMore || !hasMore) return;

    try {
      setIsLoadingMore(true);
      const nextPage = currentPage + 1;
      const response = await apiService.getCreditHistory(workspaceId, nextPage, 20);

      if (response.data.length > 0) {
        setRecentHistory(prev => [...prev, ...response.data]);
        setCurrentPage(nextPage);
        setHasMore(response.data.length === 20);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error('Failed to load more credit history:', error);
      setHasMore(false);
    } finally {
      setIsLoadingMore(false);
    }
  }, [workspaceId, currentPage, hasMore, isLoadingMore]);

  // Fetch data when modal opens
  React.useEffect(() => {
    if (isOpen && workspaceId) {
      fetchRecentHistory();
    }
  }, [isOpen, workspaceId, fetchRecentHistory]);

  // Handle scroll event for infinite scroll
  const handleScroll = React.useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const scrollBottom = target.scrollHeight - target.scrollTop - target.clientHeight;

    // Load more when scrolled near bottom (50px threshold)
    if (scrollBottom < 50 && !isLoadingMore && hasMore) {
      loadMoreHistory();
    }
  }, [isLoadingMore, hasMore, loadMoreHistory]);

  // Handle scroll lock
  React.useEffect(() => {
    if (isOpen) {
      // Lock scroll on body
      document.body.style.overflow = 'hidden';

      // Notify parent window if in iframe
      if (window.self !== window.top) {
        window.parent.postMessage({ type: 'LOCK_SCROLL' }, '*');
      }
    } else {
      // Unlock scroll on body
      document.body.style.overflow = '';

      // Notify parent window if in iframe
      if (window.self !== window.top) {
        window.parent.postMessage({ type: 'UNLOCK_SCROLL' }, '*');
      }
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = '';
      if (window.self !== window.top) {
        window.parent.postMessage({ type: 'UNLOCK_SCROLL' }, '*');
      }
    };
  }, [isOpen]);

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

  // Get document name from description or note
  const getDocumentName = (item: CreditHistoryItem): string => {
    // First priority: Use description field if available
    if (item.description) {
      // If description is a filename with "+X more", use it as is
      if (item.description.includes('+') && item.description.includes('more')) {
        return item.description;
      }
      // If description looks like a filename (has extension), use it
      if (item.description.includes('.')) {
        // Truncate long filenames
        const maxLength = 25;
        if (item.description.length > maxLength) {
          const parts = item.description.split('.');
          const extension = parts.pop();
          const name = parts.join('.');
          if (name.length > maxLength - extension.length - 4) {
            return name.substring(0, maxLength - extension.length - 4) + '...' + '.' + extension;
          }
        }
        return item.description;
      }
    }

    // Fallback: If note exists and contains document name, use it
    if (item.note && item.note !== 'AI Scanner deduction' && !item.note.startsWith('AI Scanner -')) {
      return item.note;
    }

    // Default: return type-based label
    return item.label || 'การใช้งาน';
  };

  const getInitials = (name: string) => {
    if (!name) return '';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  if (!shouldRender) return null;

  // Overlay component - will be rendered to modal-overlay-root
  const overlayElement = (
    <div
      className={`fixed inset-0 z-[199999] bg-black/60 transition-opacity duration-300 ease-out ${
        isAnimating ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={onClose}
      aria-hidden="true"
    />
  );

  // Modal Panel component - will be rendered to modal-root
  const modalPanelElement = (
    <div
      className={`fixed top-0 right-0 h-full bg-white w-[calc(100%-60px)] sm:w-[400px] flex flex-col shadow-2xl overflow-hidden transition-transform duration-300 ease-out z-[200000] ${
        isAnimating ? 'translate-x-0' : 'translate-x-full'
      }`}
      onClick={(e) => e.stopPropagation()}
      aria-modal="true"
      role="dialog"
    >
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-gray-200">
          <button
              onClick={onClose}
              className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0"
              aria-label="กลับ"
          >
              <ChevronLeftIcon className="h-6 w-6 text-gray-700" />
          </button>
          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 font-bold text-lg flex-shrink-0">
              {getInitials(user.name)}
          </div>
          <div className="flex-1 min-w-0">
              <p className="font-semibold text-lg text-gray-800 truncate">{user.name}</p>
          </div>
      </div>

      {/* Credit Summary */}
      <div className="px-4 py-3 bg-gray-50">
        <div>
          <p className="text-sm text-gray-600">ยอดคงเหลือปัจจุบัน</p>
          <p className="text-2xl font-bold text-gray-900">{Math.floor(credits).toLocaleString()} <span className="text-sm text-gray-500">Credits</span></p>
        </div>
      </div>

      {/* Credit History with Infinite Scroll */}
      <div className="flex-1 overflow-y-auto px-4 py-3" onScroll={handleScroll}>
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-gray-700">ประวัติการใช้งาน Credit</h3>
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
          <>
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
                      </div>
                      <p className="text-xs text-gray-500 truncate">
                        <span>{getDocumentName(item)}</span>
                        <span className="mx-1.5">|</span>
                        <span>{formatDate(item.createdAt)} • {formatTime(item.createdAt)}</span>
                      </p>
                    </div>
                    <div className="text-right ml-3 flex-shrink-0">
                      <p className={`text-base font-bold ${item.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {item.amount > 0 ? '+' : ''}{Math.trunc(item.amount)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Loading more indicator */}
            {isLoadingMore && (
              <div className="flex items-center justify-center py-4">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-900"></div>
              </div>
            )}

            {/* End of list indicator */}
            {!hasMore && recentHistory.length > 0 && (
              <div className="text-center py-4 text-gray-400 text-xs">
                <p>ไม่มีประวัติเพิ่มเติม</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Sticky Footer Logout Button */}
      <div className="sticky bottom-0 p-4 border-t border-gray-200 bg-white">
        <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-3 bg-red-50 text-red-600 font-semibold py-3 px-4 rounded-lg hover:bg-red-100 active:bg-red-200 transition-colors text-base"
        >
            <LogoutIcon />
            <span>{t('sidebar.logout')}</span>
        </button>
      </div>
    </div>
  );

  // Get DOM elements for portals
  const overlayRoot = document.getElementById('modal-overlay-root');
  const modalRoot = document.getElementById('modal-root');

  // Fallback to single portal if overlay root not available
  if (!overlayRoot || !modalRoot) {
    const fallbackContent = (
      <>
        {overlayElement}
        {modalPanelElement}
      </>
    );
    return ReactDOM.createPortal(fallbackContent, modalRoot || document.body);
  }

  // Render overlay and modal panel to separate containers
  return (
    <>
      {ReactDOM.createPortal(overlayElement, overlayRoot)}
      {ReactDOM.createPortal(modalPanelElement, modalRoot)}
    </>
  );
};

export default LogoutModal;
