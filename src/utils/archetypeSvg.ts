import { GenZArchetype } from '../data/archetypes';
import { AvatarStyleMode } from './storage';

type HairStyle =
  | 'spiky'
  | 'bob'
  | 'twin-bun'
  | 'long-wave'
  | 'half-up'
  | 'hoodie'
  | 'fluffy'
  | 'sidepart'
  | 'cat';

type EyeStyle =
  | 'star'
  | 'visor'
  | 'kawaii-sparkle'
  | 'sparkle'
  | 'shades'
  | 'sleepy'
  | 'happy'
  | 'chill'
  | 'laser'
  | 'glasses';

type AccessoryStyle = 'none' | 'ribbon' | 'hairpin' | 'pearl-clip';

interface CharacterVisualSpec {
  skin: string;
  hair: string;
  outfit: string;
  bg1: string;
  bg2: string;
  hairStyle: HairStyle;
  eyes: EyeStyle;
  mouth: 'grin' | 'smirk' | 'cat' | 'o' | 'smile' | 'calm';
  accessory?: AccessoryStyle;
  blushBoost?: boolean;
  prop:
    | 'crown'
    | 'bubble-metsu'
    | 'fast-forward'
    | 'lightstick'
    | 'donut'
    | 'gamepad'
    | 'radar'
    | 'phone'
    | 'heart'
    | 'mirror'
    | 'headset'
    | 'lightning'
    | 'coffee'
    | 'retro-cam'
    | 'clock'
    | 'leaf'
    | 'abyss'
    | 'scissors'
    | 'halo'
    | 'flame-crown'
    | 'wings'
    | 'rocket'
    | 'calendar-star'
    | 'stopwatch';
}

/**
 * 全24タイプ専用キャラクター定義（ストーリー映え重視：トレンドボブ・ロングウェーブ・ツインお団子・ハーフアップ等をバランスよく配分！）
 */
