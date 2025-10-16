import React from 'react';
import ReactDOM from 'react-dom';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';
import { apiService } from '../../lib/api';

interface CreditHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCloseAll?: () => void; // Close both CreditHistory and Logout modals
  credits: number;
  workspaceId: string; // Add workspaceId to fetch real data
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

const CreditHistoryModal: React.FC<CreditHistoryModalProps> = ({ isOpen, onClose, onCloseAll, credits, workspaceId, t }) => {
  const [isAnimating, setIsAnimating] = React.useState(false);
  const [shouldRender, setShouldRender] = React.useState(false);
  const [creditHistory, setCreditHistory] = React.useState<CreditHistoryItem[]>([]);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(true);
  const [isLoading, setIsLoading] = React.useState(false);
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const observerRef = React.useRef<IntersectionObserver | null>(null);
  const loadMoreTriggerRef = React.useRef<HTMLDivElement>(null);

  // Handle click outside to close both modals with animation
  const handleClickOutside = () => {
    if (onCloseAll) {
      // Close both modals immediately so they animate out together
      onCloseAll();
    } else {
      onClose();
    }
  };

  // Fetch credit history from API
  const fetchCreditHistory = React.useCallback(async (pageNum: number, append: boolean = false) => {
    if (!workspaceId) return;

    try {
      if (pageNum === 1) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      const response = await apiService.getCreditHistory(workspaceId, pageNum, 10);

      if (append) {
        setCreditHistory(prev => [...prev, ...response.data]);
      } else {
        setCreditHistory(response.data);
      }

      setHasMore(response.pagination.hasMore);
    } catch (error) {
      console.error('Failed to fetch credit history:', error);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [workspaceId]);

  // Load more data when scrolling reaches bottom
  const loadMore = React.useCallback(() => {
    if (!hasMore || isLoadingMore || isLoading) return;

    const nextPage = page + 1;
    setPage(nextPage);
    fetchCreditHistory(nextPage, true);
  }, [hasMore, isLoadingMore, isLoading, page, fetchCreditHistory]);

  // Setup Intersection Observer for infinite scroll
  React.useEffect(() => {
    if (!loadMoreTriggerRef.current) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    observerRef.current.observe(loadMoreTriggerRef.current);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [loadMore]);

  // Fetch initial data when modal opens
  React.useEffect(() => {
    if (isOpen && workspaceId) {
      setPage(1);
      setCreditHistory([]);
      setHasMore(true);
      fetchCreditHistory(1, false);
    }
  }, [isOpen, workspaceId, fetchCreditHistory]);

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
      closeTimeout = setTimeout(() => setShouldRender(false), 300);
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

  if (!shouldRender) return null;

  const modalContent = (
    <>
      {/* Invisible Overlay for Click Outside */}
      <div
        className="fixed inset-0 z-[9999]"
        onClick={handleClickOutside}
        aria-hidden="true"
      />

      {/* Modal Panel */}
      <div
        className={`fixed top-0 right-0 h-full bg-white w-[calc(100%-60px)] sm:w-[400px] flex flex-col shadow-2xl overflow-hidden z-[10000] transition-transform duration-300 ease-out ${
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
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeftIcon className="w-6 h-6" />
          </button>
          <h2 className="text-lg font-bold text-gray-900">ประวัติการใช้งาน Credit</h2>
        </div>

        {/* Credit Summary */}
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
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

        {/* Full Credit History */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-3">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          ) : creditHistory.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>ไม่มีประวัติการใช้งาน</p>
            </div>
          ) : (
            <div className="space-y-2">
              {creditHistory.map((item) => (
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

              {/* Load More Trigger for Infinite Scroll */}
              {hasMore && (
                <div ref={loadMoreTriggerRef} className="py-4 text-center">
                  {isLoadingMore && (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                    </div>
                  )}
                </div>
              )}

              {!hasMore && creditHistory.length > 0 && (
                <div className="text-center py-4 text-gray-500 text-sm">
                  ไม่มีประวัติเพิ่มเติม
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return modalContent;

  return ReactDOM.createPortal(modalContent, modalRoot);
};

export default CreditHistoryModal;
