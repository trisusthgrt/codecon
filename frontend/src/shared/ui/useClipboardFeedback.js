import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

export function useClipboardFeedback() {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(resetTimer.current);
    };
  }, []);

  const copy = async (value, successMessage) => {
    try {
      await navigator.clipboard.writeText(value);
      if (!mounted.current) return;
      clearTimeout(resetTimer.current);
      setCopied(true);
      toast.success(successMessage);
      resetTimer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      if (mounted.current) toast.error('Could not copy to clipboard');
    }
  };

  return [copied, copy];
}
