import { Scene } from "./shared";

const RED = "#e0474a";
const INK = "#ededea";

/** Tel kafes küre */
function Globe({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-18)`} stroke={RED} strokeWidth="1.5">
      <circle r={r} />
      {[0.25, 0.5, 0.75].map((k) => (
        <g key={k}>
          <ellipse rx={r * k} ry={r} />
          <ellipse cy={-r * k} rx={r * Math.sqrt(1 - k * k)} ry={r * 0.12} />
          <ellipse cy={r * k} rx={r * Math.sqrt(1 - k * k)} ry={r * 0.12} />
        </g>
      ))}
      <path d={`M${-r} 0H${r}M0 ${-r}V${r}`} />
    </g>
  );
}

/** Dört kollu yıldız */
function Star({ x, y, s }: { x: number; y: number; s: number }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-40 4-4 22 0 4 4 0 40-4 4-22 0-4-4Z" fill={INK} />;
}

/** Poster düzeni: küre, halkalar, ince çizgiler, nokta dizileri ve dama şeridi */
export function Cosmic() {
  return (
    <Scene align="xMidYMid">
      <Globe x={1180} y={300} r={170} />
      <g stroke={RED} strokeWidth="2" transform="translate(220 640)">
        {[0, 1, 2, 3, 4].map((i) => (
          <ellipse key={i} cy={i * 22} rx={110 - Math.abs(2 - i) * 18} ry="26" />
        ))}
        <path d="M0-120V150M-34-86 34-20M34-86-34-20" />
      </g>
      <g stroke={INK} strokeOpacity="0.5">
        <path d="M60 120H520M60 780H420M960 560H1380M960 600H1380M960 640H1380" />
        <path d="M1320 60V180M120 180V420" />
      </g>
      <g stroke={RED}>
        <path d="M960 560h120M960 600h200M960 640h70" strokeWidth="3" />
        <rect x="60" y="200" width="330" height="200" strokeOpacity="0.6" />
      </g>
      <g fill={INK}>
        {Array.from({ length: 22 }, (_, i) => (
          <circle key={i} cx={64 + i * 16} cy={i % 5 === 0 ? 150 : 158} r="4" fillOpacity={i % 7 === 3 ? 0 : 0.8} />
        ))}
      </g>
      <g fill={RED}>
        {Array.from({ length: 52 }, (_, i) => (
          <rect key={i} x={964 + i * 8} y={i % 2 ? 748 : 740} width="8" height="8" />
        ))}
      </g>
      <Star x={1330} y={110} s={1.4} />
      <Star x={460} y={240} s={0.7} />
      <Star x={900} y={800} s={1} />
      <Star x={620} y={90} s={0.5} />
    </Scene>
  );
}
