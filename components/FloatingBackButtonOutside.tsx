import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';

interface FloatingBackButtonOutsideProps {
  isVisible: boolean;
  onBack: () => void;
  safeAreaLeft?: number;
  topPosition?: number;
}

const FloatingBackButtonOutside: React.FC<FloatingBackButtonOutsideProps> = ({
  isVisible,
  onBack,
  safeAreaLeft = 16,
  topPosition = 84
}) => {
  const [isOpacityReady, setIsOpacityReady] = useState(false);

  useEffect(() => {
    if (isVisible) {
      // Small delay to ensure smooth transition
      const timer = setTimeout(() => {
        setIsOpacityReady(true);
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setIsOpacityReady(false);
    }
  }, [isVisible]);

  if (!isVisible) return null;

  const container = document.getElementById('floating-back-btn-container');
  if (!container) return null;

  return createPortal(
    <div
      className={`floating-back-btn-outside ${isOpacityReady ? 'opacity-100' : ''}`}
      style={{
        position: 'fixed',
        top: `${topPosition}px`,
        left: `calc(env(safe-area-inset-left, 0px) + ${safeAreaLeft}px)`,
        zIndex: 99999
      }}
    >
      <button
        type="button"
        onClick={onBack}
        aria-label="กลับ"
        title="กลับ"
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"></path>
        </svg>
      </button>
    </div>,
    container
  );
};

export default FloatingBackButtonOutside;