const SPECS: Record<string, CharacterVisualSpec> = {
  'algo-god': {
    skin: '#FFE6D4', hair: '#1E1633', outfit: '#C80064', bg1: '#FFF0F7', bg2: '#FFE600',
    hairStyle: 'half-up', eyes: 'star', mouth: 'smirk', accessory: 'pearl-clip', blushBoost: true, prop: 'crown',
  },
  'slang-pro': {
    skin: '#FFE7D8', hair: '#FF2E93', outfit: '#121A18', bg1: '#FFF0F6', bg2: '#C8FF2E',
    hairStyle: 'twin-bun', eyes: 'kawaii-sparkle', mouth: 'smile', accessory: 'ribbon', blushBoost: true, prop: 'bubble-metsu',
  },
  'tiktok-king': {
    skin: '#FFE2CC', hair: '#0F172A', outfit: '#00A8E8', bg1: '#E6F7FF', bg2: '#C8FF2E',
    hairStyle: 'spiky', eyes: 'shades', mouth: 'grin', prop: 'fast-forward',
  },
  'oshi-max': {
    skin: '#FFE8DA', hair: '#D97706', outfit: '#FF2E93', bg1: '#FFFBEB', bg2: '#FBCFE8',
    hairStyle: 'half-up', eyes: 'star', mouth: 'smile', accessory: 'ribbon', blushBoost: true, prop: 'lightstick',
  },
  'lifestyle-queen': {
    skin: '#FFE9DC', hair: '#8A523B', outfit: '#00C853', bg1: '#ECFDF5', bg2: '#FEF08A',
    hairStyle: 'long-wave', eyes: 'kawaii-sparkle', mouth: 'smile', accessory: 'hairpin', blushBoost: true, prop: 'donut',
  },
  'subculture-deep': {
    skin: '#FCE5D6', hair: '#5B21B6', outfit: '#1E1B4B', bg1: '#F3E8FF', bg2: '#67E8F9',
    hairStyle: 'cat', eyes: 'sleepy', mouth: 'cat', accessory: 'hairpin', blushBoost: true, prop: 'gamepad',
  },
  'slang-watch': {
    skin: '#FFE5D3', hair: '#312E81', outfit: '#E11D48', bg1: '#FFF1F2', bg2: '#FEF08A',
    hairStyle: 'bob', eyes: 'glasses', mouth: 'smirk', accessory: 'pearl-clip', prop: 'radar',
  },
  'tiktok-surf': {
    skin: '#FFE5D2', hair: '#0369A1', outfit: '#0284C7', bg1: '#E0F2FE', bg2: '#C8FF2E',
    hairStyle: 'bob', eyes: 'kawaii-sparkle', mouth: 'smile', accessory: 'hairpin', blushBoost: true, prop: 'phone',
  },
  'oshi-chill': {
    skin: '#FFE8DA', hair: '#BE185D', outfit: '#EC4899', bg1: '#FDF2F8', bg2: '#DDD6FE',
    hairStyle: 'long-wave', eyes: 'kawaii-sparkle', mouth: 'smile', accessory: 'ribbon', blushBoost: true, prop: 'heart',
  },
  'beauty-pick': {
    skin: '#FFEADC', hair: '#0F766E', outfit: '#059669', bg1: '#ECFDF5', bg2: '#FCE7F3',
    hairStyle: 'twin-bun', eyes: 'kawaii-sparkle', mouth: 'smile', accessory: 'ribbon', blushBoost: true, prop: 'mirror',
  },
  'game-coop': {
    skin: '#FFE4D0', hair: '#4C1D95', outfit: '#4F46E5', bg1: '#EEF2FF', bg2: '#99F6E4',
    hairStyle: 'hoodie', eyes: 'sparkle', mouth: 'grin', prop: 'headset',
  },
  'gap-border': {
    skin: '#FFE5D3', hair: '#9A3412', outfit: '#EA580C', bg1: '#FFF7ED', bg2: '#FEF08A',
    hairStyle: 'fluffy', eyes: 'glasses', mouth: 'o', prop: 'lightning',
  },
  'scroll-walker': {
    skin: '#FFE7D8', hair: '#115E59', outfit: '#0D9488', bg1: '#F0FDFA', bg2: '#D9F99D',
    hairStyle: 'bob', eyes: 'happy', mouth: 'smile', accessory: 'pearl-clip', blushBoost: true, prop: 'coffee',
  },
  'nostalgia-fan': {
    skin: '#FFE8D8', hair: '#78350F', outfit: '#D97706', bg1: '#FFFBEB', bg2: '#FBCFE8',
    hairStyle: 'half-up', eyes: 'kawaii-sparkle', mouth: 'smile', accessory: 'hairpin', blushBoost: true, prop: 'retro-cam',
  },
  'zen-observer': {
    skin: '#FFE6D6', hair: '#334155', outfit: '#475569', bg1: '#F8FAFC', bg2: '#BAE6FD',
    hairStyle: 'sidepart', eyes: 'chill', mouth: 'calm', prop: 'clock',
  },
  'healthy-fossil': {
    skin: '#FFE9DA', hair: '#166534', outfit: '#15803D', bg1: '#F0FDF4', bg2: '#FEF08A',
    hairStyle: 'fluffy', eyes: 'happy', mouth: 'smile', blushBoost: true, prop: 'leaf',
  },
  // Limited 8 Secret Types
  'hard-abyss': {
    skin: '#F9E1CE', hair: '#2E1065', outfit: '#7C3AED', bg1: '#1E1136', bg2: '#C084FC',
    hairStyle: 'hoodie', eyes: 'laser', mouth: 'smirk', prop: 'abyss',
  },
  'hard-midnight': {
    skin: '#FDE4D2', hair: '#311B5C', outfit: '#9333EA', bg1: '#24143D', bg2: '#FDE68A',
    hairStyle: 'cat', eyes: 'kawaii-sparkle', mouth: 'cat', accessory: 'ribbon', blushBoost: true, prop: 'scissors',
  },
  'hard-normie': {
    skin: '#FFE8D8', hair: '#3730A3', outfit: '#6366F1', bg1: '#EEF2FF', bg2: '#A5F3FC',
    hairStyle: 'bob', eyes: 'happy', mouth: 'o', accessory: 'pearl-clip', blushBoost: true, prop: 'halo',
  },
  'surv-monster': {
    skin: '#FFE3CC', hair: '#881337', outfit: '#D61F6E', bg1: '#2A0F1D', bg2: '#FDE68A',
    hairStyle: 'spiky', eyes: 'star', mouth: 'grin', prop: 'flame-crown',
  },
  'surv-runner': {
    skin: '#FFE4CF', hair: '#9F1239', outfit: '#E11D48', bg1: '#FFF1F2', bg2: '#6EE7B7',
    hairStyle: 'half-up', eyes: 'star', mouth: 'grin', accessory: 'hairpin', blushBoost: true, prop: 'wings',
  },
  'surv-instant': {
    skin: '#FFE7D6', hair: '#BE123C', outfit: '#F43F5E', bg1: '#FFF1F2', bg2: '#FDE68A',
    hairStyle: 'twin-bun', eyes: 'kawaii-sparkle', mouth: 'o', accessory: 'ribbon', blushBoost: true, prop: 'rocket',
  },
  'daily-prophet': {
    skin: '#FFE8D8', hair: '#0C4A6E', outfit: '#0284C7', bg1: '#E0F2FE', bg2: '#FDE68A',
    hairStyle: 'long-wave', eyes: 'star', mouth: 'smile', accessory: 'pearl-clip', blushBoost: true, prop: 'calendar-star',
  },
  'speed-sonic': {
    skin: '#FFE5D2', hair: '#064E3B', outfit: '#059669', bg1: '#ECFDF5', bg2: '#FDE68A',
    hairStyle: 'spiky', eyes: 'visor', mouth: 'grin', prop: 'stopwatch',
  },
};

