import { useEffect, useState } from 'react';

/** <html> elementindəki `dark` sinfini izləyir; mövzu dəyişəndə komponenti yeniləyir. */
export function useIsDark(): boolean {
  const read = () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const [isDark, setIsDark] = useState(read);
  useEffect(() => {
    const obs = new MutationObserver(() => setIsDark(read()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    setIsDark(read());
    return () => obs.disconnect();
  }, []);
  return isDark;
}
