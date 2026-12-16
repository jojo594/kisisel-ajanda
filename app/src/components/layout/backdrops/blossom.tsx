import { cn } from "@/lib/utils";
import { DRIFT, Scene } from "./shared";

type Palette = { petal: string; deep: string; wood: string };

function Flower({ x, y, s, p }: { x: number; y: number; s: number; p: Palette }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${(x * 7 + y * 3) % 72})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} transform={`rotate(${a})`} d="M0 0C-15-9-13-28-4-31L0-27 4-31C13-28 15-9 0 0Z" fill={p.petal} stroke={p.deep} strokeOpacity="0.45" />
      ))}
      <circle r="5" fill={p.deep} />
      <g fill="#fff6dc">
        <circle cy="-9" r="1.6" />
        <circle cx="8" cy="-3" r="1.6" />
        <circle cx="5" cy="7" r="1.6" />
        <circle cx="-5" cy="7" r="1.6" />
        <circle cx="-8" cy="-3" r="1.6" />
      </g>
    </g>
  );
}

const FLOWERS: [x: number, y: number, s: number][] = [
  [30, 60, 1.3], [80, 110, 1.1], [60, 20, 1], [130, 60, 1.4], [170, 118, 1.1], [200, 50, 1], [235, 96, 1.3], [270, 40, 1.1],
  [300, 88, 0.9], [340, 60, 1.2], [385, 92, 0.9], [420, 62, 1], [465, 88, 0.8], [110, 170, 1.2], [150, 215, 1], [180, 262, 1.1],
  [214, 300, 0.8], [40, 160, 1.2], [60, 230, 1], [84, 290, 0.9], [20, 280, 1.1], [250, 150, 0.9], [300, 178, 0.8],
];

/** Sol üstten sarkan çiçekli dal; aynalanarak sağda da kullanılır */
function Branch({ p, transform }: { p: Palette; transform?: string }) {
  return (
    <g transform={transform}>
      <g stroke={p.wood} strokeLinecap="round">
        <path d="M-20 130C60 120 120 90 200 84S360 90 480 80" strokeWidth="9" />
        <path d="M70 116c40 40 80 90 146 190M30 124c10 60 30 110 60 170M180 86c40 30 80 60 124 90M240 84c20-30 30-40 36-48" strokeWidth="4.5" />
      </g>
      {FLOWERS.map(([x, y, s]) => (
        <Flower key={`${x}-${y}`} x={x} y={y} s={s} p={p} />
      ))}
    </g>
  );
}

const PETALS = [
  "top-[22%] left-[38%] w-5",
  "top-[40%] left-[22%] w-6 [animation-delay:-2s]",
  "top-[58%] left-[30%] w-4 [animation-delay:-5s]",
  "top-[30%] right-[30%] w-6 [animation-delay:-7s]",
  "top-[64%] right-[26%] w-5 [animation-delay:-3s]",
  "top-[12%] right-[42%] w-4 [animation-delay:-6s]",
  "top-[76%] left-[14%] w-6 [animation-delay:-4s]",
];

function Petals({ color }: { color: string }) {
  return PETALS.map((pos) => (
    <svg key={pos} viewBox="0 0 24 24" className={cn(DRIFT, pos)}>
      <path d="M3 20C0 8 10 1 21 3c1 10-6 19-18 17Z" fill={color} />
    </svg>
  ));
}

const FUJI: Palette = { petal: "#fbc4cd", deep: "#d9748c", wood: "#7a4b45" };
const SAKURA: Palette = { petal: "#f48ba6", deep: "#c23a62", wood: "#4c353c" };

