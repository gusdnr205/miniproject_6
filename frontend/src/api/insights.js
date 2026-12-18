const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');

export async function getInsights(path, signal) {
  const response = await fetch(`${API_URL}${path}`, { signal });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || `데이터를 불러오지 못했습니다. (${response.status})`);
  return data;
}
