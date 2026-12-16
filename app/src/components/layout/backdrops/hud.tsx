import { Scene } from "./shared";

/** Kontrol paneli: ızgara, nişangâh ve kesik köşeli çerçeveler (Siber Mavi ve Kızıl Ağ ortak) */
function Hud({ color }: { color: string }) {
  return (
    <Scene align="xMidYMid">
      <defs>
        <pattern id="hud-grid" width="48" height="48" patternUnits="userSpaceOnUse">
          <path d="M48 0H0V48" stroke={color} strokeOpacity="0.1" />
        </pattern>
      </defs>
      <rect width="1440" height="900" fill="url(#hud-grid)" />
      <g stroke={color} strokeWidth="2">
        <path d="M60 110 90 80H330l20 20h90M60 110V330l14 14v90" />
        <path d="M1380 790l-30 30H1110l-20-20h-90M1380 790V570l-14-14v-90" />
        <path d="M1130 70h220l30 30v60M310 830H90l-30-30v-60" strokeOpacity="0.6" />
      </g>
      <g fill={color}>
        <path d="M100 66h110l10 8H92ZM1340 834h-110l-10-8h128Z" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${1200 + i * 26} 84h14l-12 14h-14ZM${120 + i * 26} 802h14l-12 14h-14Z`} fillOpacity={0.9 - i * 0.14} />
        ))}
        <path d="M1380 60v26l-26-26ZM60 840v-26l26 26Z" />
      </g>
      <g stroke={color} transform="translate(1180 330)">
        <circle r="120" strokeOpacity="0.35" strokeDasharray="4 10" strokeWidth="8" />
        <circle r="96" strokeOpacity="0.7" strokeWidth="2" strokeDasharray="120 30" />
        <circle r="62" strokeOpacity="0.5" />
        <path d="M-150 0h60M90 0h60M0-150v60M0 90v60M-12 0h24M0-12v24" strokeWidth="2" />
      </g>
      <g stroke={color} transform="translate(240 600)" strokeOpacity="0.6">
        <circle r="70" strokeDasharray="60 16" strokeWidth="2" />
        <circle r="50" strokeDasharray="3 8" strokeWidth="6" />
      </g>
    </Scene>
  );
}

export function Cyber() {
  return <Hud color="#22e6f2" />;
}

export function Crimson() {
  return <Hud color="#d92b3b" />;
}