function applyStyleOverride(
  base: CharacterVisualSpec,
  styleMode: AvatarStyleMode,
  archetypeId: string
): CharacterVisualSpec {
  if (styleMode === 'auto') return base;
  if (styleMode === 'cute') {
    const cuteHairs: HairStyle[] = ['long-wave', 'twin-bun', 'half-up', 'bob'];
    const idx = archetypeId.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0) % cuteHairs.length;
    const isAlreadyCuteHair =
      base.hairStyle === 'long-wave' ||
      base.hairStyle === 'twin-bun' ||
      base.hairStyle === 'half-up' ||
      base.hairStyle === 'bob' ||
      base.hairStyle === 'cat';
    const nextEyes: EyeStyle =
      base.eyes === 'visor' || base.eyes === 'shades' || base.eyes === 'laser' || base.eyes === 'chill'
        ? 'kawaii-sparkle'
        : base.eyes === 'sparkle'
          ? 'kawaii-sparkle'
          : base.eyes;
    const nextMouth =
      base.mouth === 'smirk' || base.mouth === 'calm' ? 'smile' : base.mouth;
    return {
      ...base,
      hairStyle: isAlreadyCuteHair ? base.hairStyle : cuteHairs[idx],
      eyes: nextEyes,
      mouth: nextMouth,
      accessory: base.accessory && base.accessory !== 'none' ? base.accessory : idx % 2 === 0 ? 'ribbon' : 'hairpin',
      blushBoost: true,
    };
  }
  // styleMode === 'cool'
  const coolHairs: HairStyle[] = ['spiky', 'sidepart', 'hoodie', 'fluffy'];
  const idx = archetypeId.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0) % coolHairs.length;
  const isAlreadyCoolHair =
    base.hairStyle === 'spiky' ||
    base.hairStyle === 'sidepart' ||
    base.hairStyle === 'hoodie' ||
    base.hairStyle === 'fluffy';
  const nextEyes: EyeStyle =
    base.eyes === 'kawaii-sparkle' || base.eyes === 'happy'
      ? idx % 2 === 0
        ? 'shades'
        : 'visor'
      : base.eyes;
  const nextMouth = base.mouth === 'smile' || base.mouth === 'cat' ? 'smirk' : base.mouth;
  return {
    ...base,
    hairStyle: isAlreadyCoolHair ? base.hairStyle : coolHairs[idx],
    eyes: nextEyes,
    mouth: nextMouth,
    accessory: 'none',
    blushBoost: false,
  };
}

function renderHairBack(style: HairStyle, color: string, accent: string): string {
  switch (style) {
    case 'long-wave':
      return `
        <path d="M54 98 C38 134 40 186 58 214 Q74 202 88 212 L152 212 Q166 202 182 214 C200 186 202 134 186 98 Z" fill="${color}" stroke="#121A18" stroke-width="5" stroke-linejoin="round"/>
      `;
    case 'half-up':
      return `
        <path d="M56 102 C44 134 48 178 66 202 L174 202 C192 178 196 134 184 102 Z" fill="${color}" stroke="#121A18" stroke-width="5" stroke-linejoin="round"/>
        <circle cx="120" cy="48" r="19" fill="${color}" stroke="#121A18" stroke-width="4.5"/>
      `;
    case 'bob':
      return `<path d="M56 104 C46 132 52 168 74 180 L166 180 C188 168 194 132 184 104 Z" fill="${color}" stroke="#121A18" stroke-width="5" stroke-linejoin="round"/>`;
    case 'twin-bun':
      return `
        <circle cx="68" cy="60" r="23" fill="${color}" stroke="#121A18" stroke-width="5"/>
        <circle cx="172" cy="60" r="23" fill="${color}" stroke="#121A18" stroke-width="5"/>
        <path d="M62 108 C54 132 58 162 74 174 L166 174 C182 162 186 132 178 108 Z" fill="${color}" stroke="#121A18" stroke-width="4.5" stroke-linejoin="round"/>
        <circle cx="68" cy="60" r="8" fill="${accent}" fill-opacity="0.35"/>
        <circle cx="172" cy="60" r="8" fill="${accent}" fill-opacity="0.35"/>
      `;
    case 'cat':
      return `
        <polygon points="62,92 52,44 94,68" fill="${color}" stroke="#121A18" stroke-width="5" stroke-linejoin="round"/>
        <polygon points="64,84 59,56 85,71" fill="#FF9BC9"/>
        <polygon points="178,92 188,44 146,68" fill="${color}" stroke="#121A18" stroke-width="5" stroke-linejoin="round"/>
        <polygon points="176,84 181,56 155,71" fill="#FF9BC9"/>
        <path d="M58 108 C52 136 56 168 74 180 L166 180 C184 168 188 136 182 108 Z" fill="${color}" stroke="#121A18" stroke-width="4.5" stroke-linejoin="round"/>
      `;
    case 'hoodie':
      return `<path d="M52 126 C52 60 188 60 188 126 L194 218 L46 218 Z" fill="${color}" stroke="#121A18" stroke-width="5.5" stroke-linejoin="round"/>`;
    default:
      return '';
  }
}

