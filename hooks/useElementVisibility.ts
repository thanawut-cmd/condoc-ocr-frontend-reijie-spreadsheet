import { useState, useEffect, useRef } from 'react';

/**
 * Custom hook to track if an element is visible in the viewport
 * Uses Intersection Observer API for performance
 *
 * @param elementId - The ID of the element to observe
 * @param options - Intersection Observer options
 * @returns boolean - Whether the element is visible
 */
export const useElementVisibility = (
  elementId: string,
  options: IntersectionObserverInit = {}
): boolean => {
  const [isVisible, setIsVisible] = useState(true);
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const element = document.getElementById(elementId);
    if (!element) {
      console.warn(`useElementVisibility: Element with id "${elementId}" not found`);
      return;
    }

    // Default options
    const defaultOptions: IntersectionObserverInit = {
      root: null, // relative to the viewport
      rootMargin: '-10% 0px -70% 0px', // top 10% to bottom 30% of viewport
      threshold: [0, 0.1, 0.5, 1], // multiple thresholds for smooth detection
      ...options
    };

    // Create observer
    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        // Element is visible if it's intersecting
        setIsVisible(entry.isIntersecting);
      },
      defaultOptions
    );

    // Start observing
    observerRef.current.observe(element);

    // Cleanup
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
    };
  }, [elementId, options.rootMargin, options.threshold]);

  return isVisible;
};