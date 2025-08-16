// Detecta tarjetas de perfil en el texto del mensaje
export const parseSharedProfileFromText = (
  text: string
):
  | { userId: string; username: string; url: string }
  | null => {
  if (!text) return null;
  const re = /@(.+?)\s*[—-]\s*(https?:\/\/[^\s]+\/u\/([0-9a-fA-F]{24}))/u;
  const m = text.match(re);
  if (m && m[1] && m[2] && m[3]) {
    const username = m[1].trim().replace(/^@+/, '');
    return { username, url: m[2], userId: m[3] };
  }
  const re2 = /(https?:\/\/[^\s]+\/u\/([0-9a-fA-F]{24}))/i;
  const m2 = text.match(re2);
  if (m2 && m2[1] && m2[2]) {
    return { username: '', url: m2[1], userId: m2[2] };
  }
  return null;
};

export const getInitials = (name: string) =>
  String(name || '')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const hashGradient = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
  const hue = Math.abs(h) % 360;
  return `linear-gradient(135deg, hsl(${hue} 85% 72%), hsl(${(hue + 40) % 360} 85% 62%))`;
};
