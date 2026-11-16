'use client';

import React, { useState } from 'react';
import { PLATINUM_SPONSORS, SILVER_SPONSORS, type SponsorItem } from '@/lib/anime-site-data';
import { getInitialsMonogram } from '@/lib/timeline-math';

interface SponsorsListProps {
  path: 'platinum-sponsors' | 'silver-sponsors';
  size?: 'large' | 'small';
  boxed?: boolean;
}

function SponsorLogo({ item }: { item: SponsorItem }) {
  const [src, setSrc] = useState(item.imgSrc);

  const handleError = () => {
    const initials = getInitialsMonogram(item.name);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="32" fill="#2e2c2a"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#dedad6" font-family="sans-serif" font-size="22" font-weight="600">${initials}</text></svg>`;
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    if (src !== dataUri) {
      setSrc(dataUri);
    }
  };

  return (
    <a
      className="sponsor"
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      title={item.title}
    >
      <img
        src={src}
        alt={item.title}
        width={100}
        height={100}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={handleError}
      />
      <span>{item.name}</span>
    </a>
  );
}

export default function SponsorsList({ path, size, boxed = false }: SponsorsListProps) {
  const items = path === 'platinum-sponsors' ? PLATINUM_SPONSORS : SILVER_SPONSORS;

  return (
    <div
      className="sponsors-list-el"
      data-size={size}
      data-boxed={boxed ? 'true' : undefined}
      data-path={path}
    >
      {items.map((item, idx) => (
        <SponsorLogo key={`${item.name}-${idx}`} item={item} />
      ))}
    </div>
  );
}
