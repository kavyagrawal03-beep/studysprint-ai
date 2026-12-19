import React, { useId, useState } from 'react';
import { Check, Palette, RotateCcw, Shuffle, Sparkles, User } from 'lucide-react';
import {
  AvatarAccessory,
  AvatarClothingStyle,
  AvatarConfig,
  AvatarEyeStyle,
  AvatarFaceStyle,
  AvatarFrameShape,
  AvatarHairStyle,
  AvatarStyle,
  AvatarTheme,
} from '../types/studysprint';
import { DEFAULT_AVATAR_CONFIG } from '../utils/storage';

export interface AvatarPreset {
  id: string;
  label: string;
  subtitle: string;
  config: AvatarConfig;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'stem-scholar',
    label: 'STEM Scholar',
    subtitle: 'Blazer · Glasses',
    config: {
      style: 'scholar',
      skinColor: '#F3C9A5',
      hairStyle: 'parted',
      hairColor: '#1E293B',
      faceStyle: 'oval',
      eyes: 'focused',
      clothing: 'blazer',
      clothingColor: '#4F46E5',
      accessory: 'glasses',
      bgColor: '#EEF2FF',
      avatarTheme: 'indigo',
      frameShape: 'rounded_square',
    },
  },
  {
    id: 'code-creator',
    label: 'Code Creator',
    subtitle: 'Hoodie · Headphones',
    config: {
      style: 'creator',
      skinColor: '#D99B72',
      hairStyle: 'spiky',
      hairColor: '#0F172A',
      faceStyle: 'angular',
      eyes: 'cheerful',
      clothing: 'hoodie',
      clothingColor: '#0284C7',
      accessory: 'headphones',
      bgColor: '#E0F2FE',
      avatarTheme: 'sky',
      frameShape: 'circle',
    },
  },
  {
    id: 'olympiad-ace',
    label: 'Olympiad Ace',
    subtitle: 'Sweater · Round Glasses',
    config: {
      style: 'scholar',
      skinColor: '#B57B52',
      hairStyle: 'bun',
      hairColor: '#312E81',
      faceStyle: 'round',
      eyes: 'sparkle',
      clothing: 'sweater',
      clothingColor: '#059669',
      accessory: 'round_glasses',
      bgColor: '#ECFDF5',
      avatarTheme: 'emerald',
      frameShape: 'hexagon',
    },
  },
  {
    id: 'creative-thinker',
    label: 'Creative Mind',
    subtitle: 'Wavy · Sunset',
    config: {
      style: 'creator',
      skinColor: '#F8D8C0',
      hairStyle: 'wavy',
      hairColor: '#7C2D12',
      faceStyle: 'oval',
      eyes: 'wink',
      clothing: 'collared',
      clothingColor: '#DB2777',
      accessory: 'headband',
      bgColor: '#FFF1F2',
      avatarTheme: 'sunset',
      frameShape: 'rounded_square',
    },
  },
  {
    id: 'explorer',
    label: 'Field Explorer',
    subtitle: 'Cap · T-Shirt',
    config: {
      style: 'explorer',
      skinColor: '#8D583B',
      hairStyle: 'curly',
      hairColor: '#1C1917',
      faceStyle: 'round',
      eyes: 'cheerful',
      clothing: 'tshirt',
      clothingColor: '#7C3AED',
      accessory: 'cap',
      bgColor: '#F5F3FF',
      avatarTheme: 'violet',
      frameShape: 'shield',
    },
  },
  {
    id: 'focus-athlete',
    label: 'Focus Sprinters',
    subtitle: 'Minimal · Mint',
    config: {
      style: 'athlete',
      skinColor: '#E5B28A',
      hairStyle: 'bob',
      hairColor: '#0F766E',
      faceStyle: 'angular',
      eyes: 'classic',
      clothing: 'hoodie',
      clothingColor: '#0D9488',
      accessory: 'none',
      bgColor: '#F0FDFA',
      avatarTheme: 'mint',
      frameShape: 'circle',
    },
  },
];

const SKIN_SWATCHES = [
  { hex: '#FDE4D0', label: 'Porcelain' },
  { hex: '#F8D8C0', label: 'Warm Fair' },
  { hex: '#F3C9A5', label: 'Light Beige' },
  { hex: '#E5B28A', label: 'Warm Honey' },
  { hex: '#D99B72', label: 'Golden Tan' },
  { hex: '#B57B52', label: 'Caramel' },
  { hex: '#8D583B', label: 'Rich Brown' },
  { hex: '#5E3824', label: 'Deep Espresso' },
];

