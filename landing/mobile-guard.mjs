const MOBILE_QUERY = '(max-width: 900px), (hover: none) and (pointer: coarse)';
const MOBILE_UA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;

export function isMobileDevice() {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.(MOBILE_QUERY).matches) return true;
  if (typeof navigator !== 'undefined' && MOBILE_UA.test(navigator.userAgent || '')) return true;
  return false;
}

export function watchMobileDevice(listener) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => false;
  const mq = window.matchMedia(MOBILE_QUERY);
  const handler = () => listener(isMobileDevice());
  mq.addEventListener('change', handler);
  return () => mq.removeEventListener('change', handler);
}