function renderHairFront(style: HairStyle, color: string): string {
  const gloss = `<path d="M84 74 Q102 64 118 68" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="4.5" stroke-linecap="round"/><path d="M134 69 Q148 66 158 75" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="3.8" stroke-linecap="round"/>`;
  switch (style) {
    case 'spiky':
      return `<path d="M62 110 C60 66 90 50 120 50 C150 50 180 66 178 110 C168 92 156 88 144 96 L138 78 L118 98 L106 76 L88 96 C78 90 68 94 62 110 Z" fill="${color}" stroke="#121A18" stroke-width="5" stroke-linejoin="round"/>${gloss}`;
    case 'fluffy':
      return `<path d="M62 112 C58 70 86 50 120 50 C154 50 182 70 178 112 C164 98 150 100 138 92 C126 102 110 102 98 92 C86 100 72 98 62 112 Z" fill="${color}" stroke="#121A18" stroke-width="5" stroke-linejoin="round"/>${gloss}`;
    case 'sidepart':
      return `<path d="M62 110 C60 66 88 50 122 50 C154 50 180 66 178 110 C164 88 138 78 102 88 C86 92 72 100 62 110 Z" fill="${color}" stroke="#121A18" stroke-width="5" stroke-linejoin="round"/>${gloss}`;
    case 'hoodie':
      return `<path d="M68 102 C74 74 102 64 120 64 C138 64 166 74 172 102 C156 88 134 86 120 92 C104 86 84 88 68 102 Z" fill="#1E1B4B" stroke="#121A18" stroke-width="4.5" stroke-linejoin="round"/>`;
    case 'long-wave':
    case 'half-up':
    case 'twin-bun':
    case 'bob':
      return `
        <path d="M62 114 C60 64 90 50 120 50 C150 50 180 64 178 114 C166 94 152 88 138 96 L130 82 L120 98 L108 82 L98 96 C84 88 72 94 62 114 Z" fill="${color}" stroke="#121A18" stroke-width="5" stroke-linejoin="round"/>
        <path d="M64 106 Q58 134 68 154" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/>
        <path d="M176 106 Q182 134 172 154" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/>
        ${gloss}
      `;
    default:
      return `<path d="M62 112 C62 66 90 52 120 52 C150 52 178 66 178 112 C164 92 146 86 132 94 L120 80 L108 94 C94 86 76 92 62 112 Z" fill="${color}" stroke="#121A18" stroke-width="5" stroke-linejoin="round"/>${gloss}`;
  }
}

function renderAccessory(acc: AccessoryStyle | undefined, primary: string, accent: string, hairStyle: HairStyle): string {
  if (!acc || acc === 'none') return '';
  if (acc === 'ribbon') {
    if (hairStyle === 'twin-bun') {
      return `
        <g transform="translate(82,66) rotate(-20)">
          <polygon points="0,0 -11,-7 -11,7" fill="#FF3B8D" stroke="#121A18" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="0,0 11,-7 11,7" fill="#FF3B8D" stroke="#121A18" stroke-width="2.6" stroke-linejoin="round"/>
          <circle cx="0" cy="0" r="3.6" fill="#FFE600" stroke="#121A18" stroke-width="2"/>
        </g>
        <g transform="translate(158,66) rotate(20)">
          <polygon points="0,0 -11,-7 -11,7" fill="#FF3B8D" stroke="#121A18" stroke-width="2.6" stroke-linejoin="round"/>
          <polygon points="0,0 11,-7 11,7" fill="#FF3B8D" stroke="#121A18" stroke-width="2.6" stroke-linejoin="round"/>
          <circle cx="0" cy="0" r="3.6" fill="#FFE600" stroke="#121A18" stroke-width="2"/>
        </g>
      `;
    }
    return `
      <g transform="translate(120,56)">
        <polygon points="0,0 -16,-9 -14,9" fill="#FF3B8D" stroke="#121A18" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="0,0 16,-9 14,9" fill="#FF3B8D" stroke="#121A18" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="0" cy="0" r="4.5" fill="${accent}" stroke="#121A18" stroke-width="2.4"/>
      </g>
    `;
  }
  if (acc === 'hairpin') {
    return `
      <g transform="translate(80,88) rotate(-26)">
        <rect x="-12" y="-3.5" width="24" height="7" rx="3.5" fill="${accent}" stroke="#121A18" stroke-width="2.5"/>
        <rect x="-12" y="5" width="20" height="5.5" rx="2.8" fill="${primary}" stroke="#121A18" stroke-width="2.2"/>
      </g>
    `;
  }
  // pearl-clip
  return `
    <g transform="translate(158,86) rotate(24)">
      <circle cx="-8" cy="0" r="4.5" fill="#FFFFFF" stroke="#121A18" stroke-width="2.2"/>
      <circle cx="0" cy="0" r="4.8" fill="#FFF7D6" stroke="#121A18" stroke-width="2.2"/>
      <circle cx="8" cy="0" r="4.5" fill="#FFFFFF" stroke="#121A18" stroke-width="2.2"/>
    </g>
  `;
}

