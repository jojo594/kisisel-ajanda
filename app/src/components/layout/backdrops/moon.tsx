import { Scene } from "./shared";

/** Kum tepeleri, kaya kemeri, pembe ay ve krom küreler */
export function Moon() {
  return (
    <Scene>
      <defs>
        <radialGradient id="moon-ball" cx="40%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#ffe9f5" />
          <stop offset="100%" stopColor="#f0a9cf" />
        </radialGradient>
        <radialGradient id="moon-glow">
          <stop offset="0%" stopColor="#ffc4e2" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffc4e2" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dune-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a08c84" />
          <stop offset="100%" stopColor="#6b5852" />
        </linearGradient>
        <linearGradient id="dune-near" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d9a9a6" />
          <stop offset="50%" stopColor="#8d7068" />
          <stop offset="100%" stopColor="#463731" />
        </linearGradient>
        <linearGradient id="rock" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7a5c50" />
          <stop offset="100%" stopColor="#2f2220" />
        </linearGradient>
        <linearGradient id="chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f2edef" />
          <stop offset="42%" stopColor="#8f868b" />
          <stop offset="52%" stopColor="#2e282b" />
          <stop offset="100%" stopColor="#c9b3b0" />
        </linearGradient>
      </defs>
      <path d="M700 0c60 40 130 30 190 62s110 20 170 52 120 14 180 50 90 70 200 86V0Z" fill="url(#rock)" />
      <path d="M0 600C200 560 320 610 520 570S880 470 1080 500s240-60 360-90V900H0Z" fill="url(#dune-far)" />
      <path d="M40 600l50-110 40-20 36 40 34-14 60 104ZM980 520l70-90 60 24 50-34 70 100Z" fill="url(#rock)" />
      <circle cx="1130" cy="600" r="300" fill="url(#moon-glow)" />
      <circle cx="1130" cy="600" r="135" fill="url(#moon-ball)" />
      <path d="M0 720C180 660 380 690 600 720s380-30 540-36 220 10 300 0V900H0Z" fill="url(#dune-near)" />
      <path d="M0 800c260-60 420 10 700-10s460-50 740 0V900H0Z" fill="#3a2d29" fillOpacity="0.75" />
      <g fill="url(#chrome)">
        <circle cx="290" cy="540" r="34" />
        <circle cx="290" cy="606" r="34" />
        <rect x="256" y="640" width="68" height="54" rx="4" />
        <circle cx="70" cy="800" r="54" />
      </g>
      <circle cx="850" cy="772" r="22" fill="url(#moon-ball)" />
      <g stroke="#77805a" strokeWidth="3" strokeLinecap="round">
        <path d="M1260 840c-10-50-30-80-50-100M1264 840c0-60-6-100-16-140M1270 840c6-60 20-100 40-140M1276 840c14-40 40-70 70-90M1282 840c20-24 50-40 90-44" />
        <path d="M480 850c-4-40-14-60-26-80M486 850c2-44 10-70 22-96M492 850c10-30 26-46 46-58" />
      </g>
      <g fill="#f6e6e6">
        <ellipse cx="454" cy="764" rx="6" ry="10" />
        <ellipse cx="509" cy="748" rx="6" ry="10" />
        <ellipse cx="540" cy="786" rx="6" ry="10" />
      </g>
    </Scene>
  );
}
