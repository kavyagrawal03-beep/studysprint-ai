import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import defaultPortrait from '../../src/assets/images/welcome_orbit_portrait_1797665290969.jpg';
import defaultDeskTile from '../../src/assets/images/orbit_tile_desk_1797665312520.jpg';
import defaultLightTile from '../../src/assets/images/orbit_tile_light_1797665313095.jpg';

export interface OrbitNavItem {
  id: string;
  label: string;
}

export interface OrbitPanelCard {
  angle: number;
  arc: number;
  y: number;
  height: number;
  kind: 'card' | 'tile' | 'glass' | 'drk';
  accentClass?: 'ic-g' | 'ic-p' | 'ic-o' | 'ic-b' | 'ic-k' | 'ic-t';
  title?: string;
  caption?: string;
  tileKey?: 'desk' | 'light';
  withBackdrop?: boolean;
}

export interface OrbitHeroProps {
  brand?: string;
  titleLine1?: string;
  titleLine2?: string;
  /** Use "\\n" for the line break. */
  subtitle?: string;
  primaryCta?: string;
  secondaryCta?: string;
  appLabel?: string;
  navItems?: OrbitNavItem[];
  activeNav?: string;
  onNavSelect?: (id: string) => void;
  onBrandClick?: () => void;
  onPrimaryClick?: () => void;
  onSecondaryClick?: () => void;
  onAppClick?: () => void;
  primaryDisabled?: boolean;
  showGoogleIcon?: boolean;
  heroImage?: string;
  deskTileImage?: string;
  lightTileImage?: string;
  leftCardTitle?: string;
  leftCardBody?: string;
  rightCardTitle?: string;
  rightCardBody?: string;
  rightCardMonograms?: string[];
  trustedText?: string;
  trustedMonograms?: string[];
  calmText?: string;
  badgeText?: string;
  panels?: OrbitPanelCard[];
  /** Seconds for one full turn of the card ring. */
  ringSeconds?: number;
  reducedMotion?: boolean;
  className?: string;
}

const DEFAULT_PANELS: OrbitPanelCard[] = [
  { angle: -18.1, arc: 33.5, y: -34.3, height: 84.2, kind: 'card', accentClass: 'ic-g', title: 'Focus', caption: 'Deep work, real progress.', withBackdrop: true },
  { angle: -4.9, arc: 29.2, y: 102, height: 74.5, kind: 'card', accentClass: 'ic-p', title: 'AI Tutor', caption: 'Understand every step.' },
  { angle: 47.3, arc: 38.9, y: 43.6, height: 74.1, kind: 'card', accentClass: 'ic-o', title: 'Planner', caption: 'Turn goals into blocks.' },
  { angle: -41.5, arc: 29.6, y: 86.4, height: 89.7, kind: 'tile', tileKey: 'desk' },
  { angle: 44.3, arc: 29, y: 157.6, height: 75.6, kind: 'tile', tileKey: 'light' },
  { angle: -103.8, arc: 24, y: -30, height: 92, kind: 'card', accentClass: 'ic-b', title: 'Notes', caption: 'Write & sketch ideas.' },
  { angle: 112.6, arc: 20.8, y: -22, height: 90, kind: 'drk' },
  { angle: -105.2, arc: 21, y: 90.9, height: 73, kind: 'tile', tileKey: 'light' },
  { angle: -127.3, arc: 16, y: 72.5, height: 78, kind: 'glass' },
  { angle: 115.5, arc: 25, y: 120, height: 70, kind: 'card', accentClass: 'ic-k', title: 'Tests', caption: 'Measure honestly.' },
  { angle: 150, arc: 22, y: -30, height: 92, kind: 'card', accentClass: 'ic-t', title: 'Revise', caption: 'Retain longer.' },
  { angle: 178, arc: 26, y: 70, height: 84, kind: 'tile', tileKey: 'desk' },
  { angle: -150, arc: 22, y: -25, height: 100, kind: 'glass' },
  { angle: -175, arc: 18, y: 150, height: 50, kind: 'glass' },
];

const DEFAULT_NAV: OrbitNavItem[] = [
  { id: 'product', label: 'Product' },
  { id: 'features', label: 'AI Tutor' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'tools', label: 'Tools' },
];

