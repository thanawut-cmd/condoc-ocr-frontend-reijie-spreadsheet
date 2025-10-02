import React from 'react';
import ReactDOM from 'react-dom';
import { ChevronLeftIcon } from '../icons/ChevronLeftIcon';

interface CreditHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCloseAll?: () => void; // Close both CreditHistory and Logout modals
  credits: number;
  t: (key: string) => string;
}

const CreditHistoryModal: React.FC<CreditHistoryModalProps> = ({ isOpen, onClose, onCloseAll, credits, t }) => {
  const [isAnimating, setIsAnimating] = React.useState(false);
  const [shouldRender, setShouldRender] = React.useState(false);

  // Handle click outside to close both modals with animation
  const handleClickOutside = () => {
    if (onCloseAll) {
      // Close both modals immediately so they animate out together
      onCloseAll();
    } else {
      onClose();
    }
  };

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

  // Mock credit usage history - สร้างประวัติเต็มรูปแบบ 30 รายการ
  const fullCreditHistory = React.useMemo(() => {
    const currentBalance = credits;
    const history = [];
    let balance = currentBalance;
    const today = new Date();

    // สร้างประวัติย้อนหลัง 30 รายการ
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - Math.floor(i / 3)); // ทุก 3 รายการเป็นวันเดียวกัน

      const isTopUp = i % 8 === 0; // ทุก 8 รายการมีการเติมเครดิต

      if (isTopUp) {
        const topUpAmount = Math.max(5, Math.ceil(currentBalance / 5) * 5);
        history.push({
          date: date.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }),
          time: `${9 + (i % 12)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`,
          action: 'เติมเครดิต',
          document: '-',
          amount: topUpAmount,
          balance: balance
        });
        balance -= topUpAmount;
      } else {
        const amount = -(0.1 + (Math.random() * 0.4));
        const documents = ['AEON.pdf', 'Invoice_001.pdf', 'Receipt_99.jpg', 'PO_2025.pdf', 'Quote_123.pdf', 'Contract.pdf', 'Statement.pdf'];
        history.push({
          date: date.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }),
          time: `${9 + (i % 12)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`,
          action: 'สแกนเอกสาร',
          document: documents[i % documents.length],
          amount: amount,
          balance: balance
        });
        balance -= amount;
      }
    }

    return history;
  }, [credits]);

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
              <p className="text-2xl font-bold text-gray-900">{credits.toFixed(1)} <span className="text-sm text-gray-500">Credits</span></p>
            </div>
            <button className="bg-black text-white px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-gray-800 transition-colors">
              เติมเครดิต
            </button>
          </div>
        </div>

        {/* Full Credit History */}
        <div className="flex-1 overflow-y-auto px-4 py-3">
          <div className="space-y-2">
            {fullCreditHistory.map((item, index) => (
              <div key={index} className="bg-white border border-gray-200 rounded-lg p-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold min-w-[90px] text-center whitespace-nowrap ${
                        item.amount > 0
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {item.action}
                      </span>
                      {item.document !== '-' && (
                        <span className="text-xs text-gray-500 truncate">{item.document}</span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">
                      {item.date} • {item.time}
                    </p>
                  </div>
                  <div className="text-right ml-3 flex-shrink-0">
                    <p className={`text-base font-bold ${item.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {item.amount > 0 ? '+' : ''}{item.amount.toFixed(1)}
                    </p>
                    <p className="text-xs text-gray-500">
                      คงเหลือ: {item.balance.toFixed(1)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return modalContent;

  return ReactDOM.createPortal(modalContent, modalRoot);
};

export default CreditHistoryModal;
