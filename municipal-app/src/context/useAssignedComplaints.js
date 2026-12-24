import { useEffect, useState } from 'react';
import { useRealtime } from './SocketContext';
import API from '../api/axios';

export default function useAssignedComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(n => n + 1);

  useEffect(() => {
    const controller = new AbortController();
    API.get('/api/complaints/assigned', { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setComplaints(data); })
      .catch(() => { if (!controller.signal.aborted) setToast('Unable to load complaints.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  useRealtime('connect', refresh);
  useRealtime('complaint:created', payload => {
    setToast('New complaint · ' + payload.title);
    refresh();
  });
  useRealtime('complaint:upvoted', refresh);
  useRealtime('complaint:status', refresh);

  return { complaints, loading, toast, setToast, refresh, revision };
}
