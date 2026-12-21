import { useState } from 'react';

interface AvatarProps {
  name: string;
  monogram: string;
  avatarUrl?: string;
  accent?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-20 w-20 text-2xl',
};

export function Avatar({
  name,
  monogram,
  avatarUrl,
  accent = '#FF2D55',
  size = 'md',
  className = '',
}: AvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-full object-cover ring-1 ring-white/15 ${className}`}
      />
    );
  }

  return (
    <span
      aria-label={name}
      style={{ backgroundColor: accent }}
      className={`${SIZE_CLASSES[size]} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-1 ring-white/15 select-none ${className}`}
    >
      {monogram}
    </span>
  );
}
