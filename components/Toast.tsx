import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';

export type ToastType = 'success' | 'processing' | 'deleted' | 'error';

interface ToastProps {
  message: string;
  isVisible: boolean;
  onClose: () => void;
  duration?: number;
  type?: ToastType;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  autoClose?: boolean;
}

const Toast: React.FC<ToastProps> = ({
  message,
  isVisible,
  onClose,
  duration = 3000,
  type = 'success',
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  autoClose = true
}) => {
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isVisible) {
      // Trigger enter animation
      setTimeout(() => setIsAnimating(true), 10);

      if (autoClose) {
        const timer = setTimeout(() => {
          setIsAnimating(false);
          setTimeout(() => onClose(), 300); // Wait for exit animation
        }, duration);
  
        return () => clearTimeout(timer);
      }
      return () => {};
    } else {
      setIsAnimating(false);
    }
  }, [isVisible, duration, onClose, autoClose]);

  if (!isVisible) return null;

  const toastContent = (
    <div
      className={`fixed top-[84px] md:top-[92px] left-1/2 transform -translate-x-1/2 z-[10001] transition-all duration-300 ease-out w-[calc(100vw-48px)] md:w-[calc(100vw-192px)] md:max-w-[1200px] ${
        isAnimating
          ? 'opacity-100 translate-y-0'
          : 'opacity-0 -translate-y-4'
      }`}
    >
      <div className="bg-white border border-gray-200 rounded-xl shadow-xl px-4 py-3 flex items-center gap-3 min-w-[320px] backdrop-blur-sm">
        {/* Icon */}
        {type === 'success' && (
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
        )}
        {type === 'processing' && (
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-white animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          </div>
        )}
        {type === 'deleted' && (
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>
        )}
        {type === 'error' && (
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-white"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
        )}

        {/* Message */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900">{message}</p>
        </div>

        {/* Secondary action */}
        {secondaryActionLabel && onSecondaryAction && (
          <button
            onClick={() => {
              onSecondaryAction();
              onClose();
            }}
            className="text-sm font-medium text-gray-600 hover:text-gray-800 transition-colors"
          >
            {secondaryActionLabel}
          </button>
        )}

        {/* Primary action */}
        {actionLabel && onAction && (
          <button
            onClick={() => {
              onAction();
              onClose();
            }}
            className="text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
          >
            {actionLabel}
          </button>
        )}

        {/* Close button */}
        <button
          onClick={() => {
            setIsAnimating(false);
            setTimeout(() => onClose(), 300);
          }}
          className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );

  // Use portal to render at document body level
  return ReactDOM.createPortal(toastContent, document.body);
};

export default Toast;
