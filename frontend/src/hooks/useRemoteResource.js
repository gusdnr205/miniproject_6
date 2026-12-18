import { useCallback, useEffect, useState } from 'react';
import { getInsights } from '../api/insights';

export function useRemoteResource(path) {
  const [request, setRequest] = useState({ path: null, attempt: 0, completedAttempt: -1, data: null, error: '' });
  const { attempt } = request;
  const reload = useCallback(() => setRequest(value => ({ ...value, attempt: value.attempt + 1 })), []);

  useEffect(() => {
    if (!path) return undefined;
    const controller = new AbortController();
    const complete = result => {
      if (!controller.signal.aborted) setRequest(value => ({ ...value, path, completedAttempt: attempt, ...result }));
    };
    getInsights(path, controller.signal)
      .then(data => complete({ data, error: '' }))
      .catch(error => complete({ data: null, error: error.message }));
    return () => controller.abort();
  }, [path, attempt]);

  if (!path) return { data: null, error: '', loading: false, reload };
  const loading = request.path !== path || request.completedAttempt !== attempt;
  return { data: loading ? null : request.data, error: loading ? '' : request.error, loading, reload };
}
