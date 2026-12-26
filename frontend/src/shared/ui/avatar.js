// Calibrated, low-fatigue solid tones inspired by GitHub/Linear presence avatars
const AVATAR_PALETTES = [
  { bg: '#1f4b7a', text: '#e6f0fa' }, // Steel Blue
  { bg: '#1e5b47', text: '#e4f5ee' }, // Forest Sage
  { bg: '#5a3d7a', text: '#f1eaf8' }, // Muted Plum
  { bg: '#7a4b24', text: '#faf0e6' }, // Warm Ochre
  { bg: '#1e5663', text: '#e4f3f6' }, // Deep Teal
  { bg: '#7a3346', text: '#f9e9ed' }, // Dusty Rose
  { bg: '#45542b', text: '#eef2e6' }, // Olive Slate
  { bg: '#3e476e', text: '#eceff8' }, // Indigo Dusk
];

export const getAvatarStyle = (name = '') => {
  let hash = 0;
  const normalized = name.trim().toLowerCase();
  for (let i = 0; i < normalized.length; i += 1) {
    hash = normalized.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_PALETTES.length;
  return {
    bg: AVATAR_PALETTES[index].bg,
    border: 'transparent',
    text: AVATAR_PALETTES[index].text,
  };
};

export const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};