function renderEyes(eyes: EyeStyle, accent: string, primary: string): string {
  switch (eyes) {
    case 'visor':
      return `<rect x="74" y="108" width="92" height="26" rx="13" fill="#121A18" stroke="#121A18" stroke-width="4"/><line x1="86" y1="121" x2="154" y2="121" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>`;
    case 'shades':
      return `<rect x="74" y="108" width="40" height="24" rx="7" fill="#121A18" stroke="#121A18" stroke-width="3.5"/><rect x="126" y="108" width="40" height="24" rx="7" fill="#121A18" stroke="#121A18" stroke-width="3.5"/><line x1="114" y1="118" x2="126" y2="118" stroke="#121A18" stroke-width="4"/><line x1="82" y1="114" x2="94" y2="124" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/><line x1="134" y1="114" x2="146" y2="124" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>`;
    case 'glasses':
      return `<circle cx="96" cy="121" r="15" fill="rgba(255,255,255,0.55)" stroke="#121A18" stroke-width="4"/><circle cx="144" cy="121" r="15" fill="rgba(255,255,255,0.55)" stroke="#121A18" stroke-width="4"/><line x1="111" y1="121" x2="129" y2="121" stroke="#121A18" stroke-width="4"/><circle cx="96" cy="121" r="5.5" fill="#121A18"/><circle cx="144" cy="121" r="5.5" fill="#121A18"/><circle cx="98" cy="119" r="2" fill="#FFFFFF"/><circle cx="146" cy="119" r="2" fill="#FFFFFF"/>`;
    case 'kawaii-sparkle':
      return `
        <path d="M83 114 Q96 106 108 114" fill="none" stroke="#121A18" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M132 114 Q144 106 157 114" fill="none" stroke="#121A18" stroke-width="3.4" stroke-linecap="round"/>
        <ellipse cx="96" cy="121" rx="9.5" ry="11" fill="#121A18"/>
        <ellipse cx="144" cy="121" rx="9.5" ry="11" fill="#121A18"/>
        <ellipse cx="96" cy="125" rx="6" ry="4" fill="${primary}" fill-opacity="0.65"/>
        <ellipse cx="144" cy="125" rx="6" ry="4" fill="${primary}" fill-opacity="0.65"/>
        <circle cx="99.5" cy="116.5" r="3.6" fill="#FFFFFF"/>
        <circle cx="147.5" cy="116.5" r="3.6" fill="#FFFFFF"/>
        <circle cx="92.5" cy="124.5" r="1.8" fill="#FFFFFF"/>
        <circle cx="140.5" cy="124.5" r="1.8" fill="#FFFFFF"/>
      `;
    case 'star':
      return `
        <path d="M84 113 Q96 106 108 113" fill="none" stroke="#121A18" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M132 113 Q144 106 156 113" fill="none" stroke="#121A18" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="96" cy="121" r="10.5" fill="#121A18"/>
        <circle cx="144" cy="121" r="10.5" fill="#121A18"/>
        <polygon points="96,113 98.5,118.5 104,121 98.5,123.5 96,129 93.5,123.5 88,121 93.5,118.5" fill="${accent}"/>
        <polygon points="144,113 146.5,118.5 152,121 146.5,123.5 144,129 141.5,123.5 136,121 141.5,118.5" fill="${accent}"/>
        <circle cx="100" cy="116" r="2.2" fill="#FFFFFF"/>
        <circle cx="148" cy="116" r="2.2" fill="#FFFFFF"/>
      `;
    case 'sleepy':
      return `<circle cx="96" cy="123" r="8" fill="#121A18"/><circle cx="144" cy="123" r="8" fill="#121A18"/><rect x="84" y="112" width="24" height="9" fill="#FCE5D6"/><rect x="132" y="112" width="24" height="9" fill="#FCE5D6"/><line x1="84" y1="121" x2="108" y2="121" stroke="#121A18" stroke-width="4" stroke-linecap="round"/><line x1="132" y1="121" x2="156" y2="121" stroke="#121A18" stroke-width="4" stroke-linecap="round"/><circle cx="98" cy="125" r="2" fill="#FFFFFF"/><circle cx="146" cy="125" r="2" fill="#FFFFFF"/>`;
    case 'happy':
      return `<path d="M84 123 Q96 110 108 123" fill="none" stroke="#121A18" stroke-width="5" stroke-linecap="round"/><path d="M132 123 Q144 110 156 123" fill="none" stroke="#121A18" stroke-width="5" stroke-linecap="round"/>`;
    case 'chill':
      return `<line x1="84" y1="121" x2="106" y2="121" stroke="#121A18" stroke-width="4.5" stroke-linecap="round"/><line x1="134" y1="121" x2="156" y2="121" stroke="#121A18" stroke-width="4.5" stroke-linecap="round"/>`;
    case 'laser':
      return `<polygon points="84,114 108,120 84,126" fill="#121A18"/><polygon points="156,114 132,120 156,126" fill="#121A18"/><circle cx="98" cy="120" r="3" fill="${accent}"/><circle cx="142" cy="120" r="3" fill="${accent}"/>`;
    default:
      return `<circle cx="96" cy="120" r="9" fill="#121A18"/><circle cx="144" cy="120" r="9" fill="#121A18"/><circle cx="99" cy="117" r="3.2" fill="#FFFFFF"/><circle cx="147" cy="117" r="3.2" fill="#FFFFFF"/>`;
  }
}