const ICON_SVG: Record<string, string> = {
  Focus:
    '<svg viewBox="0 0 14 14" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"/><circle cx="7" cy="7" r="1.4" fill="#fff" stroke="none"/></svg>',
  'AI Tutor':
    '<svg viewBox="0 0 14 14" fill="none" stroke="#fff" stroke-width="1.35" stroke-linejoin="round"><path d="M7 1.8c-2.6 0-4.6 1.7-4.6 3.8 0 1.1.5 2 1.4 2.7l-.4 2 2-1c.5.1 1.1.2 1.6.2 2.6 0 4.6-1.7 4.6-3.9S9.6 1.8 7 1.8z"/></svg>',
  Planner:
    '<svg viewBox="0 0 14 14" fill="none" stroke="#fff" stroke-width="1.35" stroke-linecap="round"><rect x="2.2" y="3" width="9.6" height="8.6" rx="1.8"/><path d="M2.2 5.8h9.6M4.8 1.8v2.2M9.2 1.8v2.2"/></svg>',
  Notes:
    '<svg viewBox="0 0 14 14" fill="none" stroke="#fff" stroke-width="1.35" stroke-linecap="round"><path d="M3 2.5h8v9H3z"/><path d="M5 5.2h4M5 7.4h4M5 9.6h2.4"/></svg>',
  Tests:
    '<svg viewBox="0 0 14 14" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 7.2l2.4 2.4 5.2-5.2"/></svg>',
  Revise:
    '<svg viewBox="0 0 14 14" fill="none" stroke="#fff" stroke-width="1.35" stroke-linecap="round"><path d="M11 6.8A4 4 0 1 1 9.6 3.8"/><path d="M9.6 1.8v2.2h2.2"/></svg>',
  Goals:
    '<svg viewBox="0 0 14 14" fill="none" stroke="#fff" stroke-width="1.35" stroke-linecap="round"><path d="M2.5 11.2h9M4.2 11.2V7.2M7 11.2V4.5M9.8 11.2V6.2"/></svg>',
};

const FALLBACK_ICON =
  '<svg viewBox="0 0 14 14"><path d="M7 1.8C4.1 1.8 2 3.5 2 5.7c0 1.2.6 2.2 1.6 2.9l-.4 1.9 2-1c.6.1 1.2.2 1.8.2 2.9 0 5-1.7 5-4s-2.1-3.9-5-3.9z" fill="#fff"/></svg>';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Fixed 1440×981 stage scaled to container width for desktop/tablet editorial composition.
