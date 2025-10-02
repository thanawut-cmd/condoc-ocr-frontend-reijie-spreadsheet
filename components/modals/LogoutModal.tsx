

import React, { useState } from 'react';
import ReactDOM from 'react-dom';
import { User } from '../../App';
import { LogoutIcon } from '../icons/LogoutIcon';
import CreditHistoryModal from './CreditHistoryModal';

interface LogoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  user: User;
  credits?: number;
  t: (key: string) => string;
}

const LogoutModal: React.FC<LogoutModalProps> = ({ isOpen, onClose, onLogout, user, credits = 0, t }) => {
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [shouldRender, setShouldRender] = useState(false);

  // Handle closing both modals when requested
  const handleCloseAll = () => {
    // Close both modals simultaneously
    setShowFullHistory(false);
    onClose();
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

  // Mock credit usage history - สร้างจากค่า credits ที่ได้รับ
  const mockCreditHistory = React.useMemo(() => {
    const currentBalance = credits;
    const history = [];
    let balance = currentBalance;

    // สร้างประวัติย้อนหลัง 7 รายการ
    const today = new Date();

    // รายการล่าสุด (วันนี้)
    if (balance >= 0.5) {
      balance += 0.5;
      history.push({
        date: today.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        time: '14:30',
        action: 'สแกนเอกสาร',
        document: 'AEON.pdf',
        amount: -0.5,
        balance: currentBalance
      });
    }

    // รายการเมื่อเช้า
    balance += 0.3;
    history.push({
      date: today.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      time: '10:15',
      action: 'สแกนเอกสาร',
      document: 'Invoice_001.pdf',
      amount: -0.3,
      balance: balance - 0.3
    });

    // เติมเครดิตเมื่อวาน
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const topUpAmount = Math.max(5, Math.ceil(currentBalance / 5) * 5);
    balance -= topUpAmount;
    history.push({
      date: yesterday.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }),
      time: '16:45',
      action: 'เติมเครดิต',
      document: '-',
      amount: topUpAmount,
      balance: balance
    });

    // รายการเก่าๆ
    for (let i = 2; i <= 6; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const amount = -0.1 - (Math.random() * 0.3);
      balance -= amount;

      history.push({
        date: date.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        time: `${9 + i}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`,
        action: 'สแกนเอกสาร',
        document: `Document_${i}.pdf`,
        amount: amount,
        balance: balance + amount
      });
    }

    return history;
  }, [credits]);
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
              <p className="text-2xl font-bold text-gray-900">{credits.toFixed(1)} <span className="text-sm text-gray-500">Credits</span></p>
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
          <div className="space-y-2">
            {mockCreditHistory.slice(0, 5).map((item, index) => (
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
        t={t}
      />
    </>
  );

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return modalContent;

  return ReactDOM.createPortal(modalContent, modalRoot);
};

export default LogoutModal;