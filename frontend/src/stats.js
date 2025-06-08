import API_BASE_URL, { SHOW_DOWNLOAD_COUNTS } from './config';

// resolves to null when counts are hidden or the request fails
export async function fetchStats(path) {
  if (!SHOW_DOWNLOAD_COUNTS) return null;

  try {
    const response = await fetch(`${API_BASE_URL}${path}`);
    if (!response.ok) return null;

    return await response.json();
  } catch {
    return null;
  }
}

export function totalRequests(stats) {
  if (!stats) return 0;

  return (stats.braingate || 0) + (stats.echonet || 0) + (stats.neuralgraph || 0);
}