function renderMouth(mouth: CharacterVisualSpec['mouth']): string {
  switch (mouth) {
    case 'grin':
      return `<path d="M104 142 Q120 158 136 142 Z" fill="#FFFFFF" stroke="#121A18" stroke-width="4" stroke-linejoin="round"/>`;
    case 'smirk':
      return `<path d="M108 146 Q124 148 134 139" fill="none" stroke="#121A18" stroke-width="4.5" stroke-linecap="round"/>`;
    case 'cat':
      return `<path d="M107 143 Q113 150 120 144 Q127 150 133 143" fill="none" stroke="#121A18" stroke-width="4" stroke-linecap="round"/>`;
    case 'o':
      return `<ellipse cx="120" cy="146" rx="7" ry="9" fill="#FF3B8D" stroke="#121A18" stroke-width="4"/>`;
    case 'calm':
      return `<line x1="110" y1="146" x2="130" y2="146" stroke="#121A18" stroke-width="4" stroke-linecap="round"/>`;
    default:
      return `<path d="M107 142 Q120 154 133 142" fill="none" stroke="#121A18" stroke-width="4.4" stroke-linecap="round"/>`;
  }
}

function renderProp(prop: CharacterVisualSpec['prop'], primary: string, accent: string): string {
  switch (prop) {
    case 'crown':
    case 'flame-crown':
      return `<polygon points="86,52 94,24 110,40 120,18 130,40 146,24 154,52" fill="${accent}" stroke="#121A18" stroke-width="4.5" stroke-linejoin="round"/>`;
    case 'halo':
      return `<ellipse cx="120" cy="34" rx="34" ry="9" fill="none" stroke="#FDE68A" stroke-width="6"/><ellipse cx="120" cy="34" rx="34" ry="9" fill="none" stroke="#121A18" stroke-width="2"/>`;
    case 'bubble-metsu':
      return `<rect x="158" y="24" width="60" height="44" rx="14" fill="#FFFFFF" stroke="#121A18" stroke-width="4"/><text x="188" y="54" text-anchor="middle" font-size="24" font-weight="900" fill="${primary}" font-family="sans-serif">滅</text>`;
    case 'fast-forward':
      return `<rect x="156" y="26" width="64" height="36" rx="12" fill="#121A18" stroke="#121A18" stroke-width="3"/><text x="188" y="51" text-anchor="middle" font-size="18" font-weight="900" fill="${accent}" font-family="monospace">2.0x▶</text>`;
    case 'lightstick':
      return `<g transform="translate(178,128) rotate(14)"><rect x="-7" y="16" width="14" height="34" rx="6" fill="#FFFFFF" stroke="#121A18" stroke-width="4"/><circle cx="0" cy="0" r="18" fill="${accent}" stroke="#121A18" stroke-width="4"/><polygon points="0,-10 3,-3 10,0 3,3 0,10 -3,3 -10,0 -3,-3" fill="#FFFFFF"/></g>`;
    case 'donut':
      return `<g transform="translate(184,54)"><circle cx="0" cy="0" r="22" fill="#F59E0B" stroke="#121A18" stroke-width="4"/><circle cx="0" cy="0" r="16" fill="#FF3B8D"/><circle cx="0" cy="0" r="7" fill="#FFFFFF" stroke="#121A18" stroke-width="3.5"/></g>`;
    case 'gamepad':
      return `<g transform="translate(182,52)"><rect x="-26" y="-15" width="52" height="30" rx="14" fill="#121A18" stroke="#FFFFFF" stroke-width="3"/><line x1="-16" y1="0" x2="-6" y2="0" stroke="${accent}" stroke-width="3.5"/><line x1="-11" y1="-5" x2="-11" y2="5" stroke="${accent}" stroke-width="3.5"/><circle cx="10" cy="-3" r="3" fill="#FF3B8D"/><circle cx="16" cy="3" r="3" fill="#4ADEAA"/></g>`;
    case 'radar':
      return `<g transform="translate(186,48)"><circle cx="0" cy="0" r="22" fill="#121A18" stroke="#121A18" stroke-width="3"/><circle cx="0" cy="0" r="14" fill="none" stroke="${accent}" stroke-width="2.5"/><line x1="0" y1="0" x2="12" y2="-10" stroke="${accent}" stroke-width="3.5" stroke-linecap="round"/></g>`;
    case 'phone':
      return `<g transform="translate(186,52) rotate(10)"><rect x="-15" y="-24" width="30" height="48" rx="7" fill="#121A18" stroke="#121A18" stroke-width="3"/><rect x="-10" y="-17" width="20" height="32" rx="3" fill="${accent}"/><polygon points="-3,-6 7,0 -3,6" fill="#121A18"/></g>`;
    case 'heart':
      return `<path d="M188 64 C188 64 164 48 164 34 C164 25 172 20 180 24 C184 26 186 29 188 32 C190 29 192 26 196 24 C204 20 212 25 212 34 C212 48 188 64 188 64 Z" fill="#FF3B8D" stroke="#121A18" stroke-width="4" stroke-linejoin="round"/>`;
    case 'mirror':
      return `<g transform="translate(186,50)"><circle cx="0" cy="0" r="20" fill="#FCE7F3" stroke="#121A18" stroke-width="4"/><circle cx="0" cy="0" r="13" fill="#E0F2FE" stroke="#121A18" stroke-width="2.5"/><line x1="-6" y1="-6" x2="4" y2="4" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/></g>`;
    case 'headset':
      return `<path d="M56 120 C56 58 184 58 184 120" fill="none" stroke="#121A18" stroke-width="8" stroke-linecap="round"/><rect x="44" y="106" width="18" height="32" rx="8" fill="${accent}" stroke="#121A18" stroke-width="4"/><rect x="178" y="106" width="18" height="32" rx="8" fill="${accent}" stroke="#121A18" stroke-width="4"/>`;
    case 'lightning':
      return `<polygon points="190,22 170,52 184,52 176,78 206,44 190,44" fill="${accent}" stroke="#121A18" stroke-width="4" stroke-linejoin="round"/>`;
    case 'coffee':
      return `<g transform="translate(184,56)"><rect x="-16" y="-14" width="28" height="30" rx="6" fill="#FFFFFF" stroke="#121A18" stroke-width="4"/><path d="M12 -8 C22 -8 22 10 12 10" fill="none" stroke="#121A18" stroke-width="4"/><rect x="-12" y="-4" width="20" height="12" fill="#92400E"/></g>`;
    case 'retro-cam':
      return `<g transform="translate(184,52)"><rect x="-24" y="-14" width="48" height="30" rx="7" fill="#10B981" stroke="#121A18" stroke-width="4"/><circle cx="2" cy="1" r="9" fill="#121A18"/><circle cx="2" cy="1" r="4" fill="#FFFFFF"/><rect x="-18" y="-9" width="10" height="6" rx="2" fill="#FDE68A"/></g>`;
    case 'clock':
      return `<g transform="translate(186,48)"><circle cx="0" cy="0" r="20" fill="#FFFFFF" stroke="#121A18" stroke-width="4"/><line x1="0" y1="0" x2="0" y2="-11" stroke="#121A18" stroke-width="3.5" stroke-linecap="round"/><line x1="0" y1="0" x2="9" y2="4" stroke="${primary}" stroke-width="3.5" stroke-linecap="round"/></g>`;
    case 'leaf':
      return `<path d="M120 54 C120 28 148 22 156 38 C142 54 128 54 120 54 Z" fill="#4ADEAA" stroke="#121A18" stroke-width="4" stroke-linejoin="round"/><path d="M120 54 C120 32 94 26 88 40 C100 54 112 54 120 54 Z" fill="#22C55E" stroke="#121A18" stroke-width="4" stroke-linejoin="round"/>`;
    case 'abyss':
      return `<g transform="translate(186,46)"><circle cx="0" cy="0" r="22" fill="#121A18" stroke="${accent}" stroke-width="4"/><text x="0" y="7" text-anchor="middle" font-size="20" font-weight="900" fill="${accent}" font-family="sans-serif">裏</text></g>`;
    case 'scissors':
      return `<g transform="translate(186,48)"><rect x="-24" y="-16" width="48" height="32" rx="10" fill="#121A18" stroke="${accent}" stroke-width="3.5"/><text x="0" y="6" text-anchor="middle" font-size="16" font-weight="900" fill="${accent}" font-family="monospace">3AM</text></g>`;
    case 'wings':
      return `<path d="M164 46 C180 22 214 24 218 42 C202 48 190 56 172 60 Z" fill="${accent}" stroke="#121A18" stroke-width="4" stroke-linejoin="round"/>`;
    case 'rocket':
      return `<g transform="translate(186,48) rotate(32)"><path d="M0,-24 C12,-10 12,10 8,18 L-8,18 C-12,10 -12,-10 0,-24 Z" fill="#FFFFFF" stroke="#121A18" stroke-width="4"/><circle cx="0" cy="-4" r="5" fill="${primary}"/><polygon points="-6,18 6,18 0,30" fill="${accent}"/></g>`;
    case 'calendar-star':
      return `<g transform="translate(184,48)"><rect x="-22" y="-18" width="44" height="38" rx="8" fill="#FFFFFF" stroke="#121A18" stroke-width="4"/><rect x="-22" y="-18" width="44" height="12" rx="4" fill="${primary}" stroke="#121A18" stroke-width="3"/><text x="0" y="13" text-anchor="middle" font-size="18" font-weight="900" fill="#121A18" font-family="monospace">10</text></g>`;
    case 'stopwatch':
      return `<g transform="translate(184,50)"><circle cx="0" cy="4" r="20" fill="${accent}" stroke="#121A18" stroke-width="4"/><rect x="-6" y="-22" width="12" height="7" rx="2" fill="#121A18"/><text x="0" y="10" text-anchor="middle" font-size="13" font-weight="900" fill="#121A18" font-family="monospace">0.1s</text></g>`;
  }
}