/** Minimalist: Fuji dağı, torii kapısı ve tek kiraz dalı */
export function Fuji() {
  return (
    <>
      <Scene>
        <defs>
          <linearGradient id="fuji-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c9a3b4" />
            <stop offset="100%" stopColor="#f3d3d8" />
          </linearGradient>
        </defs>
        <g transform="translate(-390 0)">
          <path d="M360 790C520 740 590 640 660 560q20-18 40-12 20-8 42 12c70 84 150 180 320 230Z" fill="url(#fuji-body)" />
          <path d="M660 560q20-18 40-12 20-8 42 12l56 66-26-8-14 26-24-30-18 44-22-46-26 34-10-26-34 20Z" fill="#fffaf8" />
        </g>
        <path d="M0 790C160 730 300 740 460 780s420-30 600-10 260-40 380-20V900H0Z" fill="#e3b9c8" fillOpacity="0.7" />
        <path d="M0 820H1440V900H0Z" fill="#f7cdd5" />
        <path d="M120 846H420M560 862H900M980 842H1300" stroke="#fff" strokeOpacity="0.8" strokeWidth="3" strokeLinecap="round" />
        <g fill="#c4566c">
          <path d="M1010 596q150 26 300 0l8 24q-158 26-316 0Z" fill="#6d4650" />
          <path d="M1030 626H1290V644H1030ZM1040 684H1280V700H1040ZM1070 640h24l-6 200h-28ZM1226 640h24l10 200h-28ZM1148 644h24v40h-24Z" />
        </g>
        <Branch p={FUJI} />
      </Scene>
      <Petals color="#f3a3b3" />
    </>
  );
}

/** Pagoda çatısı; uçları yukarı kıvrık */
function Roof({ y, w }: { y: number; w: number }) {
  return <path d={`M${-w} ${y}q${w * 0.5} -6 ${w * 0.62} -46h${w * 0.76}q${w * 0.12} 40 ${w * 0.62} 46l6 -12q4 24 -14 26H${-w + 8}q-18 -2 -14 -26Z`} fill="#4b4355" />;
}

/** Lavanta dağlar, kemerli köprü, yansıması ve pagoda */
export function Sakura() {
  const bridge = "M330 770C470 700 560 640 700 640s240 60 380 130v40H900a200 150 0 0 0-400 0H330Z";
  return (
    <>
      <Scene>
        <defs>
          <linearGradient id="lav" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a99cc9" stopOpacity="0.8" />
            <stop offset="100%" stopColor="#f0dfe8" stopOpacity="0.2" />
          </linearGradient>
        </defs>
        <path d="M200 700 420 470l70 40 110-110 120 130 90-60 130 110 160-200 110 90 250 230Z" fill="url(#lav)" />
        <path d="M0 720C200 640 420 690 640 680s500-60 800 0V900H0Z" fill="#cdbfe0" fillOpacity="0.5" />
        <path d="M0 808H1440V900H0Z" fill="#bdb2d4" fillOpacity="0.8" />
        <g transform="matrix(1 0 0 -0.45 0 1176)" opacity="0.35">
          <path d={bridge} fill="#8d7f9c" />
        </g>
        <path d={bridge} fill="#a597ad" />
        <path d="M330 752C470 682 560 622 700 622s240 60 380 130" stroke="#c9485f" strokeWidth="9" />
        <path d="M330 728C470 658 560 598 700 598s240 60 380 130" stroke="#c9485f" strokeWidth="7" />
        <path d="M390 694v46M470 650v46M550 614v44M630 594v44M700 588v44M770 594v44M850 614v44M930 650v46M1010 694v46" stroke="#8a3347" strokeWidth="9" strokeLinecap="round" />
        <g transform="translate(1220 0)">
          <path d="M-110 800h220v20h-220ZM-92 640h14v160h-14ZM-40 640h12v160h-12ZM28 640h12v160h-12ZM78 640h14v160h-14ZM-60 520h120v60H-60Z" fill="#b8404f" />
          <path d="M-92 756H92v12H-92Z" fill="#8a3347" />
          <Roof y={640} w={150} />
          <Roof y={530} w={110} />
          <path d="M-4 440h8v48h-8Z" fill="#4b4355" />
          <circle cy="438" r="10" fill="#4b4355" />
        </g>
        <path d="M820 250q12-12 20 0 8-12 20 0M880 220q10-10 16 0 6-10 16 0M900 280q10-10 16 0 6-10 16 0" stroke="#5b4f6b" strokeWidth="3" strokeLinecap="round" />
        <Branch p={SAKURA} transform="scale(1.25)" />
        <Branch p={SAKURA} transform="translate(-40 330) scale(0.8)" />
      </Scene>
      <Petals color="#ee7d9b" />
    </>
  );
}
