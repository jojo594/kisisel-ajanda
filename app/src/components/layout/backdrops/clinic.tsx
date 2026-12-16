import { Scene } from "./shared";

const BLUE = "#45abee";

/** Beyin yarımküresi; diğeri aynalanır */
function Hemisphere() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d="M-6-150C-70-160-124-110-130-40-136 30-110 110-60 136-36 148-10 140-6 120Z" strokeWidth="3" fill={BLUE} fillOpacity="0.07" />
      <path d="M-8-118c-30-8-34 22-58 12s-30 18-16 30-24 24-32 10M-8-70c-26-4-30 24-52 20M-8-24c-30-10-30 26-58 16s-40 14-48 2M-8 22c-24-4-28 24-54 18s-34 20-44 8M-8 70c-22-6-24 22-46 18s-22 18-30 12M-60-140c-4 18 10 20 2 36M-118 0c14 6 16-10 30-4M-60 130c0-16 14-14 12-30" strokeWidth="2" strokeOpacity="0.75" />
    </g>
  );
}

/** Beyin taraması, hasta monitörü ızgarası ve EKG çizgisi */
export function Clinic() {
  return (
    <Scene align="xMidYMid">
      <defs>
        <pattern id="ecg-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" stroke={BLUE} strokeOpacity="0.07" />
        </pattern>
        <radialGradient id="scan-glow">
          <stop offset="0%" stopColor={BLUE} stopOpacity="0.35" />
          <stop offset="100%" stopColor={BLUE} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ecg-fade" x1="0" x2="1440" y1="0" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={BLUE} stopOpacity="0" />
          <stop offset="25%" stopColor={BLUE} />
          <stop offset="100%" stopColor={BLUE} stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <rect width="1440" height="900" fill="url(#ecg-grid)" />
      <circle cx="1170" cy="300" r="320" fill="url(#scan-glow)" />
      <g transform="translate(1170 300)" stroke={BLUE}>
        <path d="M0-196C110-196 168-124 168-24 168 60 130 130 84 168V230M0-196C-110-196-168-124-168-24-168 60-130 130-84 168V230" strokeOpacity="0.5" strokeWidth="2" />
        <Hemisphere />
        <g transform="scale(-1 1)">
          <Hemisphere />
        </g>
        <path d="M-230-30h40M190-30h40M-210-60v60M210-60v60" strokeOpacity="0.5" />
      </g>
      <path
        d="M0 800H240l16-14 16 14h40l12 16 22-120 26 170 18-66h50l20-22 24 22H860l16-14 16 14h40l12 16 22-120 26 170 18-66h50l20-22 24 22h336"
        stroke="url(#ecg-fade)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <g fill={BLUE} fillOpacity="0.6">
        {Array.from({ length: 8 }, (_, i) => (
          <circle key={i} cx="80" cy={170 + i * 28} r={i === 2 ? 5 : 2.5} />
        ))}
      </g>
    </Scene>
  );
}
