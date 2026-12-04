import { useEffect } from 'react';

/**
 * Fades `[data-reveal]` blocks in once as they scroll into view. Content stays
 * visible without JavaScript or with reduced motion: the hidden starting state
 * only applies once `reveal-ready` is set on the root element.
 */
export function useReveal(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return undefined;
    const root = document.documentElement;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
    root.classList.add('reveal-ready');
    return () => {
      observer.disconnect();
      root.classList.remove('reveal-ready');
    };
  }, [enabled]);
}
