// icons/index.tsx — ZEBA Custom SVG Icon Set
// Brand identity: warm editorial, terracotta-inspired, clean geometric
// Replaces phosphor-react-native entirely
import React from 'react';
import Svg, { Path, Circle, Rect, G, Polyline, Line, Polygon } from 'react-native-svg';

export interface IconProps {
  size?: number;
  color?: string;
  weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'thin';
  strokeWidth?: number;
  style?: object;
}

function getStrokeWidth(weight: IconProps['weight'], base = 1.5): number {
  switch (weight) {
    case 'thin': return 1;
    case 'regular': return base;
    case 'bold': return 2.2;
    case 'fill': return base;
    case 'duotone': return base;
    default: return base;
  }
}

function withAlpha(color: string, alpha: string): string {
  if (/^#[0-9a-fA-F]{3}$/.test(color)) {
    const r = color[1], g = color[2], b = color[3];
    return `#${r}${r}${g}${g}${b}${b}${alpha}`;
  }
  return color + alpha;
}

// ─── Navigation ─────────────────────────────────────────────────────────────

export function HomeIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  const filled = weight === 'fill';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      {filled ? (
        <Path
          d="M3 9.75L12 3l9 6.75V21a1 1 0 01-1 1H4a1 1 0 01-1-1V9.75z"
          fill={color}
        />
      ) : (
        <>
          <Path
            d="M3 9.75L12 3l9 6.75V21a1 1 0 01-1 1H4a1 1 0 01-1-1V9.75z"
            stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
          />
          <Path d="M9 22V12h6v10" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </Svg>
  );
}

export function ExploreIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  const filled = weight === 'fill';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={sw} />
      {filled ? (
        <Path
          d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"
          fill={color}
        />
      ) : (
        <Path
          d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z"
          stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        />
      )}
      {!filled && <Circle cx="12" cy="12" r="1" fill={color} />}
    </Svg>
  );
}

export function WardrobeIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  const filled = weight === 'fill';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M12 4c-1.5 0-2.5.8-2.5 2s1 2 2.5 2 2.5-.8 2.5-2-1-2-2.5-2z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={filled ? color : 'none'}
      />
      <Path
        d="M9.5 8L4 10.5v10.5h16V10.5L14.5 8"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={filled ? withAlpha(color, '33') : 'none'}
      />
      <Path d="M12 8v4" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function ProfileIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  const filled = weight === 'fill';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={sw} fill={filled ? color : 'none'} />
      <Path
        d="M4 20c0-4 3.58-7 8-7s8 3 8 7"
        stroke={color} strokeWidth={sw} strokeLinecap="round"
        fill={filled ? withAlpha(color, '44') : 'none'}
      />
    </Svg>
  );
}

// ─── Actions ────────────────────────────────────────────────────────────────

export function CameraIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'}
      />
      <Circle cx="12" cy="13" r="4" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? color : 'none'} />
    </Svg>
  );
}

export function GalleryIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Rect x="3" y="3" width="18" height="18" rx="2" stroke={color} strokeWidth={sw}
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Circle cx="8.5" cy="8.5" r="1.5" fill={color} />
      <Path d="M21 15l-5-5L5 21" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function PlusIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function ArrowRightIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M5 12h14M13 6l6 6-6 6" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ArrowLeftIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M19 12H5M11 18l-6-6 6-6" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function SearchIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth={sw} />
      <Path d="M21 21l-4.35-4.35" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function FilterIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function SendIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'}
      />
    </Svg>
  );
}

// ─── Fashion ────────────────────────────────────────────────────────────────

export function SparkleIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  const filled = weight === 'fill' || weight === 'duotone';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6L12 2z"
        stroke={filled ? 'none' : color}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={filled ? color : 'none'}
      />
    </Svg>
  );
}

export function ShuffleIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Polyline points="16 3 21 3 21 8" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <Line x1="4" y1="20" x2="21" y2="3" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Polyline points="21 16 21 21 16 21" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <Line x1="15" y1="15" x2="21" y2="21" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Line x1="4" y1="4" x2="9" y2="9" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function HangerIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M12 4a2 2 0 100 4 2 2 0 000-4z"
        stroke={color} strokeWidth={sw} strokeLinecap="round"
      />
      <Path
        d="M9.5 8L4 10.5v10.5h16V10.5L14.5 8"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '33') : 'none'}
      />
      <Path d="M12 8v4" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function PaletteIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8z"
        stroke={color} strokeWidth={sw}
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'}
      />
      <Circle cx="6.5" cy="11.5" r="1.5" fill={color} />
      <Circle cx="9.5" cy="7.5" r="1.5" fill={color} />
      <Circle cx="14.5" cy="7.5" r="1.5" fill={color} />
      <Circle cx="17.5" cy="11.5" r="1.5" fill={color} />
    </Svg>
  );
}