/**
 * 全24タイプ専用のポップ・オリジナルキャラクターSVG文字列を生成
 * - 標準（auto）／キュート（cute）／クール（cool）のテイスト切替にも対応！
 */
export function buildArchetypeSvgString(
  archetype: GenZArchetype,
  styleMode: AvatarStyleMode = 'auto'
): string {
  const baseSpec = SPECS[archetype.id] ?? SPECS['slang-pro'];
  const spec = applyStyleOverride(baseSpec, styleMode, archetype.id);
  const uid = `${archetype.code.toLowerCase()}-${styleMode}`;
  const isDarkBg = spec.bg1.startsWith('#1') || spec.bg1.startsWith('#2');
  const sparkColor = isDarkBg ? spec.bg2 : archetype.primaryColor;
  const blushOpacity = spec.blushBoost ? '0.68' : '0.42';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <defs>
    <linearGradient id="bg-${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${spec.bg1}"/>
      <stop offset="100%" stop-color="${spec.bg2}"/>
    </linearGradient>
    <clipPath id="clip-${uid}">
      <rect x="6" y="6" width="228" height="228" rx="34"/>
    </clipPath>
  </defs>
  <rect x="6" y="6" width="228" height="228" rx="34" fill="url(#bg-${uid})" stroke="#121A18" stroke-width="7"/>
  <g clip-path="url(#clip-${uid})">
    <circle cx="42" cy="42" r="28" fill="${sparkColor}" fill-opacity="0.16"/>
    <circle cx="206" cy="204" r="38" fill="${archetype.accentColor}" fill-opacity="0.22"/>
    <path d="M26 78 L31 66 L36 78 L48 83 L36 88 L31 100 L26 88 L14 83 Z" fill="${sparkColor}" fill-opacity="0.55"/>
    ${spec.blushBoost ? `<path d="M204 106 L207 98 L210 106 L218 109 L210 112 L207 120 L204 112 L196 109 Z" fill="#FFFFFF" fill-opacity="0.8"/>` : ''}
    ${renderHairBack(spec.hairStyle, spec.hair, archetype.accentColor)}
    <path d="M52 240 C56 186 84 168 120 168 C156 168 184 186 188 240 Z" fill="${spec.outfit}" stroke="#121A18" stroke-width="5.5"/>
    <path d="M98 172 L120 194 L142 172" fill="none" stroke="${archetype.accentColor}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="108" y="152" width="24" height="26" rx="10" fill="${spec.skin}" stroke="#121A18" stroke-width="4.5"/>
    <circle cx="64" cy="124" r="11" fill="${spec.skin}" stroke="#121A18" stroke-width="4.5"/>
    <circle cx="176" cy="124" r="11" fill="${spec.skin}" stroke="#121A18" stroke-width="4.5"/>
    <rect x="68" y="68" width="104" height="98" rx="46" fill="${spec.skin}" stroke="#121A18" stroke-width="5"/>
    <ellipse cx="86" cy="136" rx="10" ry="5.5" fill="#FF77B7" fill-opacity="${blushOpacity}"/>
    <ellipse cx="154" cy="136" rx="10" ry="5.5" fill="#FF77B7" fill-opacity="${blushOpacity}"/>
    ${spec.blushBoost ? `<circle cx="83" cy="134.5" r="1.5" fill="#FFFFFF" fill-opacity="0.75"/><circle cx="157" cy="134.5" r="1.5" fill="#FFFFFF" fill-opacity="0.75"/>` : ''}
    ${renderHairFront(spec.hairStyle, spec.hair)}
    ${renderAccessory(spec.accessory, archetype.primaryColor, archetype.accentColor, spec.hairStyle)}
    ${renderEyes(spec.eyes, archetype.accentColor, archetype.primaryColor)}
    ${renderMouth(spec.mouth)}
    ${renderProp(spec.prop, archetype.primaryColor, archetype.accentColor)}
    <rect x="16" y="196" width="76" height="26" rx="10" fill="#121A18"/>
    <text x="54" y="214" text-anchor="middle" font-size="13" font-weight="900" fill="${archetype.accentColor}" font-family="monospace">${archetype.code}</text>
  </g>
</svg>`;
}

export function buildArchetypeSvgDataUrl(
  archetype: GenZArchetype,
  styleMode: AvatarStyleMode = 'auto'
): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildArchetypeSvgString(archetype, styleMode))}`;
}
