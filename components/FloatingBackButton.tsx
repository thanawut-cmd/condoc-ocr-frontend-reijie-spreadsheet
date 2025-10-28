import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface FloatingBackButtonProps {
  onBack?: () => void;
  targetId: string;
  topOffsetMobile?: number;
  topOffsetDesktop?: number;
  className?: string;
  offsetFromHeader?: number;
}

const FloatingBackButton: React.FC<FloatingBackButtonProps> = ({
  onBack,
  targetId,
  topOffsetMobile = 60,
  topOffsetDesktop = 72,
  className = '',
  offsetFromHeader = 24,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 768
  );
  const [topOffset, setTopOffset] = useState(() => {
    const base = isDesktop ? topOffsetDesktop : topOffsetMobile;
    return base + offsetFromHeader;
  });
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const [useFallbackPositioning, setUseFallbackPositioning] = useState(false); // Always false to prevent scroll issues
  const [isMounted, setIsMounted] = useState(false);
  const scrollParentsRef = useRef<(Element | Window)[]>([]);
  const nearestScrollParentRef = useRef<Element | null>(null);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateOffset = () => {
      const desktop = window.innerWidth >= 768;
      setIsDesktop(desktop);
      const base = desktop ? topOffsetDesktop : topOffsetMobile;
      setTopOffset(base + offsetFromHeader);
    };

    updateOffset();
    window.addEventListener('resize', updateOffset);
    return () => window.removeEventListener('resize', updateOffset);
  }, [topOffsetDesktop, topOffsetMobile]);

  useEffect(() => {
    if (!onBack) return;
    if (typeof window === 'undefined') return;

    const targetElement = document.getElementById(targetId);
    if (!targetElement) {
      console.warn(`FloatingBackButton: target element with id "${targetId}" not found.`);
      return;
    }

    // Check if body/html is the scroll container
    const checkScrollContainer = () => {
      const bodyStyle = window.getComputedStyle(document.body);
      const htmlStyle = window.getComputedStyle(document.documentElement);
      const bodyOverflow = bodyStyle.overflowY;
      const htmlOverflow = htmlStyle.overflowY;

      // If body or html has overflow-y: auto/scroll, it's the scroll container
      const isBodyScrollContainer = (bodyOverflow === 'auto' || bodyOverflow === 'scroll' || bodyOverflow === 'overlay') ||
                                   (htmlOverflow === 'auto' || htmlOverflow === 'scroll' || htmlOverflow === 'overlay');

      return isBodyScrollContainer;
    };

    const isBodyScrollContainer = checkScrollContainer();

    // If body is the scroll container, use window as root for IntersectionObserver
    // This ensures proper detection when body is the scroll container
    const root = isBodyScrollContainer ? null : document.body;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(!entry.isIntersecting);
      },
      {
        root: root,
        rootMargin: `-${topOffset}px 0px 0px 0px`,
        threshold: [0],
      }
    );

    observer.observe(targetElement);

    return () => observer.disconnect();
  }, [onBack, targetId, topOffset]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!buttonRef.current) return;
    if (useFallbackPositioning) return;

    const checkPosition = () => {
      frameRef.current = null;
      if (!buttonRef.current) return;
      const rect = buttonRef.current.getBoundingClientRect();
      const delta = Math.abs(rect.top - topOffset);

      // Check if body/html is the scroll container
      const bodyStyle = window.getComputedStyle(document.body);
      const htmlStyle = window.getComputedStyle(document.documentElement);
      const bodyOverflow = bodyStyle.overflowY;
      const htmlOverflow = htmlStyle.overflowY;
      const isBodyScrollContainer = (bodyOverflow === 'auto' || bodyOverflow === 'scroll' || bodyOverflow === 'overlay') ||
                                   (htmlOverflow === 'auto' || htmlOverflow === 'scroll' || htmlOverflow === 'overlay');

      // Don't use fallback positioning at all - fixed positioning should work
      // in all cases, especially with createPortal to document.body
      // Fallback positioning causes the button to scroll with content
      // which is the bug we're trying to fix
      if (false && delta > 2 && !isBodyScrollContainer) {
        console.warn('FloatingBackButton: Fallback positioning disabled to prevent scroll issues');
        // setUseFallbackPositioning(true); // Disabled to prevent scroll issues
      }
    };

    const scheduleCheck = () => {
      if (frameRef.current !== null || useFallbackPositioning) return;
      frameRef.current = window.requestAnimationFrame(checkPosition);
    };

    const detachListeners = () => {
      scrollParentsRef.current.forEach((parent) => {
        parent.removeEventListener('scroll', scheduleCheck as EventListener);
      });
      scrollParentsRef.current = [];
    };

    const attachListeners = () => {
      if (!buttonRef.current) return;
      detachListeners();

      const parents: (Element | Window)[] = [window];
      let nearestScrollable: Element | null = null;

      // Check if body/html is the scroll container first
      const bodyStyle = window.getComputedStyle(document.body);
      const htmlStyle = window.getComputedStyle(document.documentElement);
      const bodyOverflow = bodyStyle.overflowY;
      const htmlOverflow = htmlStyle.overflowY;
      const isBodyScrollContainer = (bodyOverflow === 'auto' || bodyOverflow === 'scroll' || bodyOverflow === 'overlay') ||
                                   (htmlOverflow === 'auto' || htmlOverflow === 'scroll' || htmlOverflow === 'overlay');

      const targetElement = document.getElementById(targetId);
      if (targetElement) {
        let el: HTMLElement | null = targetElement.parentElement;
        while (el && el !== document.body && el !== document.documentElement) {
          const style = window.getComputedStyle(el);
          const overflowY = style.overflowY;
          if ((overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') && el.scrollHeight > el.clientHeight) {
            parents.push(el);
            if (!nearestScrollable) {
              nearestScrollable = el;
            }
          }
          el = el.parentElement;
        }
      }
      scrollParentsRef.current = parents;
      nearestScrollParentRef.current = nearestScrollable;
      parents.forEach((parent) => {
        parent.addEventListener('scroll', scheduleCheck as EventListener, { passive: true });
      });
      // Initial check in case we already rendered mid-scroll
      scheduleCheck();
    };

    attachListeners();

    return () => {
      if (frameRef.current !== null) {
        window.cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      detachListeners();
    };
  }, [topOffset, targetId, useFallbackPositioning]);

  useEffect(() => {
    if (!useFallbackPositioning) return;
    if (typeof window === 'undefined') return;
    const node = buttonRef.current;
    if (!node) return;

    node.style.position = 'absolute';
    node.style.left = `calc(env(safe-area-inset-left, 0px) + ${isDesktop ? 24 : 16}px)`;

    const update = () => {
      if (!buttonRef.current) return;
      const nearestScrollable = nearestScrollParentRef.current;
      if (nearestScrollable && nearestScrollable !== document.body && nearestScrollable !== document.documentElement) {
        // Normal case: scroll container is an element
        const rect = nearestScrollable.getBoundingClientRect();
        buttonRef.current.style.top = `${rect.top + topOffset}px`;
      } else {
        // Special case: body/html is the scroll container
        // In this case, we need to use fixed positioning instead of absolute
        buttonRef.current.style.position = 'fixed';
        buttonRef.current.style.top = `${topOffset}px`;
      }
    };

    let frame: number | null = null;

    const handleScroll = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(update);
    };

    const handleResize = () => {
      buttonRef.current?.style.setProperty(
        '--floating-back-button-left',
        `${isDesktop ? 24 : 16}px`
      );
      update();
    };

    update();
    const parents = scrollParentsRef.current.length > 0 ? scrollParentsRef.current : [window];
    parents.forEach((parent) => parent.addEventListener('scroll', handleScroll as EventListener, { passive: true }));
    window.addEventListener('resize', handleResize);

    return () => {
      if (frame !== null) window.cancelAnimationFrame(frame);
      parents.forEach((parent) => parent.removeEventListener('scroll', handleScroll as EventListener));
      window.removeEventListener('resize', handleResize);
    };
  }, [useFallbackPositioning, topOffset, isDesktop]);

  if (!onBack || !isMounted) {
    return null;
  }

  const baseClasses =
    'floating-back-button fixed left-4 md:left-6 transition-opacity duration-200 ease-out opacity-0 pointer-events-none z-50';
  const visibleClasses = isVisible ? 'opacity-100 pointer-events-auto' : '';

  const style: React.CSSProperties = {
    position: 'fixed', // Always use fixed positioning to prevent scroll issues
    top: topOffset,
    left: `calc(env(safe-area-inset-left, 0px) + ${isDesktop ? 24 : 16}px)`,
    // Explicit CSS variables so global stylesheet can force layout
    '--floating-back-button-top': `${topOffset}px`,
    '--floating-back-button-left': `${isDesktop ? 24 : 16}px`,
  } as React.CSSProperties & {
    '--floating-back-button-top': string;
    '--floating-back-button-left': string;
  };

  const button = (
    <div
      ref={buttonRef}
      className={`${baseClasses} ${visibleClasses} ${className}`.trim()}
      style={style}
    >
      <button
        type="button"
        onClick={onBack}
        className="pointer-events-auto block rounded-full bg-white shadow-lg border border-gray-200 p-2 text-black hover:bg-gray-100 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus:outline-none"
        aria-label="กลับ"
      >
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
    </div>
  );

  return createPortal(button, document.documentElement);
};

export default FloatingBackButton;
