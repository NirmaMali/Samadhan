import React, { useEffect, useState } from 'react';
import API from '../api/axios';

export default function ComplaintPhoto({ complaint, alt, unavailable }) {
  const { imageUrl, isPublic } = complaint;
  const validPath = /^\/(?:uploads\/[\w.-]+\.(?:png|jpe?g|webp)|api\/complaints\/[a-f\d]{24}\/photo)$/i.test(imageUrl);
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSource('');
    setFailed(false);
    if (!validPath || isPublic) return undefined;
    const controller = new AbortController();
    let url;
    API.get(imageUrl, { responseType: 'blob', signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(data);
        setSource(url);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [imageUrl, isPublic, validPath]);

  if (!imageUrl) return null;
  if (!validPath || failed) return <small role="status">{unavailable}</small>;
  const src = isPublic ? API.defaults.baseURL + imageUrl : source;
  return src ? <img loading="lazy" src={src} alt={alt} onError={() => setFailed(true)}
    style={{ display: 'block', maxWidth: '100%', maxHeight: 220, borderRadius: 10, marginBottom: 12 }} /> : null;
}
