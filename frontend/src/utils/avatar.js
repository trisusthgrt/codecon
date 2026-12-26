const AVATAR_PALETTES = [
  { bg: 'linear-gradient(135deg, #065f46 0%, #059669 100%)', border: 'rgba(52, 211, 153, 0.4)', text: '#ecfdf5' },
  { bg: 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)', border: 'rgba(96, 165, 250, 0.4)', text: '#eff6ff' },
  { bg: 'linear-gradient(135deg, #581c87 0%, #9333ea 100%)', border: 'rgba(192, 132, 252, 0.4)', text: '#faf5ff' },
  { bg: 'linear-gradient(135deg, #9a3412 0%, #ea580c 100%)', border: 'rgba(251, 146, 60, 0.4)', text: '#fff7ed' },
  { bg: 'linear-gradient(135deg, #155e75 0%, #0891b2 100%)', border: 'rgba(34, 211, 238, 0.4)', text: '#ecfeff' },
  { bg: 'linear-gradient(135deg, #831843 0%, #db2777 100%)', border: 'rgba(244, 114, 182, 0.4)', text: '#fdf2f8' },
  { bg: 'linear-gradient(135deg, #3f6212 0%, #65a30d 100%)', border: 'rgba(163, 230, 53, 0.4)', text: '#f7fee7' },
  { bg: 'linear-gradient(135deg, #3730a3 0%, #4f46e5 100%)', border: 'rgba(129, 140, 248, 0.4)', text: '#eef2ff' },
];

export const getAvatarStyle = (name = '') => {
  let hash = 0;
  const normalized = name.trim().toLowerCase();
  for (let i = 0; i < normalized.length; i += 1) {
    hash = normalized.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_PALETTES.length;
  return AVATAR_PALETTES[index];
};

export const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};
