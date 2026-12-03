import React from 'react';

interface AstrixorLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { emblem: 28, wordmarkHeight: 16, gap: 10 },
  md: { emblem: 38, wordmarkHeight: 22, gap: 12 },
  lg: { emblem: 54, wordmarkHeight: 32, gap: 16 },
  xl: { emblem: 72, wordmarkHeight: 42, gap: 18 },
};

/**
 * Custom ASTRIXOR apex emblem (stylized geometric A + X velocity crest)
 * paired with bespoke geometric motorsport lettering.
 */
export const AstrixorLogo: React.FC<AstrixorLogoProps> = ({
  size = 'md',
  showTagline = false,
  showWordmark = true,
  className = '',
}) => {
  const dims = SIZE_MAP[size];

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: `${dims.gap}px`,
      }}
    >
      {/* Bespoke Geometric A/X Apex Crest */}
      <svg
        width={dims.emblem}
        height={dims.emblem}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="ASTRIXOR Emblem"
      >
        <defs>
          <linearGradient id="ax-blue-grad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#46A8FF" />
            <stop offset="100%" stopColor="#168BFF" />
          </linearGradient>
        </defs>
        {/* Outer angular chassis shield */}
        <path
          d="M10 14L20 6H44L54 14V44L32 58L10 44V14Z"
          fill="#101827"
          stroke="rgba(242,246,255,0.22)"
          strokeWidth="1.5"
        />
        {/* Main geometric A frame */}
        <path
          d="M12 46L27.5 14H36.5L52 46H42.6L32 23.2L21.4 46H12Z"
          fill="#F2F6FF"
        />
        {/* Dynamic X apex crossbar */}
        <path
          d="M16 48L28.5 33L32 37.2L21.8 50L16 48Z"
          fill="url(#ax-blue-grad)"
        />
        <path
          d="M48 48L35.5 33L32 37.2L42.2 50L48 48Z"
          fill="url(#ax-blue-grad)"
        />
        {/* Inner precision apex delta */}
        <path
          d="M25.5 35.5L32 25.5L38.5 35.5H34.2L32 31.8L29.8 35.5H25.5Z"
          fill="url(#ax-blue-grad)"
        />
      </svg>

      {showWordmark && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
          {/* Bespoke Geometric ASTRIXOR Wordmark */}
          <svg
            height={dims.wordmarkHeight}
            viewBox="0 0 344 42"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-label="ASTRIXOR"
          >
            {/* A */}
            <path d="M2 38L16 4H24L38 38H29.5L20 13.5L10.5 38H2Z" fill="#F2F6FF" />
            <path d="M12.5 29L20 23.5L27.5 29H12.5Z" fill="#168BFF" />
            {/* S */}
            <path
              d="M46 12C46 7.5 49.5 4 54.5 4H75V11H55.5C54.1 11 53.2 11.8 53.2 13.2C53.2 14.5 54.1 15.3 55.5 15.3H68.5C74.2 15.3 77.5 18.8 77.5 24.5V29.5C77.5 34.5 74 38 69 38H45.5V31H67.8C69.3 31 70.2 30.1 70.2 28.6V26.2C70.2 24.7 69.3 23.8 67.8 23.8H54.5C49 23.8 46 20.5 46 15V12Z"
              fill="#F2F6FF"
            />
            {/* T */}
            <path d="M84 4H118V11.2H105V38H97V11.2H84V4Z" fill="#F2F6FF" />
            {/* R */}
            <path
              d="M125 4H151C156.2 4 159.5 7.2 159.5 12.2V17.2C159.5 21.5 157 24.4 152.8 25.2L160.5 38H151.2L144.4 25.8H133V38H125V4ZM133 11.2V19H149.2C150.7 19 151.6 18.1 151.6 16.7V13.4C151.6 12.1 150.7 11.2 149.2 11.2H133Z"
              fill="#F2F6FF"
            />
            {/* I */}
            <path d="M168 4H176.5V38H168V4Z" fill="#F2F6FF" />
            {/* X (Electric Blue focal letter) */}
            <path d="M185 4H194.8L204.5 17.5L214.2 4H224L209.6 21L224.8 38H214.8L204.5 24.5L194.2 38H184.2L199.4 21L185 4Z" fill="#168BFF" />
            {/* O */}
            <path
              d="M232 12C232 7.2 235.6 4 240.8 4H261.2C266.4 4 270 7.2 270 12V30C270 34.8 266.4 38 261.2 38H240.8C235.6 38 232 34.8 232 30V12ZM240 12.8V29.2C240 30.4 240.8 31.2 242 31.2H260C261.2 31.2 262 30.4 262 29.2V12.8C262 11.6 261.2 10.8 260 10.8H242C240.8 10.8 240 11.6 240 12.8Z"
              fill="#F2F6FF"
            />
            {/* R */}
            <path
              d="M279 4H305C310.2 4 313.5 7.2 313.5 12.2V17.2C313.5 21.5 311 24.4 306.8 25.2L314.5 38H305.2L298.4 25.8H287V38H279V4ZM287 11.2V19H303.2C304.7 19 305.6 18.1 305.6 16.7V13.4C305.6 12.1 304.7 11.2 303.2 11.2H287Z"
              fill="#F2F6FF"
            />
            {/* Speed slash */}
            <path d="M329 4H339L332 38H325L329 4Z" fill="#168BFF" />
          </svg>
          {showTagline && (
            <span
              className="font-display"
              style={{
                marginTop: '6px',
                fontSize: size === 'xl' ? '0.82rem' : size === 'lg' ? '0.7rem' : '0.58rem',
                letterSpacing: '0.42em',
                color: '#93A4BE',
                textTransform: 'uppercase',
              }}
            >
              UNLEASH THE ROAD
            </span>
          )}
        </div>
      )}
    </div>
  );
};
