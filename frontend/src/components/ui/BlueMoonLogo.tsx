import { useId } from 'react';

interface BlueMoonLogoProps {
  size?: 'sm' | 'md' | 'lg';
  theme?: 'dark' | 'light';
  showWordmark?: boolean;
}

const SIZE_MAP = {
  sm: {
    box: 'h-9 w-9',
    title: 'text-sm',
    sub: 'text-[10px]',
  },
  md: {
    box: 'h-10 w-10',
    title: 'text-base',
    sub: 'text-[10px]',
  },
  lg: {
    box: 'h-12 w-12',
    title: 'text-xl',
    sub: 'text-[11px]',
  },
};

export function BlueMoonLogo({
  size = 'md',
  theme = 'dark',
  showWordmark = true,
}: BlueMoonLogoProps) {
  const uid = useId().replace(/:/g, '');
  const s = SIZE_MAP[size];

  const isDark = theme === 'dark';
  const primaryText = isDark ? 'text-white' : 'text-[#092E2F]';
  const accentText = isDark ? 'text-[#E8CF98]' : 'text-[#B88A38]';
  const subText = isDark ? 'text-[#E8CF98]/75' : 'text-[#57534E]';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      {/* Architectural Emblem: Crescent Moon embracing 3 high-rise towers */}
      <div className={`${s.box} shrink-0 relative`}>
        <svg viewBox="0 0 48 48" fill="none" className="h-full w-full drop-shadow-sm">
          <defs>
            <linearGradient id={`bg-${uid}`} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#08292A" />
              <stop offset="100%" stopColor="#145354" />
            </linearGradient>
            <linearGradient id={`gold-${uid}`} x1="10" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F4DDA9" />
              <stop offset="55%" stopColor="#C9A25B" />
              <stop offset="100%" stopColor="#9E7732" />
            </linearGradient>
          </defs>

          {/* Outer Architectural Badge */}
          <rect
            x="2"
            y="2"
            width="44"
            height="44"
            rx="12"
            fill={`url(#bg-${uid})`}
            stroke={`url(#gold-${uid})`}
            strokeWidth="1.5"
          />

          {/* Inner Fine Frame */}
          <rect
            x="5.5"
            y="5.5"
            width="37"
            height="37"
            rx="9"
            stroke="#C9A25B"
            strokeOpacity="0.22"
            strokeWidth="0.75"
          />

          {/* Crescent Moon */}
          <path
            d="M33.5 13.5C30.8 11.4 27.3 10.6 23.8 11.4C17.8 12.8 14.1 18.8 15.5 24.8C16.9 30.8 22.9 34.5 28.9 33.1C31.2 32.5 33.2 31.3 34.7 29.6C31.9 30.8 28.6 30.5 25.9 28.7C21.6 25.8 20.5 20.0 23.4 15.7C25.2 13.0 28.3 11.7 31.4 12.2C32.2 12.3 32.9 12.8 33.5 13.5Z"
            fill={`url(#gold-${uid})`}
            opacity="0.92"
          />

          {/* 3 Stepped High-Rise Apartment Towers */}
          {/* Left Low Tower */}
          <rect x="13" y="26" width="5.5" height="12" rx="1" fill="#F3EFE6" fillOpacity="0.92" />
          {/* Center Tall Tower */}
          <path
            d="M20 38V17.5L23.5 15L27 17.5V38H20Z"
            fill="#FFFFFF"
          />
          {/* Right Mid Tower */}
          <rect x="28.5" y="22.5" width="6" height="15.5" rx="1" fill="#E8CF98" />

          {/* Glowing Architectural Window Slits */}
          <path
            d="M22.2 20.5H24.8M22.2 23.5H24.8M22.2 26.5H24.8M22.2 29.5H24.8M22.2 32.5H24.8"
            stroke="#092E2F"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M30.4 25.5H32.6M30.4 28.5H32.6M30.4 31.5H32.6"
            stroke="#092E2F"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
          <path
            d="M14.7 29H16.8M14.7 32H16.8"
            stroke="#092E2F"
            strokeWidth="1.1"
            strokeLinecap="round"
          />

          {/* Ground Horizon Line */}
          <path d="M10.5 38H37.5" stroke={`url(#gold-${uid})`} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      </div>

      {showWordmark && (
        <div className="min-w-0 leading-tight">
          <div className={`font-bold tracking-tight ${s.title} ${primaryText}`}>
            Blue<span className={accentText}>Moon</span>
          </div>
          <div className={`${s.sub} font-semibold uppercase tracking-[0.14em] ${subText} mt-0.5`}>
            Apartment Management
          </div>
        </div>
      )}
    </div>
  );
}
