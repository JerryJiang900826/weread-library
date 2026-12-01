import { useState } from 'react';

interface BookCoverProps {
  src: string;
  title: string;
  author: string;
  className?: string;
}

const FALLBACK_PALETTES = [
  { bg: '#2F4037', text: '#F4EFE6', accent: '#C69F68' },
  { bg: '#6C3B31', text: '#F7F1E8', accent: '#E0B796' },
  { bg: '#323A45', text: '#F2F0EC', accent: '#B8A992' },
  { bg: '#4E4337', text: '#F6F1E7', accent: '#D5B27C' },
  { bg: '#3E4A47', text: '#F3F2EC', accent: '#C4A57B' },
];

function hashTitle(title: string): number {
  let h = 0;
  for (let i = 0; i < title.length; i++) {
    h = (h * 31 + title.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function BookCover({ src, title, author, className = '' }: BookCoverProps) {
  const [failed, setFailed] = useState(false);
  const palette = FALLBACK_PALETTES[hashTitle(title) % FALLBACK_PALETTES.length];

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden rounded-[4px] book-spine-shadow select-none flex flex-col justify-between p-3.5 ${className}`}
        style={{ backgroundColor: palette.bg, color: palette.text }}
      >
        <div
          className="w-6 h-[2px] rounded-full"
          style={{ backgroundColor: palette.accent }}
        />
        <div className="my-auto">
          <div className="text-xs font-medium leading-snug line-clamp-4 tracking-wide">
            {title}
          </div>
        </div>
        <div className="text-[10px] opacity-75 truncate">{author}</div>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-[4px] bg-[#EAE3D7] book-spine-shadow ${className}`}
    >
      <img
        src={src}
        alt={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover block"
      />
      {/* Subtle spine highlight */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-2.5"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,0,0,0.16) 0%, rgba(255,255,255,0.22) 38%, rgba(0,0,0,0.06) 72%, transparent 100%)',
        }}
      />
    </div>
  );
}
