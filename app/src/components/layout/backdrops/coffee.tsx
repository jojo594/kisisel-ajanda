import { cn } from "@/lib/utils";
import { DRIFT } from "./shared";

/** Kavrulmuş kahve çekirdeği; açı dıştaki <g> ile verilir, süzülme animasyonu svg'yi oynatır */
function Bean({ id, angle, className }: { id: string; angle: number; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={className}>
      <defs>
        <radialGradient id={id} cx="36%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#c08a62" />
          <stop offset="45%" stopColor="#7a4a30" />
          <stop offset="100%" stopColor="#2f1a11" />
        </radialGradient>
      </defs>
      <g transform={`rotate(${angle} 60 60)`}>
        <ellipse cx="60" cy="60" rx="34" ry="50" fill={`url(#${id})`} />
        <path d="M62 11c-16 22 12 36-2 54s-8 30 0 44" stroke="#24130c" strokeWidth="6" strokeLinecap="round" />
        <path d="M66 13c-15 22 12 35-1 53" stroke="#d09a70" strokeOpacity="0.35" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M37 40c3-11 8-18 14-22" stroke="#fff" strokeOpacity="0.3" strokeWidth="4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

const BEANS: [angle: number, position: string][] = [
  [35, "top-[10%] left-[8%] w-20 md:w-28"],
  [-50, "top-[38%] left-[3%] w-14 [animation-delay:-3s] md:w-20"],
  [80, "bottom-[8%] left-[12%] w-24 [animation-delay:-6s] md:w-36"],
  [-20, "top-[6%] right-[22%] hidden w-14 [animation-delay:-2s] md:block"],
  [55, "top-[20%] right-[6%] w-24 [animation-delay:-5s] md:w-40"],
  [10, "top-[58%] right-[14%] hidden w-20 [animation-delay:-8s] md:block"],
  [-65, "right-[4%] bottom-[6%] w-16 [animation-delay:-4s] md:w-24"],
];

export function Coffee() {
  return BEANS.map(([angle, position], i) => (
    <Bean key={i} id={`bean-${i}`} angle={angle} className={cn(DRIFT, position)} />
  ));
}
