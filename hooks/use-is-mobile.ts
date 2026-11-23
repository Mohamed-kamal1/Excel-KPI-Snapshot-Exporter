'use client';

import { useEffect, useState } from 'react';

const MOBILE_QUERY = '(max-width: 639px)';

/** Tracks the mobile breakpoint after hydration so charts can adapt without layout jumps. */
export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mediaQuery.matches);
    update();
    mediaQuery.addEventListener('change', update);
    return () => mediaQuery.removeEventListener('change', update);
  }, []);

  return isMobile;
}
