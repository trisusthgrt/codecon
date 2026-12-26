const RECENT_ROOMS_KEY = 'codecon:recent-rooms';
const MAX_RECENT = 4;

export const getRecentRooms = () => {
  try {
    const raw = localStorage.getItem(RECENT_ROOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item.id === 'string').slice(0, MAX_RECENT);
  } catch {
    return [];
  }
};

export const saveRecentRoom = (roomId, language = 'javascript') => {
  if (!roomId) return;
  try {
    const existing = getRecentRooms().filter((item) => item.id !== roomId);
    const next = [
      { id: roomId, language, lastVisited: Date.now() },
      ...existing,
    ].slice(0, MAX_RECENT);
    localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
};

export const removeRecentRoom = (roomId) => {
  try {
    const next = getRecentRooms().filter((item) => item.id !== roomId);
    localStorage.setItem(RECENT_ROOMS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
};

export const formatRelativeTime = (timestamp) => {
  if (!timestamp) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString();
};