const HAIR_SWATCHES = [
  { hex: '#0F172A', label: 'Jet Black' },
  { hex: '#1E293B', label: 'Charcoal' },
  { hex: '#4A2C18', label: 'Chestnut' },
  { hex: '#7C2D12', label: 'Auburn' },
  { hex: '#B45309', label: 'Golden Brown' },
  { hex: '#4F46E5', label: 'Indigo Tint' },
  { hex: '#0D9488', label: 'Teal Tint' },
  { hex: '#BE185D', label: 'Berry Tint' },
];

const CLOTHING_SWATCHES = [
  { hex: '#4F46E5', label: 'Indigo' },
  { hex: '#2563EB', label: 'Royal Blue' },
  { hex: '#0891B2', label: 'Cyan' },
  { hex: '#059669', label: 'Emerald' },
  { hex: '#7C3AED', label: 'Violet' },
  { hex: '#DB2777', label: 'Magenta' },
  { hex: '#D97706', label: 'Amber' },
  { hex: '#334155', label: 'Slate' },
];

const THEME_OPTIONS: {
  id: AvatarTheme;
  label: string;
  bgColor: string;
  accentHex: string;
  patternHex: string;
}[] = [
  { id: 'indigo', label: 'Indigo Study', bgColor: '#EEF2FF', accentHex: '#6366F1', patternHex: '#C7D2FE' },
  { id: 'sky', label: 'Sky Blue', bgColor: '#E0F2FE', accentHex: '#0EA5E9', patternHex: '#BAE6FD' },
  { id: 'emerald', label: 'Emerald Leaf', bgColor: '#ECFDF5', accentHex: '#10B981', patternHex: '#A7F3D0' },
  { id: 'sunset', label: 'Warm Sunset', bgColor: '#FFF1F2', accentHex: '#F43F5E', patternHex: '#FECDD3' },
  { id: 'violet', label: 'Creative Violet', bgColor: '#F5F3FF', accentHex: '#8B5CF6', patternHex: '#DDD6FE' },
  { id: 'mint', label: 'Fresh Mint', bgColor: '#F0FDFA', accentHex: '#14B8A6', patternHex: '#99F6E4' },
];

const STYLE_OPTIONS: { id: AvatarStyle; label: string }[] = [
  { id: 'scholar', label: 'Scholar' },
  { id: 'creator', label: 'Creator' },
  { id: 'explorer', label: 'Explorer' },
  { id: 'minimal', label: 'Minimal' },
  { id: 'athlete', label: 'Athlete' },
];

const FACE_OPTIONS: { id: AvatarFaceStyle; label: string }[] = [
  { id: 'oval', label: 'Oval' },
  { id: 'round', label: 'Round' },
  { id: 'angular', label: 'Defined' },
];

const HAIR_OPTIONS: { id: AvatarHairStyle; label: string }[] = [
  { id: 'parted', label: 'Side Part' },
  { id: 'short', label: 'Short Neat' },
  { id: 'wavy', label: 'Wavy' },
  { id: 'bob', label: 'Classic Bob' },
  { id: 'spiky', label: 'Spiky' },
  { id: 'curly', label: 'Curly' },
  { id: 'bun', label: 'Top Bun' },
];

const EYE_OPTIONS: { id: AvatarEyeStyle; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'cheerful', label: 'Cheerful' },
  { id: 'focused', label: 'Focused' },
  { id: 'wink', label: 'Friendly Wink' },
  { id: 'sparkle', label: 'Bright Sparkle' },
];

const CLOTHING_OPTIONS: { id: AvatarClothingStyle; label: string }[] = [
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'blazer', label: 'School Blazer' },
  { id: 'sweater', label: 'Crew Sweater' },
  { id: 'collared', label: 'Collared Shirt' },
  { id: 'tshirt', label: 'Casual Tee' },
];

const ACCESSORY_OPTIONS: { id: AvatarAccessory; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'glasses', label: 'Square Glasses' },
  { id: 'round_glasses', label: 'Round Glasses' },
  { id: 'headphones', label: 'Headphones' },
  { id: 'cap', label: 'Study Cap' },
  { id: 'headband', label: 'Headband' },
];