export function TShirtIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.57a1 1 0 001 .84H6v10a1 1 0 001 1h10a1 1 0 001-1V10h2.15a1 1 0 001-.84l.58-3.57a2 2 0 00-1.35-2.13z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '33') : 'none'}
      />
    </Svg>
  );
}

// ─── UI Controls ────────────────────────────────────────────────────────────

export function EyeIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? color : 'none'} />
    </Svg>
  );
}

export function EyeOffIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M1 1l22 22" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function EnvelopeIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"
        stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M22 6l-10 7L2 6" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function LockIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Rect x="3" y="11" width="18" height="11" rx="2" stroke={color} strokeWidth={sw}
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M7 11V7a5 5 0 0110 0v4" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="12" cy="16" r="1" fill={color} />
    </Svg>
  );
}

export function UserIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '33') : 'none'} />
    </Svg>
  );
}

export function BellIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
    </Svg>
  );
}

export function InfoIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M12 16v-4M12 8h.01" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function SliderIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M4 21V14M4 10V3M12 21V12M12 8V3M20 21V16M20 12V3" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M1 14h6M9 8h6M17 16h6" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

// ─── Status & Interactions ───────────────────────────────────────────────────

export function HeartIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  const filled = weight === 'fill';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"
        stroke={filled ? 'none' : color}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={filled ? color : 'none'}
      />
    </Svg>
  );
}

export function BookmarkIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  const filled = weight === 'fill';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"
        stroke={filled ? 'none' : color}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={filled ? color : 'none'}
      />
    </Svg>
  );
}

export function ShareIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="18" cy="5" r="3" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? color : 'none'} />
      <Circle cx="6" cy="12" r="3" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? color : 'none'} />
      <Circle cx="18" cy="19" r="3" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? color : 'none'} />
      <Path d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function CheckIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M20 6L9 17l-5-5" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function CloseIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M18 6L6 18M6 6l12 12" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function ChevronRightIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M9 18l6-6-6-6" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function StarIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  const filled = weight === 'fill';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
        stroke={filled ? 'none' : color}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={filled ? color : 'none'}
      />
    </Svg>
  );
}

export function SignOutIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M16 17l5-5-5-5M21 12H9" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

// ─── Premium ─────────────────────────────────────────────────────────────────

export function CrownIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M2 20h20M4 20L2 8l5 4 5-8 5 8 5-4-2 12H4z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '33') : 'none'}
      />
    </Svg>
  );
}

// ─── Chat ────────────────────────────────────────────────────────────────────

export function ChatIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  const filled = weight === 'fill';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"
        stroke={filled ? 'none' : color}
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={filled ? color : 'none'}
      />
    </Svg>
  );
}

// ─── Translation / Fashion-specific ──────────────────────────────────────────

export function TranslateIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M5 8l6 6M4 6h7M2 4h9M7 4v2" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M22 22l-5-10-5 10M14.5 18h5" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function ShoppingBagIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path
        d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'}
      />
      <Path d="M3 6h18M16 10a4 4 0 01-8 0" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function LampIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M8 2h20l-6 14H8z" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' || weight === 'duotone' ? withAlpha(color, '33') : 'none'} />
      <Path d="M9 11v1a3 3 0 006 0v-1M12 15v7M9 22h6" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

export function AvatarIcon({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '11') : 'none'} />
      <Circle cx="12" cy="9" r="3" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '44') : 'none'} />
      <Path d="M6.5 19.5c.5-3.5 2.5-5 5.5-5s5 1.5 5.5 5" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
}

// ─── Brand Logo (legacy — use ZebaLogo.tsx for new code) ────────────────────

export function StyleBridgeLogo({ size = 40, color = '#B17457', style }: { size?: number; color?: string; style?: object }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" fill="none" style={style}>
      {/* Bridge arch */}
      <Path
        d="M6 28 Q20 8 34 28"
        stroke={color} strokeWidth={2.5} strokeLinecap="round" fill="none"
      />
      {/* Bridge deck */}
      <Path d="M4 28h32" stroke={color} strokeWidth={2} strokeLinecap="round" />
      {/* S letter (left column) */}
      <Path d="M12 20v8" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      {/* B letter (right column) */}
      <Path d="M28 20v8" stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      {/* Center cable */}
      <Path d="M20 14v14" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeDasharray="2 2" />
    </Svg>
  );
}

// ─── Re-export aliases for drop-in phosphor compat ──────────────────────────

