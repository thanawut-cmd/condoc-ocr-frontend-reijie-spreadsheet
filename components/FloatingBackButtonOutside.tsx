import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';
import { useElementVisibility } from '../hooks';

interface FloatingBackButtonOutsideProps {
  // Base visibility prop - can be used to completely disable the button
  isVisible?: boolean;
  onBack: () => void;
  safeAreaLeft?: number;
  topPosition?: number;

  // Scroll-based visibility props
  triggerElementId?: string; // Element ID to track for showing/hiding
  hideOnScroll?: boolean; // If true, hide when trigger element is visible
  scrollMargin?: string; // IntersectionObserver rootMargin

  // Alternative: threshold-based visibility
  scrollThreshold?: number; // Show after scrolling this many pixels
}

const FloatingBackButtonOutside: React.FC<FloatingBackButtonOutsideProps> = ({
  isVisible = true,
  onBack,
  safeAreaLeft = 16,
  topPosition = 84,
  triggerElementId,
  hideOnScroll = false,
  scrollMargin = '-10% 0px -70% 0px',
  scrollThreshold
}) => {
  const [isOpacityReady, setIsOpacityReady] = useState(false);

  // Track visibility of trigger element
  const isTriggerElementVisible = triggerElementId
    ? useElementVisibility(triggerElementId, { rootMargin: scrollMargin })
    : true;

  // Track scroll position if threshold is provided
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    if (scrollThreshold !== undefined) {
      const handleScroll = () => {
        setScrollY(window.scrollY);
      };

      window.addEventListener('scroll', handleScroll, { passive: true });
      handleScroll(); // Initial check

      return () => window.removeEventListener('scroll', handleScroll);
    }
  }, [scrollThreshold]);

  // Determine if button should be shown
  const shouldShow = isVisible && (
    hideOnScroll
      ? !isTriggerElementVisible  // Show when trigger is NOT visible
      : scrollThreshold !== undefined
        ? scrollY > scrollThreshold  // Show when scroll past threshold
        : true  // Always show if no conditions
  );

  // Handle opacity transitions
  useEffect(() => {
    if (shouldShow) {
      // Small delay to ensure smooth transition
      const timer = setTimeout(() => {
        setIsOpacityReady(true);
      }, 50);
      return () => clearTimeout(timer);
    } else {
      setIsOpacityReady(false);
    }
  }, [shouldShow]);

  if (!shouldShow) return null;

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