const CSS = `
:where(.oh *){box-sizing:border-box;margin:0;padding:0}
.oh{position:relative;width:100%;height:calc(981px * var(--oh-s,1));overflow:hidden;background:#fbfaf7}
.oh .oh-stage{position:absolute;left:0;top:0;width:1440px;height:981px;transform:scale(var(--oh-s,1));transform-origin:0 0;font-family:"Inter",system-ui,-apple-system,sans-serif;color:#111;-webkit-font-smoothing:antialiased;line-height:normal;letter-spacing:normal;text-align:left;font-weight:400}
.oh button{font:inherit;color:inherit;background:none;border:0;cursor:pointer}
.oh button:focus-visible{outline:2px solid #141414;outline-offset:2px}
.oh .abs{position:absolute}

/* nav */
.oh .logo{left:84px;top:30px;font-size:21.5px;font-weight:600;letter-spacing:-.035em;line-height:28px;display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
.oh .logo sup{font-size:10px;font-weight:500;vertical-align:top;position:relative;top:-5px;margin-left:-5px;line-height:1}
.oh .menu{left:50%;transform:translateX(-50%);top:26px;height:38px;border-radius:19px;background:rgba(251,250,247,.94);box-shadow:inset 0 0 0 1px #ebe9e4,0 1px 2px rgba(0,0,0,.03);display:flex;align-items:center;padding:0 5px;gap:2px}
.oh .menu button{height:30px;padding:0 16px;border-radius:15px;display:inline-flex;align-items:center;justify-content:center;font-size:13.4px;font-weight:500;color:#2b2a28;letter-spacing:-.01em;transition:background .22s,color .22s;white-space:nowrap}
.oh .menu button:hover{background:#f1efea;color:#111}
.oh .menu button.on{background:#fff;color:#111;box-shadow:0 1px 2px rgba(0,0,0,.06),0 4px 10px -4px rgba(0,0,0,.08)}
.oh .app{right:84px;top:26px;min-width:136px;height:38px;padding:0 16px;border-radius:19px;background:#151515;color:#fff;display:inline-flex;align-items:center;justify-content:center;gap:7px;font-size:13.4px;font-weight:500;letter-spacing:-.01em;white-space:nowrap;transition:background .22s,transform .22s}
.oh .app:hover{background:#262626}
.oh .app svg,.oh .btn svg{width:12px;height:12px;transition:transform .3s cubic-bezier(.3,1.4,.5,1)}
.oh .app:hover svg{transform:translate(2px,-2px)}

/* headline */
.oh .h1{left:0;right:0;top:128px;text-align:center;font-family:"Newsreader",Georgia,serif;color:#121212}
.oh .h1 .l1{display:block;font-weight:500;font-size:100px;line-height:89px;font-variation-settings:'opsz' 72;letter-spacing:-.052em;word-spacing:.05em}
.oh .h1 .l2{display:block;font-style:italic;font-weight:400;font-size:97px;line-height:90px;font-variation-settings:'opsz' 72;letter-spacing:-.048em;word-spacing:.05em}
.oh .sub{left:0;right:0;top:322px;text-align:center;font-size:16.4px;line-height:22.5px;color:#787773;letter-spacing:-.01em}
.oh .cta-row{left:0;right:0;top:391px;display:flex;align-items:center;justify-content:center;gap:14px}
.oh .btn{height:48px;padding:0 22px;border-radius:24px;display:inline-flex;align-items:center;justify-content:center;gap:9px;font-size:15px;font-weight:500;letter-spacing:-.015em;white-space:nowrap;transition:transform .22s,box-shadow .22s,background .22s}
.oh .btn:disabled{opacity:.55;cursor:not-allowed}
.oh .go{background:#141414;color:#fff;box-shadow:0 10px 24px -12px rgba(0,0,0,.5)}
.oh .go:hover:not(:disabled){background:#242424;transform:translateY(-1px)}
.oh .go:hover:not(:disabled) svg{transform:translateX(3px)}
.oh .watch{background:#fdfcfa;color:#161616;box-shadow:inset 0 0 0 1px #e7e5e0,0 6px 18px -12px rgba(0,0,0,.18)}
.oh .watch:hover{background:#f7f5f0;transform:translateY(-1px)}
.oh .watch i{width:21px;height:21px;border-radius:50%;background:#141414;display:grid;place-items:center}
.oh .watch i svg{width:8px;height:8px;margin-left:1.5px}

/* centre: portrait inside curved cylindrical glass ring */
.oh .scene{left:0;top:0;width:1440px;height:981px;perspective:1980px;perspective-origin:907px 747px;pointer-events:none}
.oh .world{position:absolute;inset:0;transform-style:preserve-3d}
.oh .man-wrap{position:absolute;left:368px;top:454px;width:704px;height:528px;pointer-events:none;transform:translateZ(0);-webkit-mask-image:radial-gradient(ellipse 68% 78% at 50% 56%, #000 58%, transparent 96%);mask-image:radial-gradient(ellipse 68% 78% at 50% 56%, #000 58%, transparent 96%)}
.oh .man{width:100%;height:100%;object-fit:cover;object-position:50% 24%;filter:contrast(1.02) saturate(.68)}
.oh .man-fallback{width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 50% 42%, #eceae4 0%, #fbfaf7 72%)}
.oh .ringwrap{position:absolute;left:729px;top:689px;width:0;height:0;transform-style:preserve-3d}
.oh .orb{position:absolute;left:0;top:0;transform-style:preserve-3d;transform:rotateX(15.7deg) rotateZ(-2.8deg)}
.oh .spin,.oh .pnl{position:absolute;left:0;top:0;transform-style:preserve-3d}
.oh .path{position:absolute;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(30,30,30,.15);clip-path:inset(0 0 50% 0)}
.oh .st{position:absolute;overflow:hidden;transition:opacity .5s}
.oh .pn{position:absolute;left:0;top:0;border-radius:14px;overflow:hidden}
.oh .pn.glass{background:linear-gradient(100deg,#efefed,#f8f8f7 42%,#e3e3e1);box-shadow:inset 0 0 0 1px #fff,inset 0 -14px 24px rgba(0,0,0,.04)}
.oh .pn.tile{background:#d7d4cd center/cover no-repeat;box-shadow:inset 0 0 0 2px rgba(255,255,255,.6)}
.oh .pn.drk{background:linear-gradient(90deg,#2c2c2c,#8d8d8d 65%,#d9d9d7)}
.oh .pn .ct{position:absolute;inset:0;transition:opacity .35s}
.oh .bk .pn .ct{opacity:0}
.oh .bk .pn,.oh .bk .pn.tile,.oh .bk .pn.drk{background:#ebebe9!important;box-shadow:none}
.oh .pn i{position:absolute;left:20px;top:50%;width:27px;height:27px;margin-top:-13.5px;border-radius:8px;display:grid;place-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.55)}
.oh .pn i svg{width:13px;height:13px}
.oh .pn b{position:absolute;left:58px;font-size:19px;font-weight:500;letter-spacing:-.025em;color:#191919;line-height:20px;white-space:nowrap}
.oh .pn small{position:absolute;left:58px;font-size:10.4px;color:#6f6e6b;letter-spacing:-.005em;white-space:nowrap}
.oh .ic-g{background:linear-gradient(150deg,#2b2b2b,#141414)}
.oh .ic-p{background:linear-gradient(150deg,#4f4c46,#262421)}
.oh .ic-o{background:linear-gradient(150deg,#706a60,#444038)}
.oh .ic-b{background:linear-gradient(150deg,#4b5563,#1f2937)}
.oh .ic-k{background:linear-gradient(150deg,#645a55,#36302d)}
.oh .ic-t{background:linear-gradient(150deg,#4b5c58,#232f2c)}
.oh .lines{left:0;top:0;width:1440px;height:981px;pointer-events:none;overflow:visible}
.oh .lines path{fill:none;stroke:#cfcdc8;stroke-width:1.1}
.oh .lines .pulse{stroke:#7d7b76;stroke-width:1.4;stroke-linecap:round;stroke-dasharray:26 600;animation:oh-pulse 5.5s cubic-bezier(.45,0,.3,1) 2.6s infinite both}
.oh .lines .pulse.r{animation-delay:4.4s}

/* floating cards */
.oh .card{position:absolute;border-radius:24px;background:#fdfdfc;box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 0 0 1px rgba(0,0,0,.04),0 22px 40px -22px rgba(40,35,25,.28)}
.oh .cardL{left:108px;top:264px;width:204px;height:198px;transform:rotate(-6deg)}
.oh .cardR{left:1132px;top:366px;width:196px;height:186px;transform:rotate(8deg);border-radius:22px}
.oh .cardL .wave{position:absolute;left:28px;top:28px;width:34px;height:34px;border-radius:50%;background:#f0efec;display:flex;align-items:center;justify-content:center;gap:2.4px}
.oh .wave b{width:2px;border-radius:2px;background:#151515;animation:oh-eq 1.2s ease-in-out infinite}
.oh .wave b:nth-child(1){height:5px;animation-delay:-.2s}.oh .wave b:nth-child(2){height:11px;animation-delay:-.5s}.oh .wave b:nth-child(3){height:16px;animation-delay:-.1s}.oh .wave b:nth-child(4){height:11px;animation-delay:-.7s}.oh .wave b:nth-child(5){height:5px;animation-delay:-.35s}
.oh .card h4{position:absolute;font-size:17px;line-height:20.5px;font-weight:500;letter-spacing:-.025em;color:#151515;white-space:pre-line}
.oh .card p{position:absolute;font-size:13px;line-height:17.5px;color:#787773;letter-spacing:-.01em;white-space:pre-line}
.oh .cardL h4{left:28px;top:82px}.oh .cardL p{left:28px;top:130px}
.oh .cardR h4{left:26px;top:79px}.oh .cardR p{left:26px;top:127px}
.oh .stack{position:absolute;left:26px;top:25px;display:flex}
.oh .stack i{width:30px;height:30px;border-radius:50%;background:#efede8;color:#1c1b19;display:grid;place-items:center;font-style:normal;font-size:10px;font-weight:600;letter-spacing:.02em;box-shadow:0 0 0 2px #fdfdfc;margin-right:-8px}
.oh .stack i.dark{background:#191919;color:#fbfaf7}
.oh .stack i.plus{background:#fff;font-size:16px;font-weight:300;color:#222;box-shadow:0 4px 12px -4px rgba(0,0,0,.18),0 0 0 2px #fdfdfc}

/* badge */
.oh .badge{left:1265px;top:162px;width:90px;height:90px}
.oh .badge .orb-spin{width:90px;height:90px;animation:oh-spin 22s linear infinite}
.oh .badge text{font-family:"Inter",sans-serif;font-size:8.4px;font-weight:600;letter-spacing:.18em;fill:#232323}
.oh .badge .star{position:absolute;left:30.5px;top:30.5px;width:29px;height:29px}

/* corners */
.oh .tl-line{left:84px;top:731px;width:29px;height:2px;background:#d9d7d2;border-radius:1px}
.oh .trusted{left:84px;top:747px;font-size:15px;line-height:20.5px;color:#787773;letter-spacing:-.01em;white-space:pre-line}
.oh .avs{left:84px;top:804px;display:flex}
.oh .avs i{width:32px;height:32px;border-radius:50%;background:#e7e4de;color:#1c1b19;display:grid;place-items:center;font-style:normal;font-size:10.5px;font-weight:600;box-shadow:0 0 0 2.5px #fbfaf7;margin-right:-8px}
.oh .avs i.dark{background:#181818;color:#fbfaf7}
.oh .avs i.plus{background:#fff;font-size:18px;font-weight:300;color:#1d1d1d;box-shadow:0 6px 16px -6px rgba(0,0,0,.22),0 0 0 2.5px #fbfaf7}
.oh .br-star{left:1271px;top:771px;width:22px;height:24px}
.oh .br-line{left:1224px;top:814px;width:28px;height:2px;background:#d9d7d2;border-radius:1px}
.oh .calm{left:1270px;top:810px;font-size:15.8px;line-height:19.5px;color:#787773;letter-spacing:-.01em;white-space:pre-line}

/* motion */
@keyframes oh-rise{from{opacity:0;translate:0 18px;filter:blur(10px)}to{opacity:1;translate:0 0;filter:blur(0)}}
@keyframes oh-drop{from{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:none}}
@keyframes oh-head{from{opacity:0;transform:translateY(56px) scale(.96);filter:blur(12px)}to{opacity:1;transform:none;filter:none}}
@keyframes oh-popL{from{opacity:0;transform:rotate(-14deg) translate(-26px,18px) scale(.88);filter:blur(8px)}to{opacity:1;transform:rotate(-6deg);filter:none}}
@keyframes oh-popR{from{opacity:0;transform:rotate(16deg) translate(26px,18px) scale(.88);filter:blur(8px)}to{opacity:1;transform:rotate(8deg);filter:none}}
@keyframes oh-floatA{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -9px;rotate:-1.2deg}}
@keyframes oh-floatB{0%,100%{translate:0 0;rotate:0deg}50%{translate:0 -8px;rotate:1.4deg}}
@keyframes oh-draw{from{stroke-dashoffset:var(--len)}to{stroke-dashoffset:0}}
@keyframes oh-pulse{0%{stroke-dashoffset:26;opacity:0}8%{opacity:1}55%{opacity:1}70%,100%{stroke-dashoffset:-330;opacity:0}}
@keyframes oh-spin{to{transform:rotate(360deg)}}
@keyframes oh-twinkle{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(.78) rotate(45deg)}}
@keyframes oh-eq{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}
@keyframes oh-pop{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
@keyframes oh-ringin{from{transform:translateY(56px) scale(.75)}to{transform:none}}
@keyframes oh-facein{from{opacity:0}to{opacity:1}}

.oh .in-nav{animation:oh-drop .7s cubic-bezier(.2,.8,.2,1) .08s both}
.oh .h1 .l1{animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) .2s both}
.oh .h1 .l2{animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) .34s both}
.oh .sub{animation:oh-rise .85s cubic-bezier(.2,.8,.2,1) .48s both}
.oh .cta-row{animation:oh-rise .8s cubic-bezier(.2,.8,.2,1) .62s both}
.oh .man-wrap{animation:oh-head 1.25s cubic-bezier(.2,.8,.2,1) .35s both}
.oh .ringwrap{animation:oh-ringin 1.45s cubic-bezier(.2,.8,.2,1) .55s both}
.oh .st,.oh .path{animation:oh-facein 1s ease .75s both}
.oh .cardL{animation:oh-popL .95s cubic-bezier(.2,1.2,.35,1) .85s both}
.oh .cardR{animation:oh-popR .95s cubic-bezier(.2,1.2,.35,1) .98s both}
.oh .cardL .float{animation:oh-floatA 6s ease-in-out 2s infinite}
.oh .cardR .float{animation:oh-floatB 6.8s ease-in-out 2.4s infinite}
.oh .float{position:absolute;inset:0;border-radius:inherit}
.oh .lines .base{stroke-dasharray:var(--len);animation:oh-draw 1.1s cubic-bezier(.5,0,.2,1) 1.2s both}
.oh .badge{animation:oh-pop .8s cubic-bezier(.2,1.3,.4,1) .85s both}
.oh .badge .star,.oh .br-star{animation:oh-twinkle 4s ease-in-out 1.8s infinite}
.oh .corner{animation:oh-rise .9s cubic-bezier(.2,.8,.2,1) 1s both}
.oh .avs i{animation:oh-pop .55s cubic-bezier(.2,1.4,.4,1) both}
.oh .avs i:nth-child(1){animation-delay:1.1s}.oh .avs i:nth-child(2){animation-delay:1.18s}.oh .avs i:nth-child(3){animation-delay:1.26s}.oh .avs i:nth-child(4){animation-delay:1.34s}.oh .avs i:nth-child(5){animation-delay:1.42s}

.oh.still *,.oh.still *::before{animation:none!important}
.oh.still .lines .pulse{display:none}
`;

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export function OrbitHero({
  brand = 'StudySprint',
  titleLine1 = 'Make every minute',
  titleLine2 = 'move you forward.',
  subtitle = 'StudySprint brings your subjects, AI tutor, planner, notes,\nand tests together — all in one focused space.',
  primaryCta = 'Start learning',
  secondaryCta = 'Explore features',
  appLabel = 'Open App',
  navItems = DEFAULT_NAV,
  activeNav,
  onNavSelect,
  onBrandClick,
  onPrimaryClick,
  onSecondaryClick,
  onAppClick,
  primaryDisabled = false,
  showGoogleIcon = false,
  heroImage,
  deskTileImage,
  lightTileImage,
  leftCardTitle = 'Turn study\ninto progress.',
  leftCardBody = 'Plan, understand and\nrevise with calm.',
  rightCardTitle = 'Subjects, notes\n& tests united.',
  rightCardBody = 'Local-first storage\nin your browser.',
  rightCardMonograms = ['M', 'P', 'C'],
  trustedText = 'Built for focused students\nClasses 6–12 & beyond.',
  trustedMonograms = ['AI', 'N', 'P', 'T'],
  calmText = 'Less chaos.\nMore clarity.',
  badgeText = 'A MORE FOCUSED YOU • EVERY DAY —',
  panels = DEFAULT_PANELS,
  ringSeconds = 46,
  reducedMotion = false,
  className,
}: OrbitHeroProps) {
  const root = useRef<HTMLElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const portraitSrc = heroImage || defaultPortrait;
  const deskSrc = deskTileImage || defaultDeskTile;
  const lightSrc = lightTileImage || defaultLightTile;

  useEffect(() => {
    setPortraitFailed(false);
  }, [portraitSrc]);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const updateScale = () => {
      const width = el.getBoundingClientRect().width || window.innerWidth || 1440;
      el.style.setProperty('--oh-s', String(width / 1440));
    };
    updateScale();
    const ro = new ResizeObserver(([entry]) => {
      el.style.setProperty('--oh-s', String(entry.contentRect.width / 1440));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const rootEl = root.current;
    const spin = spinRef.current;
    if (!rootEl || !spin || !spin.parentNode) return;

    const prefersStill =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
          /[?&]still/.test(window.location.search)));

    if (prefersStill) {
      rootEl.classList.add('still');
    } else {
      rootEl.classList.remove('still');
    }

    const R = 339;
    const MAXSTEP = 3.4;
    const SPEED = 360 / Math.max(8, ringSeconds);

    spin.innerHTML = '';
    spin.parentNode.querySelector('.path')?.remove();
    const path = document.createElement('div');
    path.className = 'path';
    path.style.cssText = `width:${2 * (R + 3)}px;height:${2 * (R + 3)}px;left:${-(R + 3)}px;top:${-(R + 3)}px;transform:translateY(-52px) rotateX(90deg)`;
    spin.parentNode.insertBefore(path, spin);

    const buildPanelInner = (panel: OrbitPanelCard, widthCss: string, height: number) => {
      if (panel.kind === 'card') {
        const title = escapeHtml(panel.title || '');
        const caption = escapeHtml(panel.caption || '');
        const icon = ICON_SVG[panel.title || ''] || FALLBACK_ICON;
        const backdropStyle = panel.withBackdrop
          ? `background:linear-gradient(90deg,rgba(251,251,250,.96) 38%,rgba(251,251,250,.28)),url(${lightSrc}) center/cover;`
          : '';
        return `<div class="pn glass" style="width:${widthCss}px;height:${height}px;${backdropStyle}"><div class="ct"><i class="${panel.accentClass || 'ic-g'}">${icon}</i><b style="top:${height / 2 - 21}px">${title}</b><small style="top:${height / 2 + 4}px">${caption}</small></div></div>`;
      }
      if (panel.kind === 'tile') {
        const src = panel.tileKey === 'light' ? lightSrc : deskSrc;
        const pos = panel.tileKey === 'light' ? '70% 80%' : '50% 45%';
        return `<div class="pn tile" style="width:${widthCss}px;height:${height}px;background-image:url(${src});background-position:${pos}"></div>`;
      }
      return `<div class="pn ${panel.kind}" style="width:${widthCss}px;height:${height}px"></div>`;
    };

    const renderedPanels = panels.map((panel) => {
      const n = Math.ceil(panel.arc / MAXSTEP);
      const d = panel.arc / n;
      const rad = Math.PI / 180;
      const W = R * panel.arc * rad;
      const slice = W / n;
      const chord = 2 * R * Math.sin((d * rad) / 2) + 1.2;
      const el = document.createElement('div');
      el.className = 'pnl';

      let html = '';
      for (let i = 0; i < n; i++) {
        const a = panel.angle - panel.arc / 2 + d * (i + 0.5);
        html += `<div class="st" style="width:${chord.toFixed(2)}px;height:${panel.height}px;left:${(-chord / 2).toFixed(2)}px;top:${panel.y - panel.height / 2}px;transform:rotateY(${a.toFixed(3)}deg) translateZ(${(R * Math.cos((d * rad) / 2)).toFixed(2)}px)"><div style="position:absolute;top:0;left:${(-(i * slice) - (chord - slice) / 2).toFixed(2)}px">${buildPanelInner(panel, W.toFixed(1), panel.height)}</div></div>`;
      }
      el.innerHTML = html;
      spin.appendChild(el);
      return { el, phi: panel.angle, back: null as boolean | null };
    });

    const place = (a: number) => {
      spin.style.transform = `rotateY(${a.toFixed(2)}deg)`;
      renderedPanels.forEach((p) => {
        const isBack = Math.cos(((p.phi + a) * Math.PI) / 180) < 0.02;
        if (isBack !== p.back) {
          p.back = isBack;
          p.el.classList.toggle('bk', isBack);
        }
      });
    };

    place(0);
    if (prefersStill) {
      return () => path.remove();
    }

    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      place(((now - t0) / 1000) * SPEED);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      path.remove();
    };
  }, [deskSrc, lightSrc, panels, reducedMotion, ringSeconds]);

  const subtitleLines = subtitle.split('\n');
  const currentActiveNav = activeNav ?? navItems[0]?.id;

  return (
    <section ref={root} className={'oh' + (className ? ' ' + className : '')} aria-label={`${brand} introduction`}>
      <style>{CSS}</style>
      <div className="oh-stage">
        <button type="button" className="abs logo in-nav" onClick={onBrandClick}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" stroke="#141414" strokeWidth="1.4" />
            <ellipse
              cx="12"
              cy="12"
              rx="9.5"
              ry="3.8"
              stroke="#141414"
              strokeWidth="1.2"
              strokeOpacity="0.6"
              transform="rotate(-28 12 12)"
            />
            <circle cx="12" cy="12" r="2.2" fill="#141414" />
          </svg>
          <span>{brand}</span>
          <sup>°</sup>
        </button>

        <nav className="abs menu in-nav" aria-label="Welcome navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={currentActiveNav === item.id ? 'on' : undefined}
              onClick={() => onNavSelect?.(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button type="button" className="abs app in-nav" onClick={onAppClick ?? onPrimaryClick}>
          <span>{appLabel}</span>
          <Arrow d="M3 9L9 3M4 3h5v5" />
        </button>

        <h1 className="abs h1">
          <span className="l1">{titleLine1}</span>
          <span className="l2">{titleLine2}</span>
        </h1>

        <p className="abs sub">
          {subtitleLines.map((line, idx) => (
            <span key={idx}>
              {idx > 0 && <br />}
              {line}
            </span>
          ))}
        </p>

        <div className="abs cta-row">
          <button type="button" className="btn go" disabled={primaryDisabled} onClick={onPrimaryClick}>
            {showGoogleIcon && (
              <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: 16, height: 16, flexShrink: 0 }}>
                <path fill="#fff" d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.27-.96 2.34-2.05 3.06v2.54h3.31c1.94-1.78 3.06-4.4 3.06-7.52 0-.6-.05-1.19-.15-1.81z" opacity=".95" />
                <path fill="#fff" d="M12.17 22c2.77 0 5.1-.92 6.8-2.49l-3.31-2.54c-.92.62-2.1.99-3.49.99-2.68 0-4.96-1.81-5.77-4.24H2.98v2.62A10.22 10.22 0 0 0 12.17 22z" opacity=".82" />
                <path fill="#fff" d="M6.4 13.72a6.12 6.12 0 0 1 0-3.9V7.2H2.98a10.22 10.22 0 0 0 0 9.14l3.42-2.62z" opacity=".7" />
                <path fill="#fff" d="M12.17 5.98c1.51 0 2.86.52 3.93 1.54l2.94-2.94C17.26 2.92 14.94 2 12.17 2A10.22 10.22 0 0 0 2.98 7.2L6.4 9.82c.81-2.43 3.09-3.84 5.77-3.84z" opacity=".88" />
              </svg>
            )}
            <span>{primaryCta}</span>
            <Arrow d="M3 9L9 3M4 3h5v5" />
          </button>
          <button type="button" className="btn watch" onClick={onSecondaryClick}>
            <i>
              <svg viewBox="0 0 16 16" fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ width: 10, height: 10, marginLeft: 0 }}>
                <path d="M8 3.2v9.6M4.2 9l3.8 3.8L11.8 9" />
              </svg>
            </i>
            <span>{secondaryCta}</span>
          </button>
        </div>

        <svg className="abs lines" viewBox="0 0 1440 981" aria-hidden="true">
          <path className="base" style={{ '--len': '240' } as CSSProperties} d="M219 446C219 520 262 598 420 612" />
          <path className="base" style={{ '--len': '230' } as CSSProperties} d="M1216 548C1214 604 1176 646 1016 662" />
          <path className="pulse" d="M219 446C219 520 262 598 420 612" />
          <path className="pulse r" d="M1216 548C1214 604 1176 646 1016 662" />
        </svg>

        <div className="abs scene" aria-hidden="true">
          <div className="world">
            <div className="man-wrap">
              {portraitFailed ? (
                <div className="man-fallback" />
              ) : (
                <img
                  className="man"
                  src={portraitSrc}
                  alt=""
                  onError={() => setPortraitFailed(true)}
                />
              )}
            </div>
            <div className="ringwrap">
              <div className="orb">
                <div className="spin" ref={spinRef} />
              </div>
            </div>
          </div>
        </div>

        <div className="card cardL">
          <div className="float" style={{ position: 'absolute', inset: 0 }}>
            <span className="wave" aria-hidden="true">
              <b />
              <b />
              <b />
              <b />
              <b />
            </span>
            <h4>{leftCardTitle}</h4>
            <p>{leftCardBody}</p>
          </div>
        </div>

        <div className="card cardR">
          <div className="float" style={{ position: 'absolute', inset: 0 }}>
            <span className="stack" aria-hidden="true">
              {rightCardMonograms.map((m, idx) => (
                <i key={idx} className={idx === 1 ? 'dark' : undefined}>
                  {m}
                </i>
              ))}
              <i className="plus">+</i>
            </span>
            <h4>{rightCardTitle}</h4>
            <p>{rightCardBody}</p>
          </div>
        </div>

        <div className="abs badge" aria-hidden="true">
          <svg className="orb-spin" viewBox="0 0 90 90">
            <defs>
              <path id="oh-circ" d="M45 45m-36 0a36 36 0 1 1 72 0a36 36 0 1 1 -72 0" />
            </defs>
            <text>
              <textPath href="#oh-circ" startOffset="0" textLength="222">
                {badgeText}
              </textPath>
            </text>
          </svg>
          <svg className="star" viewBox="-15 -15 30 30">
            <path d="M0-15C1-4 3-1.6 13 0C3 1.6 1 4 0 15C-1 4-3 1.6-13 0C-3-1.6-1-4 0-15Z" fill="#141414" />
          </svg>
        </div>

        <span className="abs tl-line corner" aria-hidden="true" />
        <p className="abs trusted corner">{trustedText}</p>
        <div className="abs avs" aria-hidden="true">
          {trustedMonograms.map((m, idx) => (
            <i key={idx} className={idx % 2 === 1 ? 'dark' : undefined}>
              {m}
            </i>
          ))}
          <i className="plus">+</i>
        </div>

        <svg className="abs br-star" viewBox="-11 -12 22 24" aria-hidden="true">
          <path d="M0-12C.8-3.2 2.4-1.2 10 0C2.4 1.2.8 3.2 0 12C-.8 3.2-2.4 1.2-10 0C-2.4-1.2-.8-3.2 0-12Z" fill="#141414" />
        </svg>
        <span className="abs br-line corner" aria-hidden="true" />
        <p className="abs calm corner">{calmText}</p>
      </div>
    </section>
  );
}

export default OrbitHero;