export const House = HomeIcon;
export const Compass = ExploreIcon;
export const CoatHanger = HangerIcon;
export const User = UserIcon;
export const Plus = PlusIcon;
export const ChatCircleDots = ChatIcon;
export const Camera = CameraIcon;
export const ArrowRight = ArrowRightIcon;
export const Sparkle = SparkleIcon;
export const Shuffle = ShuffleIcon;
export const CaretLeft = ArrowLeftIcon;
export const CaretRight = ChevronRightIcon;
export const Heart = HeartIcon;
export const ShareNetwork = ShareIcon;
export const UserFocus = AvatarIcon;
export const Lamp = LampIcon;
export const ShoppingBag = ShoppingBagIcon;
export const Check = CheckIcon;
export const Translate = TranslateIcon;
export const EnvelopeSimple = EnvelopeIcon;
export const LockSimple = LockIcon;
export const Eye = EyeIcon;
export const EyeSlash = EyeOffIcon;
export const Bell = BellIcon;
export const Sliders = SliderIcon;
export const Crown = CrownIcon;
export const Info = InfoIcon;
export const SignOut = SignOutIcon;
export const TShirt = TShirtIcon;
export const Palette = PaletteIcon;
export const Star = StarIcon;
export const ArrowLeft = ArrowLeftIcon;
export const ArrowUp = ArrowRightIcon;
export const X = CloseIcon;
export const Lock = LockIcon;
export const ArrowsClockwise = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
    <Path d="M1 4v6h6M23 20v-6h-6" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M20.49 9A9 9 0 005.64 5.64L1 10M23 14l-4.64 4.36A9 9 0 013.51 15" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
export const ImageSquare = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
    <Rect x="3" y="3" width="18" height="18" rx="2" stroke={color} strokeWidth={getStrokeWidth(weight)} />
    <Circle cx="8.5" cy="8.5" r="1.5" fill={color} />
    <Path d="M21 15l-5-5L5 21" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
export const Person = UserIcon;
export const Ruler = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
    <Path d="M21.3 8.7L8.7 21.3a1 1 0 01-1.4 0l-4.6-4.6a1 1 0 010-1.4L15.3 2.7a1 1 0 011.4 0l4.6 4.6a1 1 0 010 1.4z" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" />
    <Path d="M7.5 10.5L9 12M11 7l1.5 1.5M14.5 10l1.5 1.5" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" />
  </Svg>
);
export const CalendarBlank = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
    <Rect x="3" y="4" width="18" height="18" rx="2" stroke={color} strokeWidth={getStrokeWidth(weight)} />
    <Path d="M16 2v4M8 2v4M3 10h18" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" />
  </Svg>
);
export const SunHorizon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
    <Path d="M12 2v4M4.93 10.93l2.83 2.83M2 18h20M5 18a7 7 0 0114 0" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" />
  </Svg>
);
export const Moon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
    <Path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" />
  </Svg>
);
export const Leaf = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
    <Path d="M17 8C8 10 5.9 16.17 3.82 19.56L5 21l1-2c1-2 3-4 7-5.5C15 12 16 10 17 8zM21 3s-3 1-7 5c-1.6 1.6-3 4-4 6" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
export const Tag = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
    <Path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="7" cy="7" r="1" fill={color} />
  </Svg>
);
export const LockOpen = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
    <Rect x="3" y="11" width="18" height="11" rx="2" stroke={color} strokeWidth={getStrokeWidth(weight)} fill="none" />
    <Path d="M7 11V7a5 5 0 0110 0" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" />
  </Svg>
);
// ─── Quiz / Onboarding Icons ─────────────────────────────────────────────────

// Gender icons
export const WomanIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="12" cy="8" r="5" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M12 13v7M9 17h6" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

export const ManIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="10" cy="14" r="6" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M21 3l-6.5 6.5M21 3h-5M21 3v5" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
};

export const ChildIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M5 21v-2a7 7 0 0114 0v2" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M9 4.5C9 3.12 10.34 2 12 2s3 1.12 3 2.5" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

export const AllGenderIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M12 2l2.4 7.2H22l-6 4.4 2.3 7.2L12 16.4l-6.3 4.4 2.3-7.2-6-4.4h7.6L12 2z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '33') : 'none'} />
    </Svg>
  );
};

// Occasion icons
export const CoffeeIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M18 8h1a4 4 0 010 8h-1M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M6 1v3M10 1v3M14 1v3" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

export const BriefcaseIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Rect x="2" y="7" width="20" height="14" rx="2" stroke={color} strokeWidth={sw}
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M2 12h20" stroke={color} strokeWidth={sw} />
    </Svg>
  );
};

export const MoonCrescentIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M17 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill={color} />
    </Svg>
  );
};

export const LotusIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M12 3c-2 4-2 8 0 12" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M12 3c2 4 2 8 0 12" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M12 15c-4-2-7-1-9 2 3 1 6 1 9-2z" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M12 15c4-2 7-1 9 2-3 1-6 1-9-2z" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M4 12c2-3 5-5 8-5" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M20 12c-2-3-5-5-8-5" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

