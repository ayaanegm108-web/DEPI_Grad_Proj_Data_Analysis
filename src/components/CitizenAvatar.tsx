import React from 'react';

export interface AnimalAvatarOption {
  id: string;
  path: string;
  labelEn: string;
  labelAr: string;
  traitEn: string;
  traitAr: string;
}

export const ANIMAL_AVATARS: AnimalAvatarOption[] = [
  {
    id: 'avatar-1',
    path: '/avatars/avatar-1.png',
    labelEn: 'Owl',
    labelAr: 'بومة ذكية',
    traitEn: 'Wise Observer',
    traitAr: 'مراقب حكيم',
  },
  {
    id: 'avatar-2',
    path: '/avatars/avatar-2.png',
    labelEn: 'Fox',
    labelAr: 'ثعلب سريع',
    traitEn: 'Swift Responder',
    traitAr: 'استجابة سريعة',
  },
  {
    id: 'avatar-3',
    path: '/avatars/avatar-3.png',
    labelEn: 'Cat',
    labelAr: 'قطة حذرة',
    traitEn: 'Alert Neighbor',
    traitAr: 'جار منتبه',
  },
  {
    id: 'avatar-4',
    path: '/avatars/avatar-4.png',
    labelEn: 'Panda',
    labelAr: 'باندا هادئة',
    traitEn: 'Calm Helper',
    traitAr: 'مساعد هادئ',
  },
  {
    id: 'avatar-5',
    path: '/avatars/avatar-5.png',
    labelEn: 'Koala',
    labelAr: 'كوالا ودودة',
    traitEn: 'Friendly Local',
    traitAr: 'صديق الحي',
  },
  {
    id: 'avatar-6',
    path: '/avatars/avatar-6.png',
    labelEn: 'Eagle',
    labelAr: 'صقر يقظ',
    traitEn: 'Vigilant Scout',
    traitAr: 'كشاف يقظ',
  },
];

export function getUserInitials(fullName: string): string {
  const cleaned = fullName.trim();
  if (!cleaned) return 'CP';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

export function resolveAvatarSrc(options: {
  avatar?: string;
  avatarDataUrl?: string;
  avatarPresetId?: string;
}): string | null {
  if (options.avatar && options.avatar.trim().length > 0) {
    return options.avatar;
  }
  if (options.avatarDataUrl && options.avatarDataUrl.trim().length > 0) {
    return options.avatarDataUrl;
  }
  if (options.avatarPresetId) {
    const matched = ANIMAL_AVATARS.find((a) => a.id === options.avatarPresetId);
    if (matched) return matched.path;
  }
  return null;
}

interface CitizenAvatarProps {
  avatar?: string;
  avatarDataUrl?: string;
  avatarPresetId?: string;
  fullName: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-12 h-12 text-xs',
  lg: 'w-16 h-16 text-base',
  xl: 'w-20 h-20 text-xl',
};

export const CitizenAvatar: React.FC<CitizenAvatarProps> = ({
  avatar,
  avatarDataUrl,
  avatarPresetId,
  fullName,
  size = 'sm',
  className = '',
}) => {
  const sizeClass = SIZE_CLASSES[size];
  const src = resolveAvatarSrc({ avatar, avatarDataUrl, avatarPresetId });

  if (src) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border border-teal-500/40 bg-[#0B1528] shadow-sm ${sizeClass} ${className}`}
      >
        <img
          src={src}
          alt={fullName || 'Citizen profile avatar'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  const initials = getUserInitials(fullName);

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full shrink-0 font-bold tracking-tight text-white bg-gradient-to-br from-[#10B981] to-[#0284C7] ring-1 ring-white/20 ${sizeClass} ${className}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
};
