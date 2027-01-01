'use client';

import { AVATARS, useDefaultAvatar } from '@/lib/avatar';

/** For someone without a photo: the chosen default avatar, or `children` when Initials is chosen. */
export default function DefaultAvatar({ className, children }: { className: string; children: React.ReactNode }) {
  const src = AVATARS[useDefaultAvatar()].src;
  if (!src) return <>{children}</>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img data-photo src={src} alt="" className={`${className} shrink-0 object-cover`} />;
}
