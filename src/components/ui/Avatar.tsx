import React from 'react';
import { cn } from '../../utils/cn';

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000';

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE: Record<string, string> = {
  xs: 'w-5 h-5 text-[9px]',
  sm: 'w-7 h-7 text-[10px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
};

const AVATAR_COLORS = [
  'bg-violet-500', 'bg-blue-500', 'bg-emerald-500', 'bg-amber-500',
  'bg-pink-500', 'bg-cyan-500', 'bg-orange-500', 'bg-indigo-500',
  'bg-teal-500', 'bg-rose-500',
];

const getAvatarColor = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

// Resolve avatar URL: if it already starts with http/https leave it,
// otherwise prepend the API base URL
const resolveUrl = (src: string): string => {
  if (src.startsWith('http://') || src.startsWith('https://')) return src;
  if (src.startsWith('/')) return `${BASE_URL}${src}`;
  return src;
};

// First letter + last letter of each word (max 2 chars)
const initials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) {
    const w = parts[0];
    return w.length >= 2 ? (w[0] + w[w.length - 1]).toUpperCase() : w[0].toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const Avatar: React.FC<AvatarProps> = ({ src, name = 'User', size = 'sm', className }) => {
  const colorCls = getAvatarColor(name);
  const resolvedSrc = src ? resolveUrl(src) : null;

  return (
    <div className={cn('relative rounded-full shrink-0', SIZE[size], className)}>
      {resolvedSrc && (
        <img
          src={resolvedSrc}
          alt={name}
          className={cn('rounded-full object-cover border-2 border-white shadow-sm w-full h-full absolute inset-0')}
          onError={(e) => {
            // Hide broken image, show fallback div
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
      )}
      {/* Fallback – always rendered underneath, visible when image fails or absent */}
      <div className={cn(
        'rounded-full font-bold flex items-center justify-center border-2 border-white shadow-sm w-full h-full text-white',
        colorCls
      )}>
        {initials(name)}
      </div>
    </div>
  );
};

interface AvatarGroupProps {
  images?: (string | null | undefined)[];
  names?: string[];
  limit?: number;
  size?: AvatarProps['size'];
}

export const AvatarGroup: React.FC<AvatarGroupProps> = ({ images = [], names = [], limit = 4, size = 'sm' }) => {
  const items = images.map((src, i) => ({
    src: src ?? null,
    name: names[i] || 'User',
  }));
  const shown     = items.slice(0, limit);
  const remaining = items.length - limit;
  return (
    <div className="flex -space-x-2">
      {shown.map((item, i) => (
        <Avatar key={i} src={item.src} name={item.name} size={size} />
      ))}
      {remaining > 0 && (
        <div className={cn('rounded-full bg-slate-200 text-slate-600 font-bold flex items-center justify-center border-2 border-white shadow-sm shrink-0', SIZE[size])}>
          +{remaining}
        </div>
      )}
    </div>
  );
};
