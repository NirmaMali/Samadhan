import { useEffect, useState } from 'react';
import API from '../api/axios';

// Key each response to the exact draft or photo that produced it.
export default function usePreview(url, body, delay = 650) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!body) {
      setResult(null);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await API.post(url, body, { signal: controller.signal, timeout: 12000 });
        if (!controller.signal.aborted) setResult({ body, data });
      } catch {
        if (!controller.signal.aborted) setResult({ body, failed: true });
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, body, delay]);

  if (!body) return {};
  return result?.body === body ? result : { pending: true };
}