export const RingIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="12" cy="14" r="6" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M12 8V4M10 4h4" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M9 5l3 3 3-3" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="12" cy="12" r="1.5" fill={color} />
    </Svg>
  );
};

export const RoseIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M12 3c-1.5 2-3 4-3 7a3 3 0 006 0c0-3-1.5-5-3-7z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M9 10c-3 0-5 2-5 5s3 5 8 6c5-1 8-3 8-6s-2-5-5-5" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M12 16v5M10 19l2 2 2-2" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
};

export const PartyIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M5.8 11.3L2 22l10.7-3.8" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M4 3l.5 2.5L7 6l-2.5.5L4 9l-.5-2.5L1 6l2.5-.5L4 3z" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill={color} />
      <Path d="M18 3l.5 2L20 6l-1.5.5L18 9l-.5-2.5L16 6l1.5-.5L18 3z" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill={color} />
      <Path d="M21 15l.5 1.5L23 17l-1.5.5L21 19l-.5-1.5L19 17l1.5-.5L21 15z" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill={color} />
      <Path d="M5.8 11.3c2.1-2.8 5.4-4.8 9.2-4.8 3.5 0 5.5 1.5 5.5 1.5"
        stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

export const SparklesMultiIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '33') : 'none'} />
      <Path d="M5 16l.75 2.25L8 19l-2.25.75L5 22l-.75-2.25L2 19l2.25-.75L5 16z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill={color} />
      <Path d="M19 14l.5 1.5L21 16l-1.5.5L19 18l-.5-1.5L17 16l1.5-.5L19 14z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" fill={color} />
    </Svg>
  );
};

export const PlaneIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M17.8 3.8L2 16l5 1 2 5L21.8 6.2a2 2 0 00-4-2.4z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M2 16l7.6-3.4M9.4 17L13 22" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

// Aesthetic icons
export const DressIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M8 2h8l-1 6h2l-5 14-5-14h2l-1-6z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
    </Svg>
  );
};

export const KurtaIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M9 2h6l2 4v15a1 1 0 01-1 1H8a1 1 0 01-1-1V6l2-4z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M9 2L5 6v4l2 1V6M15 2l4 4v4l-2 1V6" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M12 2v6M10 14h4" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

export const FlowerIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '33') : 'none'} />
      <Circle cx="12" cy="6" r="2.5" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '11') : 'none'} />
      <Circle cx="17.2" cy="9" r="2.5" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '11') : 'none'} />
      <Circle cx="17.2" cy="15" r="2.5" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '11') : 'none'} />
      <Circle cx="12" cy="18" r="2.5" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '11') : 'none'} />
      <Circle cx="6.8" cy="15" r="2.5" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '11') : 'none'} />
      <Circle cx="6.8" cy="9" r="2.5" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '11') : 'none'} />
    </Svg>
  );
};

export const CapIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M2 14c0-4.4 4.5-8 10-8s10 3.6 10 8" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M2 14h20" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M4 14v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M20 14l2 2" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

export const MinimalistIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Rect x="4" y="4" width="16" height="16" rx="2" stroke={color} strokeWidth={sw}
        fill={weight === 'fill' ? withAlpha(color, '11') : 'none'} />
      <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
    </Svg>
  );
};

export const RainbowIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M2 18a10 10 0 0120 0" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M5 18a7 7 0 0114 0" stroke={color} strokeWidth={sw} strokeLinecap="round" />
      <Path d="M8 18a4 4 0 018 0" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

// Budget icon
export const RupeeIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M7 4h10M7 8h10M7 4c0 4 3 8 10 8M17 4c-4 0-7 2-7 8l7 8" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
};

export const LightbulbIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Path d="M9 21h6M12 3a6 6 0 00-4 10.5V17h8v-3.5A6 6 0 0012 3z"
        stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
        fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M10 17v2a2 2 0 004 0v-2" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

export const SelfieIcon = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => {
  const sw = getStrokeWidth(weight);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
      <Rect x="5" y="2" width="14" height="20" rx="3" stroke={color} strokeWidth={sw}
        fill={weight === 'fill' ? withAlpha(color, '11') : 'none'} />
      <Circle cx="12" cy="10" r="3" stroke={color} strokeWidth={sw} fill={weight === 'fill' ? withAlpha(color, '22') : 'none'} />
      <Path d="M8 18c0-2 1.8-3.5 4-3.5s4 1.5 4 3.5" stroke={color} strokeWidth={sw} strokeLinecap="round" />
    </Svg>
  );
};

export const Warning = ({ size = 24, color = '#4A4947', weight = 'regular', style }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={style}>
    <Path
      d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
      stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" strokeLinejoin="round"
      fill={weight === 'fill' ? color + '33' : 'none'}
    />
    <Path d="M12 9v4M12 17h.01" stroke={color} strokeWidth={getStrokeWidth(weight)} strokeLinecap="round" />
  </Svg>
);