const FRAME_OPTIONS: { id: AvatarFrameShape; label: string }[] = [
  { id: 'rounded_square', label: 'Soft Square' },
  { id: 'circle', label: 'Circle' },
  { id: 'hexagon', label: 'Hexagon' },
  { id: 'shield', label: 'Badge Shield' },
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomizeAvatarConfig(): AvatarConfig {
  const theme = pickRandom(THEME_OPTIONS);
  return {
    style: pickRandom(STYLE_OPTIONS).id,
    skinColor: pickRandom(SKIN_SWATCHES).hex,
    hairStyle: pickRandom(HAIR_OPTIONS).id,
    hairColor: pickRandom(HAIR_SWATCHES).hex,
    faceStyle: pickRandom(FACE_OPTIONS).id,
    eyes: pickRandom(EYE_OPTIONS).id,
    clothing: pickRandom(CLOTHING_OPTIONS).id,
    clothingColor: pickRandom(CLOTHING_SWATCHES).hex,
    accessory: pickRandom(ACCESSORY_OPTIONS).id,
    bgColor: theme.bgColor,
    avatarTheme: theme.id,
    frameShape: pickRandom(FRAME_OPTIONS).id,
  };
}

function darkenHex(hex: string, factor = 0.78): string {
  const cleaned = hex.replace('#', '');
  if (cleaned.length !== 6) return '#1E293B';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(cleaned.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(cleaned.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(cleaned.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export interface StudentAvatarProps {
  config?: Partial<AvatarConfig> | null;
  imageUrl?: string;
  name?: string;
  size?: number;
  className?: string;
  showFrameBorder?: boolean;
}

export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  config,
  imageUrl,
  name = 'Student',
  size = 48,
  className = '',
  showFrameBorder = true,
}) => {
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `ss-avatar-clip-${rawUid}`;
  const c: AvatarConfig = { ...DEFAULT_AVATAR_CONFIG, ...(config || {}) };
  if (imageUrl) {
    const shapeClass =
      c.frameShape === 'circle'
        ? 'rounded-full'
        : c.frameShape === 'hexagon' || c.frameShape === 'shield'
          ? 'rounded-2xl'
          : 'rounded-[22%]';
    return (
      <img
        src={imageUrl}
        alt={`${name} photo`}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`shrink-0 select-none object-cover object-center ${shapeClass} ${
          showFrameBorder ? 'border border-[var(--border-hairline)] bg-[var(--bg-surface)]' : ''
        } ${className}`}
      />
    );
  }
  const themeMeta = THEME_OPTIONS.find((t) => t.id === c.avatarTheme) || THEME_OPTIONS[0];
  const bg = c.bgColor || themeMeta.bgColor;
  const skinShadow = darkenHex(c.skinColor, 0.88);
  const clothShadow = darkenHex(c.clothingColor, 0.8);
  const hairHighlight = darkenHex(c.hairColor, 1.25);

  const renderFrameGeometry = (isClip = false) => {
    const strokeProps = isClip
      ? {}
      : {
          fill: 'none',
          stroke: showFrameBorder ? themeMeta.accentHex : 'transparent',
          strokeOpacity: 0.3,
          strokeWidth: 2.5,
        };
    switch (c.frameShape) {
      case 'circle':
        return <circle cx="60" cy="60" r="57" {...strokeProps} />;
      case 'hexagon':
        return <polygon points="60,3 111,31 111,89 60,117 9,89 9,31" {...strokeProps} />;
      case 'shield':
        return (
          <path
            d="M14,14 C14,8 20,5 60,5 C100,5 106,8 106,14 L106,63 C106,92 84,108 60,116 C36,108 14,92 14,63 Z"
            {...strokeProps}
          />
        );
      case 'rounded_square':
      default:
        return <rect x="4" y="4" width="112" height="112" rx="28" {...strokeProps} />;
    }
  };

  const renderHairBack = () => {
    if (c.hairStyle === 'wavy') {
      return (
        <path
          d="M32,48 C27,62 29,82 35,90 L85,90 C91,82 93,62 88,48 C86,30 75,20 60,20 C45,20 34,30 32,48 Z"
          fill={c.hairColor}
        />
      );
    }
    if (c.hairStyle === 'bob') {
      return (
        <path
          d="M31,46 C28,60 28,74 34,82 L86,82 C92,74 92,60 89,46 C86,28 75,19 60,19 C45,19 34,28 31,46 Z"
          fill={c.hairColor}
        />
      );
    }
    if (c.hairStyle === 'curly') {
      return (
        <g fill={c.hairColor}>
          <circle cx="34" cy="44" r="10" />
          <circle cx="86" cy="44" r="10" />
          <circle cx="32" cy="58" r="8" />
          <circle cx="88" cy="58" r="8" />
          <circle cx="42" cy="27" r="11" />
          <circle cx="60" cy="22" r="12" />
          <circle cx="78" cy="27" r="11" />
        </g>
      );
    }
    if (c.hairStyle === 'bun') {
      return (
        <g fill={c.hairColor}>
          <circle cx="60" cy="18" r="11" />
          <path d="M51,18 C55,14 65,14 69,18" stroke={hairHighlight} strokeWidth="2" fill="none" opacity="0.45" />
        </g>
      );
    }
    return null;
  };

  const renderFaceShape = () => {
    switch (c.faceStyle) {
      case 'round':
        return <ellipse cx="60" cy="54" rx="24.5" ry="24.5" fill={c.skinColor} />;
      case 'angular':
        return (
          <path
            d="M37,46 C37,33 47,27 60,27 C73,27 83,33 83,46 L82,63 C81,72 69,80 60,80 C51,80 39,72 38,63 Z"
            fill={c.skinColor}
          />
        );
      case 'oval':
      default:
        return <ellipse cx="60" cy="54" rx="22.5" ry="25.5" fill={c.skinColor} />;
    }
  };

  const renderHairFront = () => {
    switch (c.hairStyle) {
      case 'spiky':
        return (
          <path
            d="M36,47 C36,34 40,26 45,23 L50,15 L57,23 L64,14 L70,23 L78,18 L79,28 C84,33 84,41 83,47 C78,38 69,34 60,35 C51,34 42,38 36,47 Z"
            fill={c.hairColor}
          />
        );
      case 'short':
        return (
          <path
            d="M36,48 C36,30 46,22 60,22 C74,22 84,30 84,48 C81,39 73,34 60,34 C47,34 39,39 36,48 Z"
            fill={c.hairColor}
          />
        );
      case 'wavy':
        return (
          <path
            d="M36,48 C37,31 47,22 60,22 C73,22 83,31 84,48 C79,39 70,38 63,34 C54,39 43,39 36,48 Z"
            fill={c.hairColor}
          />
        );
      case 'bob':
        return (
          <path
            d="M35,47 C37,29 47,21 60,21 C73,21 83,29 85,47 C77,39 67,37 60,37 C53,37 43,39 35,47 Z"
            fill={c.hairColor}
          />
        );
      case 'curly':
        return (
          <g fill={c.hairColor}>
            <circle cx="44" cy="30" r="8" />
            <circle cx="55" cy="27" r="9" />
            <circle cx="67" cy="27" r="9" />
            <circle cx="77" cy="31" r="8" />
          </g>
        );
      case 'bun':
        return (
          <path
            d="M37,48 C37,31 47,23 60,23 C73,23 83,31 83,48 C77,37 67,33 60,35 C53,33 43,37 37,48 Z"
            fill={c.hairColor}
          />
        );
      case 'parted':
      default:
        return (
          <path
            d="M36,49 C36,30 46,21 60,21 C74,21 84,30 84,49 C80,38 72,35 66,35 C63,39 50,36 42,41 Z"
            fill={c.hairColor}
          />
        );
    }
  };

  const renderEyes = () => {
    switch (c.eyes) {
      case 'cheerful':
        return (
          <g stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" fill="none">
            <path d="M47,53 Q50.5,48.5 54,53" />
            <path d="M66,53 Q69.5,48.5 73,53" />
          </g>
        );
      case 'wink':
        return (
          <g>
            <circle cx="50.5" cy="52" r="2.7" fill="#1E293B" />
            <circle cx="51.4" cy="51.2" r="0.9" fill="#FFFFFF" />
            <path d="M66,52.5 Q69.5,49 73,52.5" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          </g>
        );
      case 'focused':
        return (
          <g>
            <line x1="46" y1="47.5" x2="54.5" y2="48.5" stroke={c.hairColor} strokeWidth="2" strokeLinecap="round" />
            <line x1="65.5" y1="48.5" x2="74" y2="47.5" stroke={c.hairColor} strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="50.5" cy="52.5" rx="2.7" ry="2.2" fill="#1E293B" />
            <ellipse cx="69.5" cy="52.5" rx="2.7" ry="2.2" fill="#1E293B" />
            <circle cx="51.3" cy="51.8" r="0.8" fill="#FFFFFF" />
            <circle cx="70.3" cy="51.8" r="0.8" fill="#FFFFFF" />
          </g>
        );
      case 'sparkle':
        return (
          <g>
            <circle cx="50.5" cy="52" r="3.2" fill="#1E293B" />
            <circle cx="69.5" cy="52" r="3.2" fill="#1E293B" />
            <circle cx="51.6" cy="50.8" r="1.1" fill="#FFFFFF" />
            <circle cx="70.6" cy="50.8" r="1.1" fill="#FFFFFF" />
            <circle cx="49.4" cy="53.1" r="0.6" fill="#FFFFFF" />
            <circle cx="68.4" cy="53.1" r="0.6" fill="#FFFFFF" />
          </g>
        );
      case 'classic':
      default:
        return (
          <g>
            <line x1="46.5" y1="47.5" x2="54" y2="47" stroke={c.hairColor} strokeWidth="1.8" strokeLinecap="round" />
            <line x1="66" y1="47" x2="73.5" y2="47.5" stroke={c.hairColor} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="50.5" cy="52" r="2.6" fill="#1E293B" />
            <circle cx="69.5" cy="52" r="2.6" fill="#1E293B" />
            <circle cx="51.3" cy="51.1" r="0.85" fill="#FFFFFF" />
            <circle cx="70.3" cy="51.1" r="0.85" fill="#FFFFFF" />
          </g>
        );
    }
  };

  const renderClothing = () => {
    const baseBody = (
      <path d="M24,118 C25,95 39,85 60,85 C81,85 95,95 96,118 Z" fill={c.clothingColor} />
    );

    switch (c.clothing) {
      case 'blazer':
        return (
          <g>
            {baseBody}
            {/* White crisp shirt + tie */}
            <polygon points="50,86 70,86 60,113" fill="#FFFFFF" />
            <polygon points="57.5,91 62.5,91 61.5,112 60,115 58.5,112" fill={themeMeta.accentHex} />
            <path d="M48,86 L54,106 L44,102 Z" fill={clothShadow} />
            <path d="M72,86 L66,106 L76,102 Z" fill={clothShadow} />
          </g>
        );
      case 'hoodie':
        return (
          <g>
            {baseBody}
            <path d="M43,88 Q60,99 77,88" fill="none" stroke={clothShadow} strokeWidth="4" strokeLinecap="round" />
            <line x1="53" y1="95" x2="53" y2="108" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
            <line x1="67" y1="95" x2="67" y2="108" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
          </g>
        );
      case 'sweater':
        return (
          <g>
            {baseBody}
            <path d="M46,86 Q60,96 74,86" fill="none" stroke="#FFFFFF" strokeWidth="3.5" opacity="0.8" />
            <path d="M36,105 L84,105" stroke={clothShadow} strokeWidth="3" opacity="0.45" />
          </g>
        );
      case 'collared':
        return (
          <g>
            {baseBody}
            <polygon points="48,85 60,97 53,99" fill="#FFFFFF" />
            <polygon points="72,85 60,97 67,99" fill="#FFFFFF" />
            <circle cx="60" cy="105" r="1.4" fill="#FFFFFF" opacity="0.9" />
          </g>
        );
      case 'tshirt':
      default:
        return (
          <g>
            {baseBody}
            <path d="M47,85 Q60,95 73,85" fill={c.skinColor} />
            <path d="M47,85 Q60,95 73,85" fill="none" stroke={clothShadow} strokeWidth="2" />
          </g>
        );
    }
  };

  const renderAccessory = () => {
    switch (c.accessory) {
      case 'glasses':
        return (
          <g stroke="#1E293B" strokeWidth="2" fill="none">
            <rect x="41.5" y="47" width="16.5" height="11" rx="3" fill="#FFFFFF" fillOpacity="0.18" />
            <rect x="62" y="47" width="16.5" height="11" rx="3" fill="#FFFFFF" fillOpacity="0.18" />
            <line x1="58" y1="52" x2="62" y2="52" />
            <line x1="37" y1="51" x2="41.5" y2="51" />
            <line x1="78.5" y1="51" x2="83" y2="51" />
          </g>
        );
      case 'round_glasses':
        return (
          <g stroke="#334155" strokeWidth="2" fill="none">
            <circle cx="50" cy="52" r="7.5" fill="#FFFFFF" fillOpacity="0.18" />
            <circle cx="70" cy="52" r="7.5" fill="#FFFFFF" fillOpacity="0.18" />
            <path d="M57.5,51.5 Q60,49.5 62.5,51.5" />
          </g>
        );
      case 'headphones':
        return (
          <g>
            <path
              d="M34,53 C34,25 46,19 60,19 C74,19 86,25 86,53"
              fill="none"
              stroke={themeMeta.accentHex}
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <rect x="30.5" y="46" width="7.5" height="16" rx="3.5" fill="#1E293B" />
            <rect x="82" y="46" width="7.5" height="16" rx="3.5" fill="#1E293B" />
          </g>
        );
      case 'cap':
        return (
          <g>
            <path d="M35,38 C37,22 48,17 60,17 C72,17 83,22 85,38 Z" fill={themeMeta.accentHex} />
            <path d="M33,38 C48,33 76,33 93,40 C86,43 60,41 33,38 Z" fill={darkenHex(themeMeta.accentHex, 0.78)} />
          </g>
        );
      case 'headband':
        return (
          <path
            d="M36,41 C43,31 77,31 84,41 C77,36 43,36 36,41 Z"
            fill={themeMeta.accentHex}
          />
        );
      case 'none':
      default:
        return null;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={`${name} avatar`}
      className={`shrink-0 select-none ${className}`}
    >
      <defs>
        <clipPath id={clipId}>{renderFrameGeometry(true)}</clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Background */}
        <rect x="0" y="0" width="120" height="120" fill={bg} />

        {/* Subtle geometric theme motifs */}
        <circle cx="20" cy="22" r="20" fill={themeMeta.patternHex} opacity="0.45" />
        <circle cx="102" cy="96" r="24" fill={themeMeta.patternHex} opacity="0.45" />
        {c.style === 'scholar' && (
          <circle cx="96" cy="24" r="7" fill={themeMeta.accentHex} opacity="0.18" />
        )}
        {c.style === 'creator' && (
          <rect x="14" y="84" width="16" height="16" rx="4" transform="rotate(18 22 92)" fill={themeMeta.accentHex} opacity="0.16" />
        )}
        {c.style === 'explorer' && (
          <polygon points="94,14 103,30 85,30" fill={themeMeta.accentHex} opacity="0.18" />
        )}
        {c.style === 'athlete' && (
          <path d="M12,30 L28,18" stroke={themeMeta.accentHex} strokeWidth="3" strokeLinecap="round" opacity="0.22" />
        )}

        {/* Hair back */}
        {renderHairBack()}

        {/* Neck & Clothing */}
        <rect x="52" y="73" width="16" height="18" rx="6" fill={skinShadow} />
        {renderClothing()}

        {/* Ears */}
        <circle cx="36" cy="55" r="5" fill={skinShadow} />
        <circle cx="84" cy="55" r="5" fill={skinShadow} />

        {/* Head / Face */}
        {renderFaceShape()}

        {/* Subtle cheek warmth */}
        <ellipse cx="45" cy="59.5" rx="4" ry="2.2" fill="#F43F5E" opacity="0.16" />
        <ellipse cx="75" cy="59.5" rx="4" ry="2.2" fill="#F43F5E" opacity="0.16" />

        {/* Eyes & Smile */}
        {renderEyes()}
        <path
          d="M53.5,64.5 Q60,70 66.5,64.5"
          fill="none"
          stroke="#7C2D12"
          strokeWidth="2.1"
          strokeLinecap="round"
        />

        {/* Hair front */}
        {renderHairFront()}

        {/* Accessories */}
        {renderAccessory()}
      </g>

      {/* Clean outer frame stroke */}
      {renderFrameGeometry(false)}
    </svg>
  );
};

interface AvatarCreatorProps {
  value: AvatarConfig;
  displayName?: string;
  onChangeDisplayName?: (name: string) => void;
  onChange: (next: AvatarConfig) => void;
  onSave?: () => void;
  showSaveButton?: boolean;
  compact?: boolean;
}

export const AvatarCreator: React.FC<AvatarCreatorProps> = ({
  value,
  displayName = '',
  onChangeDisplayName,
  onChange,
  onSave,
  showSaveButton = true,
  compact = false,
}) => {
  const [tab, setTab] = useState<'presets' | 'face' | 'style' | 'theme'>('presets');
  const current: AvatarConfig = { ...DEFAULT_AVATAR_CONFIG, ...value };

  const patch = (partial: Partial<AvatarConfig>) => {
    onChange({ ...current, ...partial });
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Live Preview Column */}
      <div className="lg:col-span-5 flex flex-col items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-4">
        <div className="text-center space-y-2 w-full">
          <p className="text-xs font-semibold text-[var(--text-muted)]">Live Avatar Preview</p>
          <div className="mx-auto flex items-center justify-center rounded-3xl border border-[var(--border-hairline)] bg-white p-4 shadow-xs w-fit">
            <StudentAvatar config={current} name={displayName || 'Student'} size={compact ? 116 : 140} />
          </div>
          <div>
            <p className="font-display text-base font-bold text-[var(--text-primary)]">
              {displayName.trim() || 'Student'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] capitalize">
              {current.style} · {current.clothing.replace('_', ' ')} ·{' '}
              {THEME_OPTIONS.find((t) => t.id === current.avatarTheme)?.label}
            </p>
          </div>
        </div>

        {onChangeDisplayName && (
          <div className="w-full">
            <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
              Profile Display Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={displayName}
                onChange={(e) => onChangeDisplayName(e.target.value)}
                placeholder="How your name appears"
                className="ss-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 w-full pt-1">
          <button
            type="button"
            onClick={() => onChange(randomizeAvatarConfig())}
            className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#6366F1]" />
            <span>Randomize</span>
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_AVATAR_CONFIG })}
            className="ss-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>Reset</span>
          </button>
          {showSaveButton && onSave && (
            <button
              type="button"
              onClick={onSave}
              className="ss-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Save Avatar</span>
            </button>
          )}
        </div>
      </div>

      {/* Customization Controls Column */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-1">
          {(
            [
              { id: 'presets', label: 'Presets' },
              { id: 'face', label: 'Face & Hair' },
              { id: 'style', label: 'Outfit & Gear' },
              { id: 'theme', label: 'Theme & Colors' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                tab === t.id
                  ? 'bg-white text-[#4F46E5] shadow-xs border border-[var(--border-hairline)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Presets Tab */}
        {tab === 'presets' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange({ ...preset.config })}
                  className="flex flex-col items-center rounded-2xl border border-[var(--border-hairline)] bg-white p-3 text-center transition-all hover:border-[#6366F1] hover:bg-indigo-50/30"
                >
                  <StudentAvatar config={preset.config} name={preset.label} size={56} />
                  <span className="mt-2 text-xs font-semibold text-[var(--text-primary)]">{preset.label}</span>
                  <span className="text-[10px] text-[var(--text-muted)]">{preset.subtitle}</span>
                </button>
              ))}
            </div>

            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)] mb-2 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-[#6366F1]" />
                <span>Character Style</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {STYLE_OPTIONS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => patch({ style: st.id })}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      current.style === st.id
                        ? 'border-[#6366F1] bg-[var(--accent-soft)] text-[#4F46E5]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Face & Hair Tab */}
        {tab === 'face' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)] mb-2">Skin / Appearance Tone</p>
              <div className="flex flex-wrap items-center gap-2">
                {SKIN_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.label}
                    aria-label={`Skin tone ${sw.label}`}
                    onClick={() => patch({ skinColor: sw.hex })}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${
                      current.skinColor.toLowerCase() === sw.hex.toLowerCase()
                        ? 'border-[#172033] scale-110'
                        : 'border-white shadow-xs'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
                <label className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] text-[var(--text-muted)] cursor-pointer">
                  <span>Custom</span>
                  <input
                    type="color"
                    value={current.skinColor}
                    onChange={(e) => patch({ skinColor: e.target.value })}
                    aria-label="Custom skin tone"
                    className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)] mb-1.5">Face Shape</p>
                <div className="flex flex-wrap gap-1.5">
                  {FACE_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => patch({ faceStyle: f.id })}
                      className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium ${
                        current.faceStyle === f.id
                          ? 'border-[#6366F1] bg-[var(--accent-soft)] text-[#4F46E5]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)] mb-1.5">Eyes &amp; Expression</p>
                <div className="flex flex-wrap gap-1.5">
                  {EYE_OPTIONS.map((ey) => (
                    <button
                      key={ey.id}
                      type="button"
                      onClick={() => patch({ eyes: ey.id })}
                      className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium ${
                        current.eyes === ey.id
                          ? 'border-[#6366F1] bg-[var(--accent-soft)] text-[#4F46E5]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      {ey.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)] mb-1.5">Hairstyle</p>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_OPTIONS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => patch({ hairStyle: h.id })}
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium ${
                      current.hairStyle === h.id
                        ? 'border-[#6366F1] bg-[var(--accent-soft)] text-[#4F46E5]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)] mb-2">Hair Color</p>
              <div className="flex flex-wrap items-center gap-2">
                {HAIR_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.label}
                    aria-label={`Hair color ${sw.label}`}
                    onClick={() => patch({ hairColor: sw.hex })}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${
                      current.hairColor.toLowerCase() === sw.hex.toLowerCase()
                        ? 'border-[#6366F1] scale-110'
                        : 'border-white shadow-xs'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
                <label className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] text-[var(--text-muted)] cursor-pointer">
                  <span>Custom</span>
                  <input
                    type="color"
                    value={current.hairColor}
                    onChange={(e) => patch({ hairColor: e.target.value })}
                    aria-label="Custom hair color"
                    className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Outfit & Gear Tab */}
        {tab === 'style' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)] mb-1.5">Clothing / Outfit</p>
              <div className="flex flex-wrap gap-1.5">
                {CLOTHING_OPTIONS.map((cl) => (
                  <button
                    key={cl.id}
                    type="button"
                    onClick={() => patch({ clothing: cl.id })}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                      current.clothing === cl.id
                        ? 'border-[#6366F1] bg-[var(--accent-soft)] text-[#4F46E5]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {cl.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)] mb-2">Outfit Color</p>
              <div className="flex flex-wrap items-center gap-2">
                {CLOTHING_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.label}
                    aria-label={`Outfit color ${sw.label}`}
                    onClick={() => patch({ clothingColor: sw.hex })}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${
                      current.clothingColor.toLowerCase() === sw.hex.toLowerCase()
                        ? 'border-[#172033] scale-110'
                        : 'border-white shadow-xs'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
                <label className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] text-[var(--text-muted)] cursor-pointer">
                  <span>Custom</span>
                  <input
                    type="color"
                    value={current.clothingColor}
                    onChange={(e) => patch({ clothingColor: e.target.value })}
                    aria-label="Custom outfit color"
                    className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
                  />
                </label>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)] mb-1.5">Accessories</p>
              <div className="flex flex-wrap gap-1.5">
                {ACCESSORY_OPTIONS.map((ac) => (
                  <button
                    key={ac.id}
                    type="button"
                    onClick={() => patch({ accessory: ac.id })}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                      current.accessory === ac.id
                        ? 'border-[#6366F1] bg-[var(--accent-soft)] text-[#4F46E5]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {ac.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Theme & Colors Tab */}
        {tab === 'theme' && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)] mb-2 flex items-center gap-1.5">
                <Palette className="h-3.5 w-3.5 text-[#6366F1]" />
                <span>Avatar Theme &amp; Backdrop</span>
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {THEME_OPTIONS.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => patch({ avatarTheme: th.id, bgColor: th.bgColor })}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                      current.avatarTheme === th.id
                        ? 'border-[#6366F1] bg-indigo-50/50 text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] bg-white text-[var(--text-muted)]'
                    }`}
                  >
                    <span
                      className="h-4 w-4 rounded-full border border-black/10 shrink-0"
                      style={{ backgroundColor: th.bgColor, boxShadow: `inset 0 0 0 3px ${th.accentHex}33` }}
                    />
                    <span className="truncate">{th.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer">
                <span>Custom Background Color</span>
                <input
                  type="color"
                  value={current.bgColor}
                  onChange={(e) => patch({ bgColor: e.target.value })}
                  aria-label="Custom background color"
                  className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>

            <div>
              <p className="text-xs font-semibold text-[var(--text-primary)] mb-1.5">Frame Shape</p>
              <div className="flex flex-wrap gap-2">
                {FRAME_OPTIONS.map((fr) => (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => patch({ frameShape: fr.id })}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${
                      current.frameShape === fr.id
                        ? 'border-[#6366F1] bg-[var(--accent-soft)] text-[#4F46E5]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {fr.